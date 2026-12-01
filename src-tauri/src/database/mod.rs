use std::path::Path;
use std::sync::{Arc, Mutex};

use rusqlite::Connection;

pub mod migrations;
pub mod repository;
pub mod seed;

#[derive(Clone)]
pub struct Database {
    conn: Arc<Mutex<Connection>>,
}

impl Database {
    pub fn new(db_path: &Path) -> Result<Self, String> {
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("Impossible de créer le dossier DB : {}", e))?;
        }

        let conn = Connection::open(db_path)
            .map_err(|e| format!("Impossible d'ouvrir SQLite : {}", e))?;

        migrations::run_migrations(&conn)
            .map_err(|e| format!("Erreur de migration SQLite : {}", e))?;

        seed::seed_initial_data(&conn)
            .map_err(|e| format!("Erreur de préchargement SQLite : {}", e))?;

        Ok(Self {
            conn: Arc::new(Mutex::new(conn)),
        })
    }

    pub fn in_memory() -> Result<Self, String> {
        let conn = Connection::open_in_memory()
            .map_err(|e| format!("Impossible d'ouvrir SQLite en mémoire : {}", e))?;

        migrations::run_migrations(&conn)
            .map_err(|e| format!("Erreur de migration SQLite : {}", e))?;

        seed::seed_initial_data(&conn)
            .map_err(|e| format!("Erreur de préchargement SQLite : {}", e))?;

        Ok(Self {
            conn: Arc::new(Mutex::new(conn)),
        })
    }

    pub fn with_conn<F, T>(&self, f: F) -> Result<T, String>
    where
        F: FnOnce(&Connection) -> Result<T, String>,
    {
        let guard = self
            .conn
            .lock()
            .map_err(|_| "Verrou SQLite corrompu".to_string())?;
        f(&guard)
    }
}
