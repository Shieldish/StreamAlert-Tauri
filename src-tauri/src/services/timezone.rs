use chrono::{DateTime, NaiveDateTime, TimeZone, Utc};
use chrono_tz::Tz;

/// Parse a timezone string (e.g. "Africa/Lome") and return `Tz`.
pub fn parse_timezone(tz_str: &str) -> Result<Tz, String> {
    tz_str
        .trim()
        .parse::<Tz>()
        .map_err(|_| format!("Fuseau horaire invalide : '{}'", tz_str))
}

/// Normalize a date/time input string into a UTC RFC3339 string.
/// Accepts:
/// - Full RFC3339 (e.g., "2026-12-01T16:00:00Z" or "2026-12-01T16:00:00+00:00")
/// - Local datetime without offset (e.g., "2026-12-01T16:00" or "2026-12-01T16:00:00" or "2026-12-01 16:00")
///   which is interpreted in `tz_str`.
pub fn normalize_to_utc(input: &str, tz_str: &str) -> Result<String, String> {
    let trimmed = input.trim();
    if let Ok(dt) = DateTime::parse_from_rfc3339(trimmed) {
        return Ok(dt.with_timezone(&Utc).to_rfc3339());
    }

    let tz = parse_timezone(tz_str)?;

    let naive = NaiveDateTime::parse_from_str(trimmed, "%Y-%m-%dT%H:%M:%S")
        .or_else(|_| NaiveDateTime::parse_from_str(trimmed, "%Y-%m-%dT%H:%M"))
        .or_else(|_| NaiveDateTime::parse_from_str(trimmed, "%Y-%m-%d %H:%M:%S"))
        .or_else(|_| NaiveDateTime::parse_from_str(trimmed, "%Y-%m-%d %H:%M"))
        .map_err(|_| format!("Format de date/heure invalide : '{}'", input))?;

    let local_dt = tz
        .from_local_datetime(&naive)
        .earliest()
        .ok_or_else(|| format!("Date/heure ambiguë ou inexistante dans '{}'", tz_str))?;

    Ok(local_dt.with_timezone(&Utc).to_rfc3339())
}

/// List commonly used IANA timezones, with Africa/Lome first.
pub fn common_timezones() -> Vec<&'static str> {
    vec![
        "Africa/Lome",
        "UTC",
        "Europe/Paris",
        "Europe/London",
        "Europe/Berlin",
        "America/New_York",
        "America/Chicago",
        "America/Los_Angeles",
        "Asia/Tokyo",
        "Asia/Shanghai",
    ]
}
