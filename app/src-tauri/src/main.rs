#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Desktop shell of Asset Manager: one window with the web interface, plus the few things a web page cannot do
//! itself: read the linked folders into the library, read and save models and documents, ask data services without
//! CORS, save exports where the person chooses, open websites, programs and folders, and install updates.
use tauri::Manager;
mod colors;
mod files;
mod folders;
mod library;
mod updater;
mod web;
#[cfg(windows)]
mod tray;

fn main() {
    // One copy of the app at a time: a second start shows the open window instead. A second copy keeps the exe in
    // use, and the installer of an update could then not replace it.
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init());
    #[cfg(windows)]
    let builder = builder.plugin(colors::shortcuts()).setup(tray::setup);

    builder
        .invoke_handler(tauri::generate_handler![
            web::web_request,
            colors::pick_at_cursor,
            files::save_text,
            files::save_binary,
            files::open_target,
            files::read_file,
            files::write_file,
            files::copy_into,
            files::reveal,
            files::list_dir,
            library::index_library,
            folders::scan_folder,
            updater::check_channel_update,
            updater::install_channel_update
        ])
        .run(tauri::generate_context!())
        .expect("desktop runtime failed");
}
