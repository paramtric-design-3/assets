use std::path::{Path, PathBuf};

fn extension(p: &Path) -> String {
    p.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default()
}

fn checked_target(target: &str, allowed: &[&str]) -> Result<PathBuf, String> {
    let path = PathBuf::from(target);
    if !path.is_absolute() { return Err("Kies een volledige doelmap".into()) }
    if !allowed.contains(&extension(&path).as_str()) { return Err("Dit bestandstype kan niet worden opgeslagen".into()) }
    match path.parent() {
        Some(parent) if parent.is_dir() => Ok(path),
        _ => Err("De doelmap bestaat niet".into()),
    }
}

/// Saves a text export (site analysis drawing, model or table) to the place chosen in the save dialog.
#[tauri::command]
pub async fn save_text(target: String, contents: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = checked_target(&target, &["svg", "dxf", "obj", "csv", "geojson", "json"])?;
        if contents.len() > 200 * 1024 * 1024 { return Err("Het bestand is te groot om op te slaan".into()) }
        std::fs::write(path, contents).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Saves a binary export (a PNG of the map). The bytes come as the raw request body; the header x-target holds the
/// full path, URI-encoded.
#[tauri::command]
pub async fn save_binary(request: tauri::ipc::Request<'_>) -> Result<(), String> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else { return Err("Geen bestand ontvangen".into()) };
    let target = request.headers().get("x-target").and_then(|v| v.to_str().ok()).ok_or("Geen doel opgegeven")?;
    let target = url::form_urlencoded::parse(format!("v={target}").as_bytes()).next().map(|(_, v)| v.into_owned()).unwrap_or_default();
    let bytes = bytes.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let path = checked_target(&target, &["png"])?;
        if bytes.len() > 500 * 1024 * 1024 { return Err("Het bestand is te groot om op te slaan".into()) }
        std::fs::write(path, bytes).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Files the screens may read: models for the 3D view, documents for Lezen and Bewerken, marks and project settings.
const READABLE: [&str; 13] = ["3dm", "obj", "mtl", "stl", "glb", "gltf", "fbx", "pdf", "epub", "docx", "json", "dxf", "svg"];
/// Files the screens may write: documents with marks or edits, marks next to an e-book, project settings.
const WRITABLE: [&str; 3] = ["pdf", "docx", "json"];

fn existing_file(target: &str, allowed: &[&str]) -> Result<PathBuf, String> {
    let path = PathBuf::from(target);
    if !path.is_absolute() || !allowed.contains(&extension(&path).as_str()) { return Err("Dit bestand kan de app niet openen".into()) }
    if !path.is_file() { return Err("Het bestand is niet gevonden".into()) }
    Ok(path)
}

/// The bytes of a file, as a raw response (no JSON around it).
#[tauri::command]
pub async fn read_file(path: String) -> Result<tauri::ipc::Response, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let file = existing_file(&path, &READABLE)?;
        if std::fs::metadata(&file).map(|m| m.len()).unwrap_or(0) > 1024 * 1024 * 1024 { return Err("Het bestand is groter dan 1 GB".to_string()) }
        std::fs::read(file).map(tauri::ipc::Response::new).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Writes a document, e-book marks or project settings. The bytes are the raw request body; the header x-target
/// holds the full path, URI-encoded. The file is written to a temporary name first and then moved over the old
/// one, so a failed save never leaves half a document.
#[tauri::command]
pub async fn write_file(request: tauri::ipc::Request<'_>) -> Result<(), String> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else { return Err("Geen bestand ontvangen".into()) };
    let target = request.headers().get("x-target").and_then(|v| v.to_str().ok()).ok_or("Geen doel opgegeven")?;
    let target = url::form_urlencoded::parse(format!("v={target}").as_bytes()).next().map(|(_, v)| v.into_owned()).unwrap_or_default();
    let bytes = bytes.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let path = checked_target(&target, &WRITABLE)?;
        let temp = path.with_extension(format!("{}.opslaan", extension(&path)));
        std::fs::write(&temp, bytes).map_err(|e| e.to_string())?;
        std::fs::rename(&temp, &path).map_err(|e| { let _ = std::fs::remove_file(&temp); e.to_string() })
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Copies files into a folder (adding objects to the library, or an object to a project). An existing file with the
/// same name is kept, and the copy gets a number: "Stoel (2).3dm". Returns the new paths.
#[tauri::command]
pub async fn copy_into(files: Vec<String>, folder: String) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let dir = PathBuf::from(&folder);
        if !dir.is_absolute() || !dir.is_dir() { return Err("De doelmap bestaat niet".to_string()) }
        let mut out = vec![];
        for file in files {
            let src = PathBuf::from(&file);
            if !src.is_absolute() || !src.is_file() { return Err(format!("{file} is niet gevonden")) }
            let stem = src.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
            let ext = src.extension().map(|e| format!(".{}", e.to_string_lossy())).unwrap_or_default();
            let mut dest = dir.join(format!("{stem}{ext}"));
            let mut n = 2;
            while dest.exists() { dest = dir.join(format!("{stem} ({n}){ext}")); n += 1; }
            std::fs::copy(&src, &dest).map_err(|e| e.to_string())?;
            out.push(dest.to_string_lossy().into_owned());
        }
        Ok(out)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[derive(serde::Serialize)]
pub struct Entry { pub name: String, pub path: String, pub ext: String, pub size: u64, pub dir: bool }

/// The files and folders in one folder, for the object detail (its images, textures and documents).
#[tauri::command]
pub async fn list_dir(path: String) -> Result<Vec<Entry>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let dir = PathBuf::from(&path);
        if !dir.is_absolute() || !dir.is_dir() { return Err("De map is niet gevonden".to_string()) }
        let mut out = vec![];
        for item in std::fs::read_dir(&dir).map_err(|e| e.to_string())?.flatten().take(2000) {
            let name = item.file_name().to_string_lossy().into_owned();
            if name.starts_with('.') || name.starts_with("~$") { continue }
            let Ok(meta) = item.metadata() else { continue };
            let p = item.path();
            out.push(Entry { ext: extension(&p), name, path: p.to_string_lossy().into_owned(), size: meta.len(), dir: meta.is_dir() });
        }
        out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
        Ok(out)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Shows a file selected in Explorer (on other systems: opens its folder).
#[tauri::command]
pub fn reveal(path: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    if !p.is_absolute() || !p.exists() { return Err("Het bestand is niet gevonden".into()) }
    #[cfg(windows)]
    { std::process::Command::new("explorer").arg(format!("/select,{}", p.display())).spawn().map(|_| ()).map_err(|e| e.to_string()) }
    #[cfg(target_os = "macos")]
    { std::process::Command::new("open").arg("-R").arg(&p).spawn().map(|_| ()).map_err(|e| e.to_string()) }
    #[cfg(all(unix, not(target_os = "macos")))]
    { std::process::Command::new("xdg-open").arg(p.parent().unwrap_or(&p)).spawn().map(|_| ()).map_err(|e| e.to_string()) }
}

/// What a shortcut on the Tools screen may open: a web address, or a program or file that exists on this computer.
fn openable(target: &str) -> Result<String, String> {
    let target = target.trim();
    if let Ok(url) = url::Url::parse(target) {
        if matches!(url.scheme(), "http" | "https" | "mailto") { return Ok(url.to_string()) }
    }
    let path = Path::new(target);
    if path.is_absolute() && path.exists() { return Ok(target.to_string()) }
    Err("Dit adres of programma is niet gevonden".into())
}

/// Opens a website in the default browser, or starts a program or opens a file with its own program.
#[tauri::command]
pub fn open_target(target: String) -> Result<(), String> {
    let target = openable(&target)?;
    #[cfg(windows)]
    let mut command = std::process::Command::new("explorer");
    #[cfg(target_os = "macos")]
    let mut command = std::process::Command::new("open");
    #[cfg(all(unix, not(target_os = "macos")))]
    let mut command = std::process::Command::new("xdg-open");
    command.arg(&target).spawn().map(|_| ()).map_err(|e| format!("Openen lukte niet: {e}"))
}

#[cfg(test)]
mod tests {
    #[test]
    fn opens_only_web_addresses_and_existing_paths() {
        assert!(super::openable("https://omgevingswet.overheid.nl").is_ok());
        assert!(super::openable("javascript:alert(1)").is_err());
        assert!(super::openable("relative/program.exe").is_err());
        assert!(super::openable(&std::env::temp_dir().to_string_lossy()).is_ok());
    }
    #[test]
    fn reads_and_writes_only_known_types() {
        let dir = std::env::temp_dir().join(format!("rw-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("a.pdf"), "x").unwrap();
        std::fs::write(dir.join("a.exe"), "x").unwrap();
        assert!(super::existing_file(&dir.join("a.pdf").to_string_lossy(), &super::READABLE).is_ok());
        assert!(super::existing_file(&dir.join("a.exe").to_string_lossy(), &super::READABLE).is_err());
        assert!(super::existing_file(&dir.join("b.pdf").to_string_lossy(), &super::READABLE).is_err());
        std::fs::remove_dir_all(&dir).unwrap();
    }
    #[test]
    fn saves_only_known_types_in_existing_folders() {
        let dir = std::env::temp_dir();
        assert!(super::checked_target(&dir.join("kaart.svg").to_string_lossy(), &["svg"]).is_ok());
        assert!(super::checked_target(&dir.join("kaart.exe").to_string_lossy(), &["svg"]).is_err());
        assert!(super::checked_target(&dir.join("bestaat-niet").join("kaart.svg").to_string_lossy(), &["svg"]).is_err());
        assert!(super::checked_target("kaart.svg", &["svg"]).is_err());
    }
}
