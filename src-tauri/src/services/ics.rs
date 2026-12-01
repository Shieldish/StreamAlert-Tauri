use chrono::{DateTime, NaiveDate, NaiveDateTime, TimeZone, Utc};

use crate::models::{CreateEventInput, Event};
use crate::services::timezone::parse_timezone;

fn escape_ics_text(text: &str) -> String {
    text.replace('\\', "\\\\")
        .replace(';', "\\;")
        .replace(',', "\\,")
        .replace("\r\n", "\\n")
        .replace('\n', "\\n")
}

fn unescape_ics_text(text: &str) -> String {
    text.replace("\\n", "\n")
        .replace("\\N", "\n")
        .replace("\\,", ",")
        .replace("\\;", ";")
        .replace("\\\\", "\\")
}

fn unfold_ics_lines(content: &str) -> Vec<String> {
    let normalized = content.replace("\r\n", "\n").replace('\r', "\n");
    let mut unfolded: Vec<String> = Vec::new();
    for line in normalized.lines() {
        if (line.starts_with(' ') || line.starts_with('\t')) && !unfolded.is_empty() {
            if let Some(last) = unfolded.last_mut() {
                last.push_str(line.trim_start_matches([' ', '\t']));
            }
        } else {
            unfolded.push(line.to_string());
        }
    }
    unfolded
}

fn parse_ics_datetime(key_part: &str, value_part: &str, default_tz: &str) -> Result<(String, String), String> {
    let val = value_part.trim();
    let tz_param = key_part
        .split(';')
        .skip(1)
        .find_map(|p| p.strip_prefix("TZID="))
        .unwrap_or(default_tz);

    if val.ends_with('Z') {
        let naive = NaiveDateTime::parse_from_str(val.trim_end_matches('Z'), "%Y%m%dT%H%M%S")
            .map_err(|_| format!("Date ICS UTC invalide : '{}'", val))?;
        let dt = DateTime::<Utc>::from_naive_utc_and_offset(naive, Utc);
        return Ok((dt.to_rfc3339(), default_tz.to_string()));
    }

    if let Ok(naive) = NaiveDateTime::parse_from_str(val, "%Y%m%dT%H%M%S") {
        let tz = parse_timezone(tz_param).unwrap_or_else(|_| chrono_tz::Africa::Lome);
        let local_dt = tz
            .from_local_datetime(&naive)
            .earliest()
            .ok_or_else(|| format!("Date ICS ambiguë : '{}'", val))?;
        return Ok((local_dt.with_timezone(&Utc).to_rfc3339(), tz.name().to_string()));
    }

    if let Ok(date) = NaiveDate::parse_from_str(val, "%Y%m%d") {
        let naive = date
            .and_hms_opt(12, 0, 0)
            .ok_or_else(|| "Heure invalide".to_string())?;
        let tz = parse_timezone(tz_param).unwrap_or_else(|_| chrono_tz::Africa::Lome);
        let local_dt = tz
            .from_local_datetime(&naive)
            .earliest()
            .ok_or_else(|| format!("Date ICS ambiguë : '{}'", val))?;
        return Ok((local_dt.with_timezone(&Utc).to_rfc3339(), tz.name().to_string()));
    }

    Err(format!("Format DTSTART ICS non supporté : '{}'", val))
}

pub fn parse_ics(content: &str, default_tz: &str, default_offsets: &[i64]) -> Result<Vec<CreateEventInput>, String> {
    let lines = unfold_ics_lines(content);
    let mut events = Vec::new();
    let mut in_event = false;

    let mut summary: Option<String> = None;
    let mut description: Option<String> = None;
    let mut url: Option<String> = None;
    let mut dtstart_utc: Option<String> = None;
    let mut event_tz: Option<String> = None;

    for line in lines {
        let trimmed = line.trim();
        if trimmed == "BEGIN:VEVENT" {
            in_event = true;
            summary = None;
            description = None;
            url = None;
            dtstart_utc = None;
            event_tz = None;
            continue;
        }
        if trimmed == "END:VEVENT" {
            if in_event {
                if let (Some(title), Some(start_time)) = (summary.take(), dtstart_utc.take()) {
                    events.push(CreateEventInput {
                        title,
                        description: description.take(),
                        category: Some("imported".to_string()),
                        url: url.take(),
                        start_time,
                        timezone: Some(event_tz.take().unwrap_or_else(|| default_tz.to_string())),
                        is_active: Some(true),
                        reminder_offsets: Some(default_offsets.to_vec()),
                    });
                }
            }
            in_event = false;
            continue;
        }
        if !in_event {
            continue;
        }

        if let Some((key, value)) = trimmed.split_once(':') {
            let prop_name = key.split(';').next().unwrap_or("").to_uppercase();
            match prop_name.as_str() {
                "SUMMARY" => summary = Some(unescape_ics_text(value)),
                "DESCRIPTION" => description = Some(unescape_ics_text(value)),
                "URL" => {
                    let u = value.trim().to_string();
                    if !u.is_empty() {
                        url = Some(u);
                    }
                }
                "DTSTART" => {
                    if let Ok((utc_str, tz_name)) = parse_ics_datetime(key, value, default_tz) {
                        dtstart_utc = Some(utc_str);
                        event_tz = Some(tz_name);
                    }
                }
                _ => {}
            }
        }
    }

    if events.is_empty() {
        return Err("Aucun événement valide trouvé dans le fichier .ics.".to_string());
    }

    Ok(events)
}

pub fn export_ics(events: &[Event]) -> String {
    let mut out = String::new();
    out.push_str("BEGIN:VCALENDAR\r\n");
    out.push_str("VERSION:2.0\r\n");
    out.push_str("PRODID:-//StreamAlert v2//Tauri//FR\r\n");
    out.push_str("CALSCALE:GREGORIAN\r\n");
    out.push_str("METHOD:PUBLISH\r\n");

    let dtstamp = Utc::now().format("%Y%m%dT%H%M%SZ").to_string();

    for ev in events {
        let dtstart = DateTime::parse_from_rfc3339(&ev.start_time)
            .map(|dt| dt.with_timezone(&Utc).format("%Y%m%dT%H%M%SZ").to_string())
            .unwrap_or_else(|_| dtstamp.clone());

        out.push_str("BEGIN:VEVENT\r\n");
        out.push_str(&format!("UID:{}@streamalert.tauri\r\n", ev.id));
        out.push_str(&format!("DTSTAMP:{}\r\n", dtstamp));
        out.push_str(&format!("DTSTART:{}\r\n", dtstart));
        out.push_str(&format!("SUMMARY:{}\r\n", escape_ics_text(&ev.title)));
        if !ev.description.is_empty() {
            out.push_str(&format!(
                "DESCRIPTION:{}\r\n",
                escape_ics_text(&ev.description)
            ));
        }
        if let Some(ref u) = ev.url {
            if !u.is_empty() {
                out.push_str(&format!("URL:{}\r\n", u));
            }
        }
        out.push_str(&format!("CATEGORIES:{}\r\n", ev.category));
        out.push_str("END:VEVENT\r\n");
    }

    out.push_str("END:VCALENDAR\r\n");
    out
}
