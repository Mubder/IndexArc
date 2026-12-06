use rusqlite::{params, Connection};

use crate::{open, seal};

/// One SQLite file of ciphertext records. The pages are not SQLCipher: this
/// host can compile bundled SQLite, and each row is sealed with XChaCha20-Poly1305.
pub struct RecordStore {
    conn: Connection,
    key: [u8; 32],
}

impl RecordStore {
    pub fn create(path: &std::path::Path, key: [u8; 32]) -> Result<Self, String> {
        let conn = Connection::open(path).map_err(|err| err.to_string())?;
        conn.execute_batch(
            "PRAGMA journal_mode = WAL;
             CREATE TABLE IF NOT EXISTS records (
               id TEXT PRIMARY KEY,
               aad TEXT NOT NULL,
               blob BLOB NOT NULL
             );",
        )
        .map_err(|err| err.to_string())?;
        Ok(Self { conn, key })
    }

    pub fn put(&self, id: &str, aad: &str, plaintext: &[u8]) -> Result<(), String> {
        let blob = seal(&self.key, plaintext, aad.as_bytes());
        self.conn
            .execute(
                "INSERT INTO records (id, aad, blob) VALUES (?1, ?2, ?3)
                 ON CONFLICT(id) DO UPDATE SET aad = excluded.aad, blob = excluded.blob",
                params![id, aad, blob],
            )
            .map(|_| ())
            .map_err(|err| err.to_string())
    }

    pub fn get(&self, id: &str, aad: &str) -> Result<Vec<u8>, String> {
        let blob: Vec<u8> = self
            .conn
            .query_row("SELECT blob FROM records WHERE id = ?1", [id], |row| row.get(0))
            .map_err(|err| err.to_string())?;
        open(&self.key, &blob, aad.as_bytes()).map_err(|_| "record failed to open".to_string())
    }
}
