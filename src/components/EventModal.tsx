import { useState } from "react";
import { X } from "lucide-react";
import type { CreateEventInput, Event, UpdateEventInput } from "../types";
import { toLocalDateTimeInputValue } from "../utils/date";

interface EventModalProps {
  event: Event | null;
  defaultTimezone: string;
  defaultOffsets: number[];
  timezones: string[];
  onClose: () => void;
  onSave: (data: CreateEventInput | UpdateEventInput, isEdit: boolean) => Promise<void>;
}

const PRESET_OFFSETS = [60, 30, 15, 10, 5, 0];

export function EventModal({
  event,
  defaultTimezone,
  defaultOffsets,
  timezones,
  onClose,
  onSave,
}: EventModalProps) {
  const isEdit = Boolean(event);
  const initialTz = event?.timezone ?? defaultTimezone;

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [category, setCategory] = useState(event?.category ?? "wows_stream");
  const [url, setUrl] = useState(event?.url ?? "");
  const [timezone, setTimezone] = useState(initialTz);
  const [startTime, setStartTime] = useState(
    event
      ? toLocalDateTimeInputValue(event.startTime, initialTz)
      : toLocalDateTimeInputValue(new Date(Date.now() + 3600_000).toISOString(), initialTz)
  );
  const [offsets, setOffsets] = useState<number[]>(event?.reminderOffsets ?? defaultOffsets);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleOffset = (val: number) => {
    setOffsets((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val].sort((a, b) => b - a)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Le titre est requis.");
      return;
    }
    if (!startTime) {
      setError("La date et l'heure sont requises.");
      return;
    }

    setSaving(true);
    try {
      if (isEdit && event) {
        await onSave(
          {
            id: event.id,
            title: title.trim(),
            description: description.trim(),
            category,
            url: url.trim() || null,
            startTime,
            timezone,
            reminderOffsets: offsets,
          },
          true
        );
      } else {
        await onSave(
          {
            title: title.trim(),
            description: description.trim(),
            category,
            url: url.trim() || null,
            startTime,
            timezone,
            isActive: true,
            reminderOffsets: offsets,
          },
          false
        );
      }
      onClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="page-header" style={{ marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>
            {isEdit ? "Modifier l'événement" : "Nouvel événement"}
          </h2>
          <button className="btn btn-sm" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Titre *</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: World of Warships - Stream 15.11"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="textarea"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes, récompenses Twitch Drops..."
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Catégorie</label>
              <select
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="wows_stream">World of Warships</option>
                <option value="twitch">Twitch</option>
                <option value="youtube">YouTube</option>
                <option value="custom">Personnalisé</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Fuseau horaire</label>
              <select
                className="select"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Date et heure de début *</label>
            <input
              className="input"
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Lien du stream (optionnel)</label>
            <input
              className="input"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.twitch.tv/worldofwarships"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Rappels avant le début</label>
            <div className="chips-row">
              {PRESET_OFFSETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip ${offsets.includes(m) ? "selected" : ""}`}
                  onClick={() => toggleOffset(m)}
                >
                  {m === 0 ? "Au démarrage (0m)" : `-${m} min`}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="badge badge-danger" style={{ marginBottom: 12, padding: "8px 12px" }}>
              {error}
            </div>
          )}

          <div className="actions-row" style={{ justifyContent: "flex-end", marginTop: 18 }}>
            <button type="button" className="btn" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Enregistrement..." : isEdit ? "Enregistrer" : "Créer l'événement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
