use chrono::Utc;
use rusqlite::{params, Connection};
use uuid::Uuid;

pub fn seed_initial_data(conn: &Connection) -> Result<(), rusqlite::Error> {
    let seed_version: Option<String> = conn
        .query_row(
            "SELECT value FROM settings WHERE key = 'seed_version'",
            [],
            |row| row.get(0),
        )
        .ok();

    if seed_version.as_deref() == Some("wows_15_11_v2") {
        return Ok(());
    }

    preload_wows_streams(conn)?;

    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('seed_version', 'wows_15_11_v2')",
        [],
    )?;

    Ok(())
}

pub fn preload_wows_streams(conn: &Connection) -> Result<usize, rusqlite::Error> {
    let now_str = Utc::now().to_rfc3339();

    let twitch_official = Some("https://www.twitch.tv/worldofwarships");
    let discord_official = Some("https://discord.com/invite/worldofwarships");

    let streams: Vec<(&str, &str, &str, Option<&str>, &str)> = vec![
        // --- Discord Activités & Drops ---
        (
            "WoWS Discord - Calendrier de l'Avent (Ouverture quotidienne)",
            "Du 1er au 24 déc. à 16:00 UTC : nouvelle porte et tombola chaque jour (conteneurs Cadeau & Méga cadeau du Père Noël).",
            "wows_stream",
            discord_official,
            "2026-12-01T16:00:00Z",
        ),
        (
            "WoWS Discord - Père Noël invisible (Ouverture des nominations)",
            "Du 4 au 20 déc. (23:59 UTC) : nominez un ami pour lui offrir un navire et recevez 1x Méga cadeau du Père Noël.",
            "wows_stream",
            discord_official,
            "2026-12-04T00:00:00Z",
        ),
        (
            "WoWS Discord - Père Noël invisible (Annonce des gagnants)",
            "Annonce des gagnants du Père Noël invisible de la communauté (livraison sous 5 jours).",
            "wows_stream",
            discord_official,
            "2027-01-05T16:00:00Z",
        ),
        (
            "WoWS Discord - Date limite inscription Drop Discord 15.11",
            "Rejoignez le serveur Discord officiel et liez votre compte Wargaming (#quai-des-arrivées) d'ici le 6 janvier.",
            "wows_stream",
            discord_official,
            "2027-01-06T12:00:00Z",
        ),
        (
            "WoWS Discord - Drop Discord 15.11 (1x Cadeau du Père Noël)",
            "Réception de la mission festive Drop Discord 15.11 : accomplissez-la pour obtenir 1x conteneur Cadeau du Père Noël.",
            "wows_stream",
            discord_official,
            "2027-01-08T12:00:00Z",
        ),
        // --- Twitch Streams des fêtes (Officiel) ---
        (
            "WoWS 15.11 - Stream des fêtes tchèque (1x Cadeau du Père Noël)",
            "Fenêtre : 4 déc. 17:00–19:00 UTC. Regardez 60 min sur la chaîne officielle pour obtenir 1x Cadeau du Père Noël.",
            "wows_stream",
            twitch_official,
            "2026-12-04T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Stream des fêtes français (1x Cadeau du Père Noël)",
            "Fenêtre : 8 déc. 17:00–19:00 UTC. Regardez 60 min sur la chaîne officielle pour obtenir 1x Cadeau du Père Noël.",
            "wows_stream",
            twitch_official,
            "2026-12-08T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Stream des fêtes allemand (1x Cadeau du Père Noël)",
            "Fenêtre : 9 déc. 17:00–19:00 UTC. Regardez 60 min sur la chaîne officielle pour obtenir 1x Cadeau du Père Noël.",
            "wows_stream",
            twitch_official,
            "2026-12-09T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Armchair Admirals: Pearl Harbor (Camouflage Ciel dégagé)",
            "Fenêtre : 11 déc. 17:00–23:59 UTC. Regardez 90 min sur la chaîne officielle pour le camouflage permanent Ciel dégagé.",
            "wows_stream",
            twitch_official,
            "2026-12-11T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Stream des fêtes polonais (1x Cadeau du Père Noël)",
            "Fenêtre : 16 déc. 17:00–19:00 UTC. Regardez 60 min sur la chaîne officielle pour obtenir 1x Cadeau du Père Noël.",
            "wows_stream",
            twitch_official,
            "2026-12-16T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Stream des fêtes en anglais (8 Drops + 1x Méga cadeau)",
            "17 déc. 17:00 UTC (EU + NA). 8 paliers de Drops ; en récupérer 6 rapporte 1x Méga cadeau du Père Noël supplémentaire !",
            "wows_stream",
            twitch_official,
            "2026-12-17T17:00:00Z",
        ),
        // --- Twitch Drops hebdomadaires d'hiver & Contributeurs (CC) ---
        (
            "WoWS 15.11 - Semaine 1 : Drop mystère (VIII Enterprise / Eskimo)",
            "Du 2 déc. 23:00 UTC au 9 déc. 22:59 UTC. 90 min sur la chaîne officielle : chance d'obtenir VIII Enterprise, Vrijheid ou Eskimo.",
            "wows_stream",
            twitch_official,
            "2026-12-02T23:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 1 : Mission & Conteneur Twitch",
            "Du 3 déc. 15:00 UTC au 10 déc. 16:59 UTC. 90 min (400 Jetons) + 180 min (1x Conteneur Twitch) sur toute chaîne avec Drops.",
            "wows_stream",
            twitch_official,
            "2026-12-03T15:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 2 : Drop direct officiel (250 Jetons)",
            "Du 9 déc. 23:00 UTC au 16 déc. 22:59 UTC. 90 min sur la chaîne officielle pour 250 Jetons Communauté.",
            "wows_stream",
            twitch_official,
            "2026-12-09T23:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 2 : Mission & Conteneur Twitch",
            "Du 10 déc. 17:00 UTC au 17 déc. 16:59 UTC. 90 min (400 Jetons) + 180 min (1x Conteneur Twitch) sur toute chaîne avec Drops.",
            "wows_stream",
            twitch_official,
            "2026-12-10T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 3 : Drop direct officiel (250 Jetons)",
            "Du 16 déc. 23:00 UTC au 23 déc. 22:59 UTC. 90 min sur la chaîne officielle pour 250 Jetons Communauté.",
            "wows_stream",
            twitch_official,
            "2026-12-16T23:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 3 : Mission & Conteneur Twitch",
            "Du 17 déc. 17:00 UTC au 24 déc. 16:59 UTC. 90 min (400 Jetons) + 180 min (1x Conteneur Twitch) sur toute chaîne avec Drops.",
            "wows_stream",
            twitch_official,
            "2026-12-17T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Drops Contributeurs CC (2x Cadeau du Père Noël)",
            "Du 23 déc. 23:00 UTC au 6 janv. 22:59 UTC. Regardez les chaînes des CC participants : 2h (1er conteneur) et 4h (2e conteneur).",
            "wows_stream",
            Some("https://www.twitch.tv/directory/category/world-of-warships"),
            "2026-12-23T23:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 4 : Mission & Conteneur Twitch",
            "Du 24 déc. 17:00 UTC au 31 déc. 16:59 UTC. 90 min (400 Jetons) + 180 min (1x Conteneur Twitch) sur toute chaîne avec Drops.",
            "wows_stream",
            twitch_official,
            "2026-12-24T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 5 : Mission & Conteneur Twitch",
            "Du 31 déc. 17:00 UTC au 7 janv. 16:59 UTC. 90 min (400 Jetons) + 180 min (1x Conteneur Twitch) sur toute chaîne avec Drops.",
            "wows_stream",
            twitch_official,
            "2026-12-31T17:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 6 : Drop direct officiel (250 Jetons)",
            "Du 6 janv. 23:00 UTC au 13 janv. 22:59 UTC. 90 min sur la chaîne officielle pour 250 Jetons Communauté.",
            "wows_stream",
            twitch_official,
            "2027-01-06T23:00:00Z",
        ),
        (
            "WoWS 15.11 - Semaine 6 : Mission & Conteneur Twitch",
            "Du 7 janv. 17:00 UTC au 14 janv. 02:59 UTC. 90 min (400 Jetons) + 180 min (1x Conteneur Twitch) sur toute chaîne avec Drops.",
            "wows_stream",
            twitch_official,
            "2027-01-07T17:00:00Z",
        ),
    ];

    let mut inserted = 0usize;

    for (title, description, category, url, start_iso) in streams {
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
                params![id, title, description, category, url, start_iso, now_str],
            )?;
            inserted += 1;
        }
    }

    Ok(inserted)
}
