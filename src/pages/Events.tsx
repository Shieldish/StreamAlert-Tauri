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
import type { AppSettings, CreateEventInput, Event, UpdateEventInput } from "../types";
import { EventModal } from "../components/EventModal";
import { formatCountdown, formatDateTimeInTz } from "../utils/date";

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
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = events.filter((ev) => {
    const matchesSearch =
      ev.title.toLowerCase().includes(search.toLowerCase()) ||
      ev.description.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === "active") return ev.isActive;
    if (filter === "wows") return ev.category === "wows_stream" || ev.isPreloaded;
    return true;
  });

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

      <div className="event-list">
        {filtered.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 36 }}>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Aucun événement ne correspond à votre recherche.
            </p>
          </div>
        ) : (
          filtered.map((ev) => {
            const cd = formatCountdown(ev.startTime, nowMs);
            return (
              <div key={ev.id} className={`event-item ${ev.isActive ? "" : "inactive"}`}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{ev.title}</span>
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
                      }}
                    >
                      {ev.description}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
                    {formatDateTimeInTz(ev.startTime, settings.timezone)} ({ev.timezone}) • Rappels :{" "}
                    {ev.reminderOffsets.map((m) => `${m}m`).join(", ")}
                  </div>
                </div>

                <div className="actions-row">
                  {ev.url && (
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm"
                      title="Ouvrir le lien"
                    >
                      <ExternalLink size={14} />
                    </a>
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
          })
        )}
      </div>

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
                {eventToDelete.title}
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
