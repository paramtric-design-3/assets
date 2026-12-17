use serde::Serialize;
use std::path::Path;

/// A linked folder as the Instellingen screen shows it: subfolders to three levels, and the number of files.
/// `n` counts the files in the folder and everything below it that is not listed as a subfolder.
/// `more` says that the folder has subfolders that were not read yet; the screen reads them when it is opened.
#[derive(Serialize, Debug)]
pub struct Folder {
    pub label: String,
    pub n: u64,
    pub kids: Vec<Folder>,
    pub more: bool,
}

const MAX_FILES: u64 = 500_000;

fn skip(name: &str) -> bool {
    name.starts_with('.') || name.starts_with('$') || name.eq_ignore_ascii_case("System Volume Information") || name == "@eaDir" || name == "#recycle"
}

/// Files under `dir`, all levels, stopping at MAX_FILES in total.
fn count_files(dir: &Path, budget: &mut u64) -> u64 {
    let Ok(items) = std::fs::read_dir(dir) else { return 0 };
    let mut n = 0;
    for item in items.flatten() {
        if *budget == 0 { break }
        let name = item.file_name().to_string_lossy().into_owned();
        if skip(&name) { continue }
        match item.file_type() {
            Ok(t) if t.is_dir() => n += count_files(&item.path(), budget),
            Ok(t) if t.is_file() => { n += 1; *budget -= 1; }
            _ => {}
        }
    }
    n
}

fn read(dir: &Path, depth: u32, budget: &mut u64) -> Folder {
    let label = dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| dir.to_string_lossy().into_owned());
    let mut folder = Folder { label, n: 0, kids: vec![], more: false };
    let Ok(items) = std::fs::read_dir(dir) else { return folder };
    let mut subdirs = vec![];
    for item in items.flatten() {
        let name = item.file_name().to_string_lossy().into_owned();
        if skip(&name) { continue }
        match item.file_type() {
            Ok(t) if t.is_dir() => subdirs.push(item.path()),
            Ok(t) if t.is_file() => { if *budget > 0 { folder.n += 1; *budget -= 1; } }
            _ => {}
        }
    }
    subdirs.sort_by_key(|p| p.file_name().map(|n| n.to_string_lossy().to_lowercase()));
    for sub in subdirs {
        if depth > 0 { folder.kids.push(read(&sub, depth - 1, budget)) } else { folder.more = true; folder.n += count_files(&sub, budget) }
    }
    folder
}

/// Reads a linked folder. An error means the folder cannot be reached (a NAS that is off, a drive that is gone).
#[tauri::command]
pub async fn scan_folder(path: String) -> Result<Folder, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let dir = Path::new(&path);
        if !dir.is_absolute() { return Err("Kies een volledig pad".to_string()) }
        if !dir.is_dir() { return Err("Deze map is niet bereikbaar".to_string()) }
        let mut budget = MAX_FILES;
        let mut folder = read(dir, 3, &mut budget);
        folder.label = dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| path.clone());
        Ok(folder)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    #[test]
    fn reads_three_levels_and_counts_the_rest() {
        let root = std::env::temp_dir().join(format!("scan-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let deep = root.join("a").join("b").join("c").join("d");
        std::fs::create_dir_all(&deep).unwrap();
        std::fs::write(root.join("los.pdf"), "x").unwrap();
        std::fs::write(deep.join("diep.pdf"), "x").unwrap();
        std::fs::write(root.join("a").join("b").join("c").join("c.pdf"), "x").unwrap();
        std::fs::create_dir_all(root.join(".verborgen")).unwrap();
        std::fs::write(root.join(".verborgen").join("x.txt"), "x").unwrap();
        let mut budget = super::MAX_FILES;
        let f = super::read(&root, 3, &mut budget);
        assert_eq!(f.n, 1);
        assert_eq!(f.kids.len(), 1);
        let c = &f.kids[0].kids[0].kids[0];
        assert_eq!(c.label, "c");
        assert!(c.kids.is_empty());
        assert!(c.more);
        assert_eq!(c.n, 2);
        std::fs::remove_dir_all(&root).unwrap();
    }
}
