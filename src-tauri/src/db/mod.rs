pub mod errors;
pub mod io;
pub mod migrations;
pub mod models;
pub mod repository;

pub use errors::PersistenceError;
pub use models::*;
pub use repository::Repository;

use rusqlite::Connection;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

/// Managed SQLite database handle stored inside Tauri app state.
///
/// Packaging decision: uses `rusqlite` with `features = ["bundled"]` so
/// SQLite is statically compiled into the Windows binary with zero external
/// `sqlite3.dll` runtime dependency.
pub struct Database {
    pub path: Option<PathBuf>,
    conn: Mutex<Connection>,
}

impl Database {
    pub fn open_file(path: impl AsRef<Path>) -> Result<Self, PersistenceError> {
        let p = path.as_ref().to_path_buf();
        if let Some(parent) = p.parent() {
            fs::create_dir_all(parent)?;
        }
        let mut conn = Connection::open(&p)?;
        configure_connection(&mut conn, true)?;
        migrations::run_migrations(&mut conn)?;
        Ok(Self {
            path: Some(p),
            conn: Mutex::new(conn),
        })
    }

    pub fn open_in_memory() -> Result<Self, PersistenceError> {
        let mut conn = Connection::open_in_memory()?;
        configure_connection(&mut conn, false)?;
        migrations::run_migrations(&mut conn)?;
        Ok(Self {
            path: None,
            conn: Mutex::new(conn),
        })
    }

    pub fn with_conn<T, F>(&self, f: F) -> Result<T, PersistenceError>
    where
        F: FnOnce(&mut Connection) -> Result<T, PersistenceError>,
    {
        let mut guard = self
            .conn
            .lock()
            .map_err(|_| PersistenceError::DatabaseError {
                message: "database mutex poisoned".into(),
            })?;
        f(&mut guard)
    }

    /// Creates a consistent SQLite backup file using VACUUM INTO.
    pub fn backup_to(&self, dest: impl AsRef<Path>) -> Result<PathBuf, PersistenceError> {
        let dest_path = dest.as_ref().to_path_buf();
        if let Some(parent) = dest_path.parent() {
            fs::create_dir_all(parent)?;
        }
        if dest_path.exists() {
            fs::remove_file(&dest_path)?;
        }
        let dest_str = dest_path.to_string_lossy().replace('\'', "''");
        self.with_conn(|conn| {
            conn.execute_batch(&format!("VACUUM INTO '{dest_str}';"))?;
            Ok(())
        })?;
        Ok(dest_path)
    }

    /// Restores from a backup file into the active database path after
    /// verifying schema integrity on the backup file first.
    pub fn restore_from(
        &self,
        backup_path: impl AsRef<Path>,
        confirmed: bool,
    ) -> Result<(), PersistenceError> {
        if !confirmed {
            return Err(PersistenceError::ConfirmationRequired {
                action: "restore_database".into(),
                message: "Explicit confirmation is required before overwriting local database."
                    .into(),
            });
        }
        let src = backup_path.as_ref();
        if !src.exists() {
            return Err(PersistenceError::NotFound {
                entity: "backup_file".into(),
                id: src.to_string_lossy().into_owned(),
            });
        }
        // Validate backup integrity before overwriting live DB
        let check_conn = Connection::open(src)?;
        let integrity: String =
            check_conn.query_row("PRAGMA integrity_check;", [], |r| r.get(0))?;
        if integrity.to_lowercase() != "ok" {
            return Err(PersistenceError::DatabaseError {
                message: format!("backup integrity check failed: {integrity}"),
            });
        }
        drop(check_conn);

        let target = self
            .path
            .as_ref()
            .ok_or_else(|| PersistenceError::DatabaseError {
                message: "restore is not supported for in-memory databases".into(),
            })?;

        let mut guard = self
            .conn
            .lock()
            .map_err(|_| PersistenceError::DatabaseError {
                message: "database mutex poisoned".into(),
            })?;
        // Release the live file handle (and flush/drop WAL state) before overwriting on Windows.
        let temp_conn = Connection::open_in_memory()?;
        let old_conn = std::mem::replace(&mut *guard, temp_conn);
        drop(old_conn);

        for suffix in ["-wal", "-shm"] {
            let sidecar = PathBuf::from(format!("{}{}", target.to_string_lossy(), suffix));
            if sidecar.exists() {
                let _ = fs::remove_file(&sidecar);
            }
        }

        fs::copy(src, target)?;
        let mut reopened = Connection::open(target)?;
        configure_connection(&mut reopened, true)?;
        migrations::run_migrations(&mut reopened)?;
        *guard = reopened;
        Ok(())
    }
}

fn configure_connection(conn: &mut Connection, enable_wal: bool) -> Result<(), PersistenceError> {
    conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;")?;
    if enable_wal {
        conn.execute_batch("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;")?;
    }
    Ok(())
}

/// Generates a deterministic, collision-resistant ID without extra crates.
pub fn new_entity_id(prefix: &str) -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    static COUNTER: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(1);
    let seq = COUNTER.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    format!("{prefix}-{nanos:x}-{seq:x}")
}
