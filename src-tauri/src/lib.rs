mod models;
mod database;
mod clipboard_watcher;
mod commands;

use database::Database;
use clipboard_watcher::ClipboardWatcher;
use std::sync::Arc;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
      // Khi user mở app lần 2, hiện cửa sổ đang có thay vì tạo mới
      if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
      }
    }))
    .plugin(tauri_plugin_global_shortcut::Builder::new().build())
    .plugin(tauri_plugin_clipboard_manager::init())
    .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, Some(vec!["--hidden"])))
    .setup(|app| {
      // Enable autostart by default
      use tauri_plugin_autostart::ManagerExt;
      let autostart_manager = app.autolaunch();
      let _ = autostart_manager.enable();
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }


      // Initialize database
      let app_dir = app.path().app_data_dir()
        .expect("Failed to get app data dir");
      
      std::fs::create_dir_all(&app_dir)
        .expect("Failed to create app data directory");
      
      let db_path = app_dir.join("clipboard.db");
      let db = Arc::new(Database::new(db_path).expect("Failed to initialize database"));
      
      app.manage(db.clone());

      // Start clipboard watcher
      let watcher = ClipboardWatcher::new();
      watcher.start(app.handle().clone(), db.clone());
      app.manage(watcher);

      // Register global hotkey (Ctrl+Alt+V)
      use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};
      let shortcut: Shortcut = "Ctrl+Alt+V".parse().unwrap();
      
      let app_handle = app.handle().clone();
      app.global_shortcut().on_shortcut(shortcut.clone(), move |_app, _shortcut, _event| {
        if let Some(window) = app_handle.get_webview_window("main") {
          let _ = window.show();
          let _ = window.set_focus();
        }
      })?;

      // Try to register the hotkey, but don't fail if it's already registered
      if let Err(e) = app.global_shortcut().register(shortcut) {
        log::warn!("Failed to register hotkey Ctrl+Alt+V: {}. The app will still work, but you'll need to manually open the window.", e);
      } else {
        log::info!("Global hotkey Ctrl+Alt+V registered successfully");
      }

      // Setup system tray menu
      use tauri::menu::{Menu, MenuItem, CheckMenuItem};
      use tauri::tray::{TrayIconBuilder, MouseButton, MouseButtonState};
      
      let is_autostart_enabled = app.autolaunch().is_enabled().unwrap_or(false);
      
      let show_item = MenuItem::with_id(app, "show", "Hiện cửa sổ", true, None::<&str>)?;
      let autostart_item = CheckMenuItem::with_id(app, "autostart", "Khởi động cùng Windows", true, is_autostart_enabled, None::<&str>)?;
      let quit_item = MenuItem::with_id(app, "quit", "Thoát", true, None::<&str>)?;
      let menu = Menu::with_items(app, &[&show_item, &autostart_item, &quit_item])?;

      let _tray = TrayIconBuilder::new()
        .icon(app.default_window_icon().unwrap().clone())
        .menu(&menu)
        .tooltip("Clipboard Power Tool")
        .on_menu_event(move |app, event| {
          match event.id.as_ref() {
            "show" => {
              if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
              }
            }
            "autostart" => {
              let autostart_manager = app.autolaunch();
              if autostart_manager.is_enabled().unwrap_or(false) {
                let _ = autostart_manager.disable();
              } else {
                let _ = autostart_manager.enable();
              }
            }
            "quit" => {
              app.exit(0);
            }
            _ => {}
          }
        })
        .on_tray_icon_event(|tray, event| {
          use tauri::tray::TrayIconEvent;
          if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
            if let Some(window) = tray.app_handle().get_webview_window("main") {
              if window.is_visible().unwrap_or(false) {
                let _ = window.hide();
              } else {
                let _ = window.show();
                let _ = window.set_focus();
              }
            }
          }
        })
        .build(app)?;

      // Handle window close event - hide instead of closing
      let window = app.get_webview_window("main").unwrap();
      let window_for_event = window.clone();
      window.on_window_event(move |event| {
        if let tauri::WindowEvent::CloseRequested { api, .. } = event {
          api.prevent_close();
          let _ = window_for_event.hide();
        }
      });

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      commands::get_clipboard_items,
      commands::toggle_pin_item,
      commands::delete_item,
      commands::paste_item,
      commands::clear_all_items,
      commands::update_hotkey,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
