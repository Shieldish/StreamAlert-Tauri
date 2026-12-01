use rusqlite::Connection;

/// Returns the current schema version stored in the database.
fn get_version(conn: &Connection) -> Result<u32, rusqlite::Error> {
    conn.query_row("PRAGMA user_version", [], |row| row.get(0))
}

/// Sets the schema version. Must be called outside any transaction because
/// PRAGMA user_version cannot be used inside a transaction on some SQLite builds.
fn set_version(conn: &Connection, version: u32) -> Result<(), rusqlite::Error> {
    conn.execute_batch(&format!("PRAGMA user_version = {}", version))
}

pub fn run_migrations(conn: &Connection) -> Result<(), rusqlite::Error> {
    // Always-on PRAGMAs (safe to re-run, not version-gated).
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        ",
    )?;

    let version = get_version(conn)?;

    // ── v1 : initial schema ───────────────────────────────────────────────
    if version < 1 {
        conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS events (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL DEFAULT 'custom',
                url TEXT,
                start_time TEXT NOT NULL,
                timezone TEXT NOT NULL DEFAULT 'Africa/Lome',
                is_active INTEGER NOT NULL DEFAULT 1,
                is_preloaded INTEGER NOT NULL DEFAULT 0,
                reminder_offsets TEXT NOT NULL DEFAULT '[15,10,5,0]',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_events_start_time ON events(start_time);
            CREATE INDEX IF NOT EXISTS idx_events_active   ON events(is_active);

            CREATE TABLE IF NOT EXISTS reminder_logs (
                id TEXT PRIMARY KEY,
                event_id TEXT NOT NULL,
                event_title TEXT NOT NULL,
                offset_minutes INTEGER NOT NULL,
                scheduled_for TEXT NOT NULL,
                sent_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'sent',
                UNIQUE(event_id, offset_minutes, scheduled_for)
            );

            CREATE INDEX IF NOT EXISTS idx_reminder_logs_sent_at ON reminder_logs(sent_at DESC);

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            ",
        )?;
        set_version(conn, 1)?;
    }

    // ── v2 : replace em dashes (—) with hyphens (-) in existing data ──────
    if version < 2 {
        conn.execute_batch(
            "
            UPDATE events
               SET title = REPLACE(title, ' — ', ' - ')
             WHERE title LIKE '% — %';

            UPDATE events
               SET description = REPLACE(description, ' — ', ' - ')
             WHERE description LIKE '% — %';

            UPDATE reminder_logs
               SET event_title = REPLACE(event_title, ' — ', ' - ')
             WHERE event_title LIKE '% — %';
            ",
        )?;
        set_version(conn, 2)?;
    }

    Ok(())
}
