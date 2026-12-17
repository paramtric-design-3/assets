//! Reads the linked folders into the library: 3D and 2D objects, materials, documents, templates, sources and
//! projects. Each linked folder has a category, and a subfolder may have its own; a file belongs to the category of
//! the nearest folder that has one. Nothing is copied or changed: the index lives in memory, in the app.
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

#[derive(Deserialize, Debug, Clone)]
pub struct Link {
    pub path: String,
    pub label: String,
    pub kind: String,
    /// Category per subfolder, by the folder names below the link joined with '/'.
    #[serde(default)]
    pub cats: HashMap<String, String>,
}

#[derive(Serialize, Debug, Clone)]
pub struct Item {
    pub path: String,
    pub name: String,
    pub ext: String,
    pub size: u64,
    /// Seconds since 1970.
    pub modified: u64,
    pub category: String,
    /// Folder names from the linked folder down to the file's folder.
    pub folders: Vec<String>,
    pub link: String,
    /// An image that shows the object: same name as the file, or preview.* in its folder.
    pub preview: Option<String>,
}

#[derive(Serialize, Debug, Clone)]
pub struct Project {
    pub path: String,
    pub name: String,
    pub modified: u64,
    pub link: String,
}

#[derive(Serialize, Debug, Default)]
pub struct Index {
    pub items: Vec<Item>,
    pub projects: Vec<Project>,
    /// Linked folders that could not be read.
    pub offline: Vec<String>,
    /// True when the file limit was reached and part of the folders was skipped.
    pub truncated: bool,
}

const MAX_FILES: usize = 300_000;
const IMAGES: [&str; 5] = ["jpg", "jpeg", "png", "webp", "gif"];

/// Which files count in which category.
pub fn wanted(category: &str, ext: &str) -> bool {
    match category {
        "3D objecten" => ["3dm", "obj", "skp", "fbx", "stl", "glb", "gltf", "dae", "3ds", "blend", "c4d", "ifc"].contains(&ext),
        "2D objecten" => ["dwg", "dxf", "svg"].contains(&ext),
        "Materialen" => ["jpg", "jpeg", "png", "webp", "tif", "tiff", "exr", "hdr"].contains(&ext),
        "PDF-documenten" | "Projecten" => ["pdf", "epub", "docx"].contains(&ext),
        "Templates" => ["docx", "dotx", "dwg", "dwt", "3dm", "skp", "pdf", "xlsx", "indd"].contains(&ext),
        "Bronnen" => ["pdf", "epub", "docx", "jpg", "jpeg", "png", "ttf", "otf", "woff2", "xlsx", "csv", "zip"].contains(&ext),
        "Tools" => ["exe", "lnk", "url", "bat"].contains(&ext),
        _ => false,
    }
}

fn skip(name: &str) -> bool {
    name.starts_with('.') || name.starts_with('$') || name.starts_with("~$") || name.eq_ignore_ascii_case("System Volume Information") || name == "@eaDir" || name == "#recycle" || name == "Thumbs.db"
}

fn seconds(meta: &std::fs::Metadata) -> u64 {
    meta.modified().ok().and_then(|t| t.duration_since(UNIX_EPOCH).ok()).map(|d| d.as_secs()).unwrap_or(0)
}

fn ext_of(p: &Path) -> String {
    p.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default()
}

struct Walk<'a> {
    link: &'a Link,
    index: &'a mut Index,
    files: usize,
}

impl Walk<'_> {
    /// `anchor`: this folder was given the category Projecten itself, so its subfolders are projects.
    fn folder(&mut self, dir: &Path, trail: &mut Vec<String>, category: &str, anchor: bool) {
        if self.files >= MAX_FILES { self.index.truncated = true; return }
        let Ok(entries) = std::fs::read_dir(dir) else { return };
        let mut subdirs: Vec<PathBuf> = vec![];
        let mut files: Vec<(PathBuf, std::fs::Metadata)> = vec![];
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().into_owned();
            if skip(&name) { continue }
            let Ok(meta) = entry.metadata() else { continue };
            if meta.is_dir() { subdirs.push(entry.path()) } else if meta.is_file() { files.push((entry.path(), meta)) }
        }
        self.files += files.len();
        // Images in this folder, by lowercase stem, to find a preview next to an object.
        let images: HashMap<String, String> = files.iter()
            .filter(|(p, _)| IMAGES.contains(&ext_of(p).as_str()))
            .map(|(p, _)| (p.file_stem().map(|s| s.to_string_lossy().to_lowercase()).unwrap_or_default(), p.to_string_lossy().into_owned()))
            .collect();
        let folder_preview = images.get("preview").or_else(|| images.get("thumbnail")).or_else(|| images.get("thumb")).cloned();
        let objects_here = files.iter().filter(|(p, _)| wanted(category, &ext_of(p)) && !IMAGES.contains(&ext_of(p).as_str())).count();
        for (path, meta) in &files {
            let ext = ext_of(path);
            if !wanted(category, &ext) { continue }
            let stem = path.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
            let preview = if category == "Materialen" || (category == "Bronnen" && IMAGES.contains(&ext.as_str())) {
                Some(path.to_string_lossy().into_owned())
            } else {
                images.get(&stem.to_lowercase()).cloned().or_else(|| if objects_here == 1 { folder_preview.clone().or_else(|| if images.len() == 1 { images.values().next().cloned() } else { None }) } else { None })
            };
            self.index.items.push(Item {
                path: path.to_string_lossy().into_owned(), name: stem, ext, size: meta.len(), modified: seconds(meta),
                category: category.to_string(), folders: trail.clone(), link: self.link.label.clone(), preview,
            });
        }
        subdirs.sort();
        for sub in subdirs {
            let name = sub.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
            trail.push(name);
            let key = trail.join("/");
            let own = self.link.cats.get(&key).cloned();
            let cat = own.clone().unwrap_or_else(|| category.to_string());
            // A folder without a category is only walked when a folder below it was given one.
            if cat.is_empty() && !self.link.cats.iter().any(|(k, v)| !v.is_empty() && k.starts_with(&(key.clone() + "/"))) { trail.pop(); continue }
            // A project is a folder directly in a folder that was given the category Projecten.
            if anchor && cat == "Projecten" {
                let modified = std::fs::metadata(&sub).map(|m| seconds(&m)).unwrap_or(0);
                self.index.projects.push(Project { path: sub.to_string_lossy().into_owned(), name: trail.last().cloned().unwrap_or_default(), modified, link: self.link.label.clone() });
            }
            self.folder(&sub, trail, &cat, own.as_deref() == Some("Projecten"));
            trail.pop();
        }
    }
}

pub fn build(links: &[Link]) -> Index {
    let mut index = Index::default();
    let mut files = 0;
    for link in links {
        let root = Path::new(&link.path);
        if !root.is_dir() { index.offline.push(link.path.clone()); continue }
        let mut walk = Walk { link, index: &mut index, files };
        walk.folder(root, &mut vec![], &link.kind, link.kind == "Projecten");
        files = walk.files;
    }
    index
}

/// Reads all linked folders into the library.
#[tauri::command]
pub async fn index_library(links: Vec<Link>) -> Result<Index, String> {
    tauri::async_runtime::spawn_blocking(move || build(&links)).await.map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn sorts_files_into_categories_and_projects() {
        let root = std::env::temp_dir().join(format!("lib-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let lib = root.join("Bibliotheek");
        std::fs::create_dir_all(lib.join("Stoelen").join("Aspen")).unwrap();
        std::fs::create_dir_all(lib.join("Texturen")).unwrap();
        std::fs::write(lib.join("Stoelen").join("Aspen").join("Aspen.3dm"), "x").unwrap();
        std::fs::write(lib.join("Stoelen").join("Aspen").join("preview.jpg"), "x").unwrap();
        std::fs::write(lib.join("Stoelen").join("Tafel.obj"), "x").unwrap();
        std::fs::write(lib.join("Stoelen").join("Tafel.png"), "x").unwrap();
        std::fs::write(lib.join("Texturen").join("eiken.jpg"), "x").unwrap();
        let projects = root.join("Projecten");
        std::fs::create_dir_all(projects.join("Woning").join("Tekeningen")).unwrap();
        std::fs::write(projects.join("Woning").join("Tekeningen").join("DO.pdf"), "x").unwrap();
        let links = vec![
            Link { path: lib.to_string_lossy().into(), label: "Bibliotheek".into(), kind: "3D objecten".into(), cats: [("Texturen".to_string(), "Materialen".to_string())].into() },
            Link { path: projects.to_string_lossy().into(), label: "Projecten".into(), kind: "Projecten".into(), cats: HashMap::new() },
            Link { path: root.join("weg").to_string_lossy().into(), label: "Weg".into(), kind: "Bronnen".into(), cats: HashMap::new() },
        ];
        let index = build(&links);
        let names: Vec<_> = index.items.iter().map(|i| (i.name.as_str(), i.category.as_str())).collect();
        assert!(names.contains(&("Aspen", "3D objecten")));
        assert!(names.contains(&("Tafel", "3D objecten")));
        assert!(names.contains(&("eiken", "Materialen")));
        assert!(names.contains(&("DO", "Projecten")));
        assert!(!names.iter().any(|(n, _)| *n == "preview"));
        let aspen = index.items.iter().find(|i| i.name == "Aspen").unwrap();
        assert!(aspen.preview.as_deref().unwrap().ends_with("preview.jpg"));
        assert_eq!(aspen.folders, vec!["Stoelen", "Aspen"]);
        let tafel = index.items.iter().find(|i| i.name == "Tafel").unwrap();
        assert!(tafel.preview.as_deref().unwrap().ends_with("Tafel.png"));
        assert_eq!(index.projects.len(), 1);
        assert_eq!(index.projects[0].name, "Woning");
        assert_eq!(index.offline.len(), 1);
        std::fs::remove_dir_all(&root).unwrap();
    }
}
