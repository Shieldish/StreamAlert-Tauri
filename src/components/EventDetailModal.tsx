import { Bell, Calendar, Clock, ExternalLink, Globe, Info, X } from "lucide-react";
import { api } from "../api/tauri";
import type { Event } from "../types";
import { cleanTitle, formatCountdown, formatDateTimeInTz, formatTimeInTz } from "../utils/date";

interface EventDetailModalProps {
  event: Event;
  timezone: string;
  nowMs: number;
  onClose: () => void;
  onEdit?: (event: Event) => void;
  onToggle?: (id: string, isActive: boolean) => void;
}

export function EventDetailModal({
  event,
  timezone,
  nowMs,
  onClose,
  onEdit,
  onToggle,
}: EventDetailModalProps) {
  const cd = formatCountdown(event.startTime, nowMs);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="page-header" style={{ marginBottom: 14, alignItems: "flex-start" }}>
          <div style={{ flex: 1, paddingRight: 12 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              {event.isPreloaded && <span className="badge badge-accent">WoWS</span>}
              <span className="badge badge-accent">{event.category}</span>
              <span
                className={`badge ${
                  !event.isActive
                    ? "badge-warning"
                    : cd.isLive
                      ? "badge-danger"
                      : cd.isPast
                        ? "badge-warning"
                        : "badge-success"
                }`}
              >
                {!event.isActive ? "Désactivé" : cd.label}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 19, lineHeight: 1.3 }}>{cleanTitle(event.title)}</h2>
          </div>
          <button className="btn btn-sm" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        <div
          className="card"
          style={{
            padding: 14,
            marginBottom: 14,
            boxShadow: "none",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <Calendar size={15} color="var(--accent)" />
            <span>{formatDateTimeInTz(event.startTime, timezone)}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <Clock size={15} color="var(--accent)" />
            <span>
              Heure locale : <strong>{formatTimeInTz(event.startTime, timezone)}</strong> ({timezone})
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <Globe size={15} color="var(--accent)" />
            <span>Fuseau source : {event.timezone}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <Bell size={15} color="var(--accent)" />
            <span>
              Rappels configurés :{" "}
              {event.reminderOffsets.length > 0
                ? event.reminderOffsets
                    .map((m) => (m === 0 ? "Au démarrage (0m)" : `-${m} min`))
                    .join(", ")
                : "Aucun"}
            </span>
          </div>
        </div>

        <div className="form-group">
          <div className="form-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Info size={13} />
            Détails & Description
          </div>
          <div
            style={{
              background: "var(--bg-input)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: 12,
              fontSize: 13,
              lineHeight: 1.55,
              color: "var(--text-primary)",
              whiteSpace: "pre-wrap",
            }}
          >
            {event.description || "Aucune description fournie."}
          </div>
        </div>

        {event.url && (
          <div style={{ marginBottom: 16 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => void api.openUrl(event.url!)}
            >
              <ExternalLink size={15} />
              Ouvrir le lien du stream ({event.url})
            </button>
          </div>
        )}

        <div
          style={{
            fontSize: 11,
            color: "var(--text-muted)",
            marginBottom: 14,
          }}
        >
          Créé le {formatDateTimeInTz(event.createdAt, timezone)} • Mis à jour le{" "}
          {formatDateTimeInTz(event.updatedAt, timezone)}
        </div>

        <div className="actions-row" style={{ justifyContent: "flex-end" }}>
          {onToggle && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                onToggle(event.id, !event.isActive);
                onClose();
              }}
            >
              {event.isActive ? "Désactiver" : "Activer"}
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                onClose();
                onEdit(event);
              }}
            >
              Modifier
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
