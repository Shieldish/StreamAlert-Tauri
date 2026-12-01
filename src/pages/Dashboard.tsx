import { useState } from "react";
import { Bell, CalendarClock, ExternalLink, History, Radio } from "lucide-react";
import { api } from "../api/tauri";
import { EventDetailModal } from "../components/EventDetailModal";
import type { AppSettings, Event, ReminderLog } from "../types";
import {
  cleanTitle,
  formatCountdown,
  formatDateGroupKey,
  formatDateGroupLabel,
  formatDateTimeInTz,
  formatTimeInTz,
} from "../utils/date";

interface DashboardProps {
  events: Event[];
  logs: ReminderLog[];
  settings: AppSettings;
  nowMs: number;
  onNavigateEvents: () => void;
}

export function Dashboard({
  events,
  logs,
  settings,
  nowMs,
  onNavigateEvents,
}: DashboardProps) {
  const [detailEvent, setDetailEvent] = useState<Event | null>(null);

  const activeEvents = events.filter((ev) => ev.isActive);
  const upcomingEvents = activeEvents
    .filter((ev) => !formatCountdown(ev.startTime, nowMs).isPast)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const nextEvent = upcomingEvents[0] ?? null;
  const nextCountdown = nextEvent ? formatCountdown(nextEvent.startTime, nowMs) : null;

  const groupedUpcoming = upcomingEvents.slice(0, 8).reduce<
    Array<{ key: string; label: string; items: Event[] }>
  >((groups, ev) => {
    const key = formatDateGroupKey(ev.startTime, settings.timezone);
    const existing = groups.find((g) => g.key === key);
    if (existing) {
      existing.items.push(ev);
    } else {
      groups.push({
        key,
        label: formatDateGroupLabel(ev.startTime, settings.timezone, nowMs),
        items: [ev],
      });
    }
    return groups;
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">
            Suivi en temps réel ({settings.timezone}) -{" "}
            {settings.notificationsPaused
              ? "Notifications en pause"
              : settings.notificationsEnabled
                ? "Notifications actives"
                : "Notifications désactivées"}
          </p>
        </div>
        <button className="btn btn-primary" onClick={onNavigateEvents}>
          <CalendarClock size={16} />
          Gérer les événements
        </button>
      </div>

      {nextEvent && nextCountdown ? (
        <div
          className="hero-card"
          style={{ cursor: "pointer" }}
          onClick={() => setDetailEvent(nextEvent)}
        >
          <div style={{ flex: 1, minWidth: 260 }}>
            <div className="badge badge-accent" style={{ marginBottom: 10 }}>
              <Radio size={12} />
              Prochain stream
            </div>
            <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>{cleanTitle(nextEvent.title)}</h2>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 10 }}>
              {formatDateTimeInTz(nextEvent.startTime, settings.timezone)}
            </div>
            {nextEvent.url && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  void api.openUrl(nextEvent.url!);
                }}
              >
                <ExternalLink size={13} />
                Ouvrir le lien
              </button>
            )}
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>
              Compte à rebours
            </div>
            <div className="hero-countdown">{nextCountdown.label}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
              Rappels : {nextEvent.reminderOffsets.map((m) => `${m}m`).join(", ")}
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: 24, textAlign: "center", padding: 32 }}>
          <p style={{ margin: 0, color: "var(--text-secondary)" }}>
            Aucun événement actif à venir. Ajoutez un stream ou préchargez les streams WoWS.
          </p>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Événements actifs</div>
          <div className="stat-value">{activeEvents.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">À venir</div>
          <div className="stat-value">{upcomingEvents.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rappels envoyés</div>
          <div className="stat-value">{logs.filter((l) => l.status === "sent").length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Fuseau horaire</div>
          <div className="stat-value" style={{ fontSize: 18 }}>
            {settings.timezone}
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <h3 className="section-title">
            <CalendarClock size={16} />
            Prochains événements
          </h3>
          {groupedUpcoming.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13 }}>Aucun événement planifié.</p>
          ) : (
            groupedUpcoming.map((group) => (
              <div key={group.key} className="date-group">
                <div className="date-group-header">
                  <span>{group.label}</span>
                  <span className="badge badge-accent">{group.items.length}</span>
                </div>
                <div className="event-list">
                  {group.items.map((ev) => {
                    const cd = formatCountdown(ev.startTime, nowMs);
                    return (
                      <div
                        key={ev.id}
                        className="event-item clickable"
                        onClick={() => setDetailEvent(ev)}
                      >
                        <div className="time-pill">
                          {formatTimeInTz(ev.startTime, settings.timezone)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{cleanTitle(ev.title)}</div>
                        </div>
                        <span className={`badge ${cd.isLive ? "badge-danger" : "badge-accent"}`}>
                          {cd.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3 className="section-title">
            <History size={16} />
            Historique des rappels
          </h3>
          {logs.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
              Aucun rappel envoyé pour le moment.
            </p>
          ) : (
            <div className="event-list">
              {logs.slice(0, 6).map((log) => (
                <div key={log.id} className="event-item" style={{ padding: "10px 12px" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{cleanTitle(log.eventTitle)}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                      <Bell size={10} style={{ marginRight: 4, verticalAlign: "middle" }} />
                      {log.offsetMinutes === 0 ? "Au démarrage" : `-${log.offsetMinutes} min`} •{" "}
                      {formatDateTimeInTz(log.sentAt, settings.timezone)}
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      log.status === "sent" ? "badge-success" : "badge-warning"
                    }`}
                  >
                    {log.status === "sent" ? "Envoyé" : "Manqué"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          timezone={settings.timezone}
          nowMs={nowMs}
          onClose={() => setDetailEvent(null)}
        />
      )}
    </div>
  );
}
