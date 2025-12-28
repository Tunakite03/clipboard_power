use crate::database::Database;
use crate::models::ClipboardItem;
use std::sync::Arc;
use tauri::{Manager, State};

#[tauri::command]
pub async fn get_clipboard_items(
    db: State<'_, Arc<Database>>,
    limit: Option<usize>,
) -> Result<Vec<ClipboardItem>, String> {
    db.get_all_items(limit.unwrap_or(200))
        .map_err(|e| format!("Failed to get items: {}", e))
}

#[tauri::command]
pub async fn toggle_pin_item(
    db: State<'_, Arc<Database>>,
    id: String,
) -> Result<(), String> {
    db.toggle_pin(&id)
        .map_err(|e| format!("Failed to toggle pin: {}", e))
}

#[tauri::command]
pub async fn delete_item(
    db: State<'_, Arc<Database>>,
    id: String,
) -> Result<(), String> {
    db.delete_item(&id)
        .map_err(|e| format!("Failed to delete item: {}", e))
}

#[tauri::command]
pub async fn clear_all_items(
    db: State<'_, Arc<Database>>,
) -> Result<(), String> {
    db.clear_all()
        .map_err(|e| format!("Failed to clear all items: {}", e))
}

#[tauri::command]
pub async fn paste_item(text: String) -> Result<(), String> {
    use clipboard_win::{formats, set_clipboard};
    use enigo::{Enigo, Key, Keyboard, Settings};
    use std::thread;
    use std::time::Duration;

    // Set clipboard
    set_clipboard(formats::Unicode, text)
        .map_err(|e| format!("Failed to set clipboard: {}", e))?;

    // Delay to ensure clipboard is set and window focus has changed
    thread::sleep(Duration::from_millis(150));

    // Simulate Ctrl+V
    let mut enigo = Enigo::new(&Settings::default())
        .map_err(|e| format!("Failed to initialize keyboard: {}", e))?;

    enigo.key(Key::Control, enigo::Direction::Press)
        .map_err(|e| format!("Failed to press Ctrl: {}", e))?;
    thread::sleep(Duration::from_millis(50));

    enigo.key(Key::Unicode('v'), enigo::Direction::Click)
        .map_err(|e| format!("Failed to press V: {}", e))?;
    thread::sleep(Duration::from_millis(50));

    enigo.key(Key::Control, enigo::Direction::Release)
        .map_err(|e| format!("Failed to release Ctrl: {}", e))?;
    
    // Small delay to ensure paste completes
    thread::sleep(Duration::from_millis(100));

    Ok(())
}

#[tauri::command]
pub async fn update_hotkey(
    app: tauri::AppHandle,
    hotkey: String,
) -> Result<(), String> {
    use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};
    
    // Unregister all existing shortcuts
    app.global_shortcut().unregister_all()
        .map_err(|e| format!("Failed to unregister shortcuts: {}", e))?;
    
    // Parse and register new shortcut
    let shortcut: Shortcut = hotkey.parse()
        .map_err(|e| format!("Invalid hotkey format: {}", e))?;
    
    let app_handle = app.clone();
    app.global_shortcut().on_shortcut(shortcut.clone(), move |_app, _shortcut, _event| {
        if let Some(window) = app_handle.get_webview_window("main") {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }).map_err(|e| format!("Failed to set shortcut handler: {}", e))?;
    
    app.global_shortcut().register(shortcut)
        .map_err(|e| format!("Failed to register hotkey: {}", e))?;
    
    Ok(())
}
