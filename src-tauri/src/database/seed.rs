use chrono::{Duration, Utc};
use rusqlite::{params, Connection};
use uuid::Uuid;

pub fn seed_initial_data(conn: &Connection) -> Result<(), rusqlite::Error> {
    let already_seeded: Option<String> = conn
        .query_row(
            "SELECT value FROM settings WHERE key = 'seed_done'",
            [],
            |row| row.get(0),
        )
        .ok();

    if already_seeded.as_deref() == Some("true") {
        return Ok(());
    }

    preload_wows_streams(conn)?;

    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('seed_done', 'true')",
        [],
    )?;

    Ok(())
}

pub fn preload_wows_streams(conn: &Connection) -> Result<usize, rusqlite::Error> {
    let now = Utc::now();
    let now_str = now.to_rfc3339();

    let streams = vec![
        (
            "World of Warships — Stream Mise à jour 15.11",
            "Présentation officielle de la mise à jour 15.11, nouveaux navires et Twitch Drops exclusifs.",
            "wows_stream",
            Some("https://www.twitch.tv/worldofwarships"),
            now + Duration::hours(2),
        ),
        (
            "WoWS — Developer Q&A & Patch Notes 15.11",
            "Session questions-réponses avec l'équipe de développement World of Warships.",
            "wows_stream",
            Some("https://www.youtube.com/@worldofwarships"),
            now + Duration::days(1) + Duration::hours(4),
        ),
        (
            "WoWS — Tournoi Batailles de Clans (Saison en cours)",
            "Diffusion officielle des matchs phares et drops communautaires.",
            "wows_stream",
            Some("https://www.twitch.tv/worldofwarships"),
            now + Duration::days(3) + Duration::hours(1),
        ),
        (
            "WoWS — Naval News & Événements du Week-end",
            "Récapitulatif hebdomadaire des missions de combat et bonus spéciaux.",
            "wows_stream",
            Some("https://worldofwarships.eu/fr/news/"),
            now + Duration::days(5),
        ),
    ];

    let mut inserted = 0usize;

    for (title, description, category, url, start_dt) in streams {
        let existing_count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM events WHERE title = ?1 AND is_preloaded = 1",
            params![title],
            |row| row.get(0),
        )?;

        if existing_count == 0 {
            let id = Uuid::new_v4().to_string();
            conn.execute(
                "INSERT INTO events (
                    id, title, description, category, url, start_time, timezone,
                    is_active, is_preloaded, reminder_offsets, created_at, updated_at
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'Africa/Lome', 1, 1, '[15,10,5,0]', ?7, ?7)",
                params![
                    id,
                    title,
                    description,
                    category,
                    url,
                    start_dt.to_rfc3339(),
                    now_str
                ],
            )?;
            inserted += 1;
        }
    }

    Ok(inserted)
}
