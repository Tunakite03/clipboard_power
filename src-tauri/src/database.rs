use crate::models::ClipboardItem;
use parking_lot::Mutex;
use rusqlite::{params, Connection, Result};
use std::path::PathBuf;
use std::sync::Arc;

pub struct Database {
    conn: Arc<Mutex<Connection>>,
}

impl Database {
    pub fn new(db_path: PathBuf) -> Result<Self> {
        let conn = Connection::open(db_path)?;

        // Create table if not exists
        conn.execute(
            "CREATE TABLE IF NOT EXISTS clipboard_items (
                id TEXT PRIMARY KEY,
                kind TEXT NOT NULL,
                text TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                pinned INTEGER NOT NULL DEFAULT 0,
                source_app TEXT,
                tags TEXT
            )",
            [],
        )?;

        // Create index on created_at for faster sorting
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_created_at ON clipboard_items(created_at DESC)",
            [],
        )?;

        Ok(Self {
            conn: Arc::new(Mutex::new(conn)),
        })
    }

    pub fn insert_item(&self, item: &ClipboardItem) -> Result<()> {
        let conn = self.conn.lock();
        conn.execute(
            "INSERT OR REPLACE INTO clipboard_items (id, kind, text, created_at, pinned, source_app, tags)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                item.id,
                item.kind,
                item.text,
                item.created_at,
                if item.pinned { 1 } else { 0 },
                item.source_app,
                item.tags.as_ref().map(|t| serde_json::to_string(t).unwrap_or_default())
            ],
        )?;
        Ok(())
    }

    pub fn get_all_items(&self, limit: usize) -> Result<Vec<ClipboardItem>> {
        let conn = self.conn.lock();
        let mut stmt = conn.prepare(
            "SELECT id, kind, text, created_at, pinned, source_app, tags 
             FROM clipboard_items 
             ORDER BY pinned DESC, created_at DESC 
             LIMIT ?1",
        )?;

        let items = stmt.query_map([limit], |row| {
            Ok(ClipboardItem {
                id: row.get(0)?,
                kind: row.get(1)?,
                text: row.get(2)?,
                created_at: row.get(3)?,
                pinned: row.get::<_, i32>(4)? == 1,
                source_app: row.get(5)?,
                tags: row
                    .get::<_, Option<String>>(6)?
                    .and_then(|s| serde_json::from_str(&s).ok()),
            })
        })?;

        items.collect()
    }

    pub fn toggle_pin(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock();
        conn.execute(
            "UPDATE clipboard_items SET pinned = NOT pinned WHERE id = ?1",
            params![id],
        )?;
        Ok(())
    }

    pub fn delete_item(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock();
        conn.execute("DELETE FROM clipboard_items WHERE id = ?1", params![id])?;
        Ok(())
    }

    pub fn cleanup_old_items(&self, max_items: usize) -> Result<()> {
        let conn = self.conn.lock();
        conn.execute(
            "DELETE FROM clipboard_items 
             WHERE pinned = 0 AND id NOT IN (
                 SELECT id FROM clipboard_items 
                 WHERE pinned = 0 
                 ORDER BY created_at DESC 
                 LIMIT ?1
             )",
            params![max_items],
        )?;
        Ok(())
    }

    pub fn check_duplicate(&self, text: &str) -> Result<bool> {
        let conn = self.conn.lock();
        let mut stmt = conn.prepare("SELECT COUNT(*) FROM clipboard_items WHERE text = ?1")?;
        let count: i64 = stmt.query_row([text], |row| row.get(0))?;
        Ok(count > 0)
    }

    pub fn clear_all(&self) -> Result<()> {
        let conn = self.conn.lock();
        conn.execute("DELETE FROM clipboard_items WHERE pinned = 0", [])?;
        Ok(())
    }
}
