import { Bell, CalendarClock, ExternalLink, History, Radio } from "lucide-react";
import type { AppSettings, Event, ReminderLog } from "../types";
import { formatCountdown, formatDateTimeInTz } from "../utils/date";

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
  const activeEvents = events.filter((ev) => ev.isActive);
  const upcomingEvents = activeEvents
    .filter((ev) => !formatCountdown(ev.startTime, nowMs).isPast)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const nextEvent = upcomingEvents[0] ?? null;
  const nextCountdown = nextEvent ? formatCountdown(nextEvent.startTime, nowMs) : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-subtitle">
            Suivi en temps réel ({settings.timezone}) —{" "}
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
        <div className="hero-card">
          <div style={{ flex: 1, minWidth: 260 }}>
            <div className="badge badge-accent" style={{ marginBottom: 10 }}>
              <Radio size={12} />
              Prochain stream
            </div>
            <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>{nextEvent.title}</h2>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 10 }}>
              {formatDateTimeInTz(nextEvent.startTime, settings.timezone)}
            </div>
            {nextEvent.url && (
              <a
                href={nextEvent.url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm"
                style={{ textDecoration: "none" }}
              >
                <ExternalLink size={13} />
                Ouvrir le lien
              </a>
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
          {upcomingEvents.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13 }}>Aucun événement planifié.</p>
          ) : (
            <div className="event-list">
              {upcomingEvents.slice(0, 5).map((ev) => {
                const cd = formatCountdown(ev.startTime, nowMs);
                return (
                  <div key={ev.id} className="event-item">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{ev.title}</div>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 3 }}>
                        {formatDateTimeInTz(ev.startTime, settings.timezone)}
                      </div>
                    </div>
                    <span className={`badge ${cd.isLive ? "badge-danger" : "badge-accent"}`}>
                      {cd.label}
                    </span>
                  </div>
                );
              })}
            </div>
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
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{log.eventTitle}</div>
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
    </div>
  );
}
