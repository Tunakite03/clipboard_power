use clipboard_win::{formats, get_clipboard};
use parking_lot::Mutex;
use std::sync::Arc;
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

use crate::database::Database;
use crate::models::ClipboardItem;

pub struct ClipboardWatcher {
    last_text: Arc<Mutex<String>>,
    is_running: Arc<Mutex<bool>>,
}

impl ClipboardWatcher {
    pub fn new() -> Self {
        Self {
            last_text: Arc::new(Mutex::new(String::new())),
            is_running: Arc::new(Mutex::new(false)),
        }
    }

    pub fn start(&self, app_handle: AppHandle, db: Arc<Database>) {
        let last_text = self.last_text.clone();
        let is_running = self.is_running.clone();

        *is_running.lock() = true;

        thread::spawn(move || {
            log::info!("Clipboard watcher started");

            loop {
                if !*is_running.lock() {
                    log::info!("Clipboard watcher stopped");
                    break;
                }

                // Read clipboard text
                if let Ok(text) = get_clipboard::<String, _>(formats::Unicode) {
                    let mut last = last_text.lock();

                    // Check if text is new and not empty
                    if !text.is_empty() && text != *last {
                        log::info!("New clipboard content detected: {} bytes", text.len());

                        // Check for duplicates in database
                        match db.check_duplicate(&text) {
                            Ok(false) => {
                                let item = ClipboardItem::new_text(text.clone());

                                // Save to database
                                if let Err(e) = db.insert_item(&item) {
                                    log::error!("Failed to save clipboard item: {}", e);
                                } else {
                                    // Emit event to frontend
                                    if let Err(e) = app_handle.emit("clipboard-new-item", &item) {
                                        log::error!("Failed to emit clipboard event: {}", e);
                                    }

                                    // Cleanup old items (keep last 200)
                                    if let Err(e) = db.cleanup_old_items(200) {
                                        log::error!("Failed to cleanup old items: {}", e);
                                    }
                                }

                                *last = text;
                            }
                            Ok(true) => {
                                log::debug!("Duplicate clipboard content, skipping");
                                *last = text;
                            }
                            Err(e) => {
                                log::error!("Failed to check duplicate: {}", e);
                            }
                        }
                    }
                }

                thread::sleep(Duration::from_millis(500));
            }
        });
    }

    #[allow(dead_code)]
    pub fn stop(&self) {
        *self.is_running.lock() = false;
    }
}
