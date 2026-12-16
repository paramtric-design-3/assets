//! Picking colours from the screen for the Kleuren screen.
//! `pick_at_cursor` reads the pixel under the mouse, eight pixels around it, and the program and window under it.
//! On Windows the shortcut Ctrl+Alt+C does the same from anywhere and sends the result to the window as the event
//! `color-picked`; Ctrl+Alt+Shift+C also asks to put the colour on the open palette.
use serde::Serialize;

#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Pick {
    /// The colour under the mouse, as #rrggbb.
    pub hex: String,
    /// Nine colours, row by row, around the spot; the middle one is `hex`.
    pub around: Vec<String>,
    /// The program, by a readable name ("Rhino", "Chrome").
    pub app: String,
    /// The window title, without the browser's own name at the end.
    pub window: String,
    /// True when the shortcut with Shift was used.
    pub to_palette: bool,
}

/// Distance in pixels between the spot and the eight samples around it.
#[cfg_attr(not(windows), allow(dead_code))]
const STEP: i32 = 3;

/// A readable name for a program, from its file name.
pub fn app_name(exe: &str) -> String {
    let stem = exe.rsplit(['\\', '/']).next().unwrap_or(exe);
    let stem = stem.strip_suffix(".exe").or_else(|| stem.strip_suffix(".EXE")).unwrap_or(stem);
    let known = [
        ("chrome", "Chrome"), ("msedge", "Edge"), ("firefox", "Firefox"), ("opera", "Opera"), ("brave", "Brave"),
        ("rhino", "Rhino"), ("acad", "AutoCAD"), ("acrobat", "Acrobat"), ("acrord32", "Acrobat Reader"),
        ("photoshop", "Photoshop"), ("illustrator", "Illustrator"), ("indesign", "InDesign"), ("sketchup", "SketchUp"),
        ("revit", "Revit"), ("archicad", "Archicad"), ("figma", "Figma"), ("winword", "Word"), ("excel", "Excel"),
        ("powerpnt", "PowerPoint"), ("outlook", "Outlook"), ("explorer", "Verkenner"), ("photos", "Foto\u{2019}s"),
        ("microsoft.photos", "Foto\u{2019}s"), ("photosapp", "Foto\u{2019}s"), ("asset-manager", "Asset Manager"),
        ("asset manager", "Asset Manager"), ("enscape", "Enscape"), ("twinmotion", "Twinmotion"), ("blender", "Blender"),
    ];
    let low = stem.to_lowercase();
    known.iter().find(|(k, _)| low == *k).map(|(_, v)| v.to_string()).unwrap_or_else(|| stem.to_string())
}

/// The window title without the browser's or program's name at its end.
pub fn clean_title(title: &str, app: &str) -> String {
    let t = title.trim();
    for tail in [" - Google Chrome", " \u{2014} Mozilla Firefox", " - Mozilla Firefox", " - Brave", " - Opera"] {
        if let Some(s) = t.strip_suffix(tail) { return s.trim().to_string(); }
    }
    for tail in [" - Microsoft\u{200b} Edge", " - Microsoft Edge"] {
        if let Some(s) = t.strip_suffix(tail) {
            // Edge puts "en nog n pagina's" / "and n more pages" between the tab title and its name.
            let cut = [" en nog ", " and "].iter().filter_map(|m| s.rfind(m)).max();
            let s = match cut { Some(i) if s[i..].contains(char::is_numeric) => &s[..i], _ => s };
            return s.trim().to_string();
        }
    }
    let _ = app;
    t.to_string()
}

pub fn hex(r: u8, g: u8, b: u8) -> String {
    format!("#{:02x}{:02x}{:02x}", r, g, b)
}

#[cfg(windows)]
mod win {
    use super::*;
    use windows_sys::Win32::Foundation::{CloseHandle, POINT};
    use windows_sys::Win32::Graphics::Gdi::{GetDC, GetPixel, ReleaseDC, CLR_INVALID};
    use windows_sys::Win32::System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION};
    use windows_sys::Win32::UI::WindowsAndMessaging::{GetAncestor, GetCursorPos, GetWindowTextW, GetWindowThreadProcessId, WindowFromPoint, GA_ROOT};

    pub fn pick() -> Result<Pick, String> {
        unsafe {
            let mut p = POINT { x: 0, y: 0 };
            if GetCursorPos(&mut p) == 0 { return Err("De muispositie is niet te lezen.".into()); }
            let dc = GetDC(std::ptr::null_mut());
            if dc.is_null() { return Err("Het scherm is niet te lezen.".into()); }
            let mut around = Vec::with_capacity(9);
            for dy in [-STEP, 0, STEP] {
                for dx in [-STEP, 0, STEP] {
                    let c = GetPixel(dc, p.x + dx, p.y + dy);
                    around.push(if c == CLR_INVALID { None } else { Some(hex((c & 0xff) as u8, ((c >> 8) & 0xff) as u8, ((c >> 16) & 0xff) as u8)) });
                }
            }
            ReleaseDC(std::ptr::null_mut(), dc);
            let centre = around[4].clone().ok_or("De kleur onder de muis is niet te lezen.")?;
            let around: Vec<String> = around.into_iter().map(|c| c.unwrap_or_else(|| centre.clone())).collect();

            let mut app = String::new();
            let mut window = String::new();
            let hwnd = WindowFromPoint(p);
            if !hwnd.is_null() {
                let root = GetAncestor(hwnd, GA_ROOT);
                let root = if root.is_null() { hwnd } else { root };
                let mut buf = [0u16; 512];
                let n = GetWindowTextW(root, buf.as_mut_ptr(), buf.len() as i32);
                if n > 0 { window = String::from_utf16_lossy(&buf[..n as usize]); }
                let mut pid = 0u32;
                GetWindowThreadProcessId(root, &mut pid);
                if pid != 0 {
                    let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
                    if !h.is_null() {
                        let mut name = [0u16; 1024];
                        let mut len = name.len() as u32;
                        if QueryFullProcessImageNameW(h, 0, name.as_mut_ptr(), &mut len) != 0 {
                            app = app_name(&String::from_utf16_lossy(&name[..len as usize]));
                        }
                        CloseHandle(h);
                    }
                }
            }
            if app.is_empty() { app = "Scherm".into(); }
            let window = clean_title(&window, &app);
            Ok(Pick { hex: centre, around, app, window, to_palette: false })
        }
    }
}

/// Reads the colour under the mouse, with its surroundings and the window it is in.
#[tauri::command]
pub fn pick_at_cursor() -> Result<Pick, String> {
    #[cfg(windows)]
    { win::pick() }
    #[cfg(not(windows))]
    { Err("Kleuren van het scherm kiezen kan alleen in de Windows-app.".into()) }
}

/// Registers Ctrl+Alt+C (and with Shift) for picking from anywhere on the screen.
#[cfg(windows)]
pub fn shortcuts() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    use tauri::Emitter;
    use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut, ShortcutState};
    let plain = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyC);
    let shift = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SHIFT), Code::KeyC);
    tauri_plugin_global_shortcut::Builder::new()
        .with_shortcuts([plain, shift])
        .expect("shortcuts are valid")
        .with_handler(move |app, shortcut, event| {
            if event.state != ShortcutState::Pressed { return; }
            match win::pick() {
                Ok(mut pick) => {
                    pick.to_palette = shortcut == &shift;
                    let _ = app.emit("color-picked", pick);
                }
                Err(e) => { let _ = app.emit("color-pick-failed", e); }
            }
        })
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_programs_and_cleans_titles() {
        assert_eq!(app_name("C:\\Program Files\\Rhino 8\\System\\Rhino.exe"), "Rhino");
        assert_eq!(app_name("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"), "Chrome");
        assert_eq!(app_name("D:\\Tools\\Onbekend.exe"), "Onbekend");
        assert_eq!(clean_title("Hallingdal 65 - Kvadrat - Google Chrome", "Chrome"), "Hallingdal 65 - Kvadrat");
        assert_eq!(clean_title("Woning Bloemendaal.3dm (52 MB) - Rhino 8", "Rhino"), "Woning Bloemendaal.3dm (52 MB) - Rhino 8");
        assert_eq!(hex(156, 74, 54), "#9c4a36");
    }
}
