import { useState } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import {
  Download,
  Edit2,
  ExternalLink,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { api } from "../api/tauri";
import type { AppSettings, CreateEventInput, Event, UpdateEventInput } from "../types";
import { EventDetailModal } from "../components/EventDetailModal";
import { EventModal } from "../components/EventModal";
import {
  cleanTitle,
  formatCountdown,
  formatDateGroupKey,
  formatDateGroupLabel,
  formatTimeInTz,
} from "../utils/date";

interface EventsProps {
  events: Event[];
  settings: AppSettings;
  timezones: string[];
  nowMs: number;
  onCreate: (input: CreateEventInput) => Promise<void>;
  onUpdate: (input: UpdateEventInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggle: (id: string, isActive: boolean) => Promise<void>;
  onPreloadWows: () => Promise<number>;
  onImportIcs: (path: string) => Promise<number>;
  onExportIcs: (path: string) => Promise<number>;
  onNotifyStatus: (msg: string) => void;
}

export function Events({
  events,
  settings,
  timezones,
  nowMs,
  onCreate,
  onUpdate,
  onDelete,
  onToggle,
  onPreloadWows,
  onImportIcs,
  onExportIcs,
  onNotifyStatus,
}: EventsProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "wows">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [detailEvent, setDetailEvent] = useState<Event | null>(null);
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = events
    .filter((ev) => {
      const matchesSearch =
        ev.title.toLowerCase().includes(search.toLowerCase()) ||
        ev.description.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (filter === "active") return ev.isActive;
      if (filter === "wows") return ev.category === "wows_stream" || ev.isPreloaded;
      return true;
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const groupedByDate = filtered.reduce<Array<{ key: string; label: string; items: Event[] }>>(
    (groups, ev) => {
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
    },
    []
  );

  const handleSaveModal = async (data: CreateEventInput | UpdateEventInput, isEdit: boolean) => {
    if (isEdit) {
      await onUpdate(data as UpdateEventInput);
      onNotifyStatus("Événement mis à jour.");
    } else {
      await onCreate(data as CreateEventInput);
      onNotifyStatus("Événement créé.");
    }
  };

  const handlePreload = async () => {
    const count = await onPreloadWows();
    onNotifyStatus(
      count > 0
        ? `${count} stream(s) World of Warships préchargé(s).`
        : "Les streams WoWS sont déjà présents."
    );
  };

  const handleImport = async () => {
    const selected = await open({
      multiple: false,
      filters: [{ name: "iCalendar", extensions: ["ics"] }],
    });
    if (typeof selected === "string") {
      const count = await onImportIcs(selected);
      onNotifyStatus(`${count} événement(s) importé(s) depuis .ics.`);
    }
  };

  const handleExport = async () => {
    const target = await save({
      defaultPath: "streamalert-events.ics",
      filters: [{ name: "iCalendar", extensions: ["ics"] }],
    });
    if (target) {
      const count = await onExportIcs(target);
      onNotifyStatus(`${count} événement(s) exporté(s) en .ics.`);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Événements & Streams</h1>
          <p className="page-subtitle">
            {events.length} événement(s) enregistrés dans SQLite
          </p>
        </div>

        <div className="actions-row">
          <button className="btn" onClick={handlePreload}>
            <Sparkles size={15} />
            Précharger WoWS
          </button>
          <button className="btn" onClick={handleImport}>
            <Upload size={15} />
            Importer .ics
          </button>
          <button className="btn" onClick={handleExport}>
            <Download size={15} />
            Exporter .ics
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditingEvent(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            Nouvel événement
          </button>
        </div>
      </div>

      <div
        className="actions-row"
        style={{ justifyContent: "space-between", marginBottom: 18 }}
      >
        <div style={{ position: "relative", flex: 1, maxWidth: 340 }}>
          <Search
            size={15}
            style={{
              position: "absolute",
              left: 11,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
            }}
          />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder="Rechercher un événement..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="chips-row">
          <button
            className={`chip ${filter === "all" ? "selected" : ""}`}
            onClick={() => setFilter("all")}
          >
            Tous ({events.length})
          </button>
          <button
            className={`chip ${filter === "active" ? "selected" : ""}`}
            onClick={() => setFilter("active")}
          >
            Actifs ({events.filter((e) => e.isActive).length})
          </button>
          <button
            className={`chip ${filter === "wows" ? "selected" : ""}`}
            onClick={() => setFilter("wows")}
          >
            WoWS
          </button>
        </div>
      </div>

      <div>
        {groupedByDate.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 36 }}>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Aucun événement ne correspond à votre recherche.
            </p>
          </div>
        ) : (
          groupedByDate.map((group) => (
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
                      className={`event-item clickable ${ev.isActive ? "" : "inactive"}`}
                      onClick={() => setDetailEvent(ev)}
                    >
                      <div className="time-pill">
                        {formatTimeInTz(ev.startTime, settings.timezone)}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <span style={{ fontWeight: 700, fontSize: 15 }}>{cleanTitle(ev.title)}</span>
                          {ev.isPreloaded && <span className="badge badge-accent">WoWS</span>}
                          <span
                            className={`badge ${
                              cd.isLive
                                ? "badge-danger"
                                : cd.isPast
                                  ? "badge-warning"
                                  : "badge-success"
                            }`}
                          >
                            {cd.label}
                          </span>
                        </div>
                        {ev.description && (
                          <div
                            style={{
                              fontSize: 12,
                              color: "var(--text-secondary)",
                              marginTop: 4,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {ev.description}
                          </div>
                        )}
                      </div>

                      <div
                        className="actions-row"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {ev.url && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            title="Ouvrir le lien"
                            onClick={() => void api.openUrl(ev.url!)}
                          >
                            <ExternalLink size={14} />
                          </button>
                        )}
                        <label className="switch" title={ev.isActive ? "Désactiver" : "Activer"}>
                          <input
                            type="checkbox"
                            checked={ev.isActive}
                            onChange={(e) => onToggle(ev.id, e.target.checked)}
                          />
                          <span className="slider" />
                        </label>
                        <button
                          className="btn btn-sm"
                          title="Modifier"
                          onClick={() => {
                            setEditingEvent(ev);
                            setModalOpen(true);
                          }}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          title="Supprimer"
                          onClick={() => setEventToDelete(ev)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          timezone={settings.timezone}
          nowMs={nowMs}
          onClose={() => setDetailEvent(null)}
          onEdit={(ev) => {
            setEditingEvent(ev);
            setModalOpen(true);
          }}
          onToggle={(id, isActive) => void onToggle(id, isActive)}
        />
      )}

      {modalOpen && (
        <EventModal
          event={editingEvent}
          defaultTimezone={settings.timezone}
          defaultOffsets={settings.defaultReminderOffsets}
          timezones={timezones}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveModal}
        />
      )}

      {eventToDelete && (
        <div
          className="modal-backdrop"
          onClick={() => !deleting && setEventToDelete(null)}
        >
          <div
            className="modal"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: "0 0 10px", fontSize: 18 }}>
              Confirmer la suppression
            </h2>
            <p
              style={{
                margin: "0 0 18px",
                fontSize: 14,
                color: "var(--text-secondary)",
                lineHeight: 1.5,
              }}
            >
              Voulez-vous vraiment supprimer l'événement{" "}
              <strong style={{ color: "var(--text-primary)" }}>
                {cleanTitle(eventToDelete.title)}
              </strong>{" "}
              ? Cette action est irréversible.
            </p>
            <div className="actions-row" style={{ justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn"
                disabled={deleting}
                onClick={() => setEventToDelete(null)}
              >
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await onDelete(eventToDelete.id);
                    setEventToDelete(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
              >
                <Trash2 size={14} />
                {deleting ? "Suppression..." : "Supprimer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
