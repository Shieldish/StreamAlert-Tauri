import { useState } from "react";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { BellRing, Download, Moon, RefreshCw, Sun, Trash2 } from "lucide-react";
import type { AppSettings } from "../types";

interface SettingsProps {
  settings: AppSettings;
  timezones: string[];
  appVersion: string;
  onSave: (next: AppSettings) => Promise<void>;
  onTestNotification: () => Promise<void>;
  onClearLogs: () => Promise<void>;
}

const OFFSET_OPTIONS = [60, 30, 15, 10, 5, 0];

export function Settings({
  settings,
  timezones,
  appVersion,
  onSave,
  onTestNotification,
  onClearLogs,
}: SettingsProps) {
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<Update | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateStatus(null);
    try {
      const update = await check();
      if (update) {
        setAvailableUpdate(update);
        setUpdateStatus(`Nouvelle version disponible : v${update.version}`);
      } else {
        setAvailableUpdate(null);
        setUpdateStatus(`Vous utilisez déjà la dernière version (v${appVersion}).`);
      }
    } catch (err) {
      const msg = String(err);
      if (msg.includes("release JSON") || msg.includes("404")) {
        setUpdateStatus(
          `Aucune mise à jour publiée sur GitHub pour le moment (v${appVersion} est à jour).`
        );
      } else {
        setUpdateStatus(`Impossible de vérifier les mises à jour : ${msg}`);
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!availableUpdate) return;
    setInstallingUpdate(true);
    setUpdateStatus("Téléchargement et installation de la mise à jour...");
    try {
      await availableUpdate.downloadAndInstall();
      await relaunch();
    } catch (err) {
      setUpdateStatus(`Erreur lors de la mise à jour : ${String(err)}`);
      setInstallingUpdate(false);
    }
  };
  const update = (patch: Partial<AppSettings>) => {
    void onSave({ ...settings, ...patch });
  };

  const toggleDefaultOffset = (offset: number) => {
    const exists = settings.defaultReminderOffsets.includes(offset);
    const next = exists
      ? settings.defaultReminderOffsets.filter((x) => x !== offset)
      : [...settings.defaultReminderOffsets, offset].sort((a, b) => b - a);
    update({ defaultReminderOffsets: next });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Paramètres</h1>
          <p className="page-subtitle">
            Configuration de StreamAlert v2, notifications Windows et System Tray
          </p>
        </div>
        <button className="btn btn-primary" onClick={onTestNotification}>
          <BellRing size={16} />
          Tester la notification
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 className="section-title">Général & Affichage</h3>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Fuseau horaire principal</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Utilisé pour l'affichage et les nouveaux événements (par défaut : Africa/Lome)
            </div>
          </div>
          <select
            className="select"
            style={{ width: 220 }}
            value={settings.timezone}
            onChange={(e) => update({ timezone: e.target.value })}
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Thème de l'interface</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Basculer entre le mode sombre et le mode clair
            </div>
          </div>
          <div className="actions-row">
            <button
              className={`btn btn-sm ${settings.theme === "dark" ? "btn-primary" : ""}`}
              onClick={() => update({ theme: "dark" })}
            >
              <Moon size={14} />
              Sombre
            </button>
            <button
              className={`btn btn-sm ${settings.theme === "light" ? "btn-primary" : ""}`}
              onClick={() => update({ theme: "light" })}
            >
              <Sun size={14} />
              Clair
            </button>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Rappels par défaut</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Délais pré-cochés lors de la création ou de l'importation d'un événement
            </div>
          </div>
          <div className="chips-row">
            {OFFSET_OPTIONS.map((m) => (
              <button
                key={m}
                className={`chip ${
                  settings.defaultReminderOffsets.includes(m) ? "selected" : ""
                }`}
                onClick={() => toggleDefaultOffset(m)}
              >
                {m === 0 ? "0m" : `-${m}m`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">Notifications & Système Windows</h3>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Activer les notifications</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Envoyer des alertes natives Windows avant chaque événement actif
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.notificationsEnabled}
              onChange={(e) => update({ notificationsEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Sonnerie de notification</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Joue une sonnerie audio à chaque alerte de rappel
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => update({ soundEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Pause des notifications</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Suspend temporairement toutes les alertes (synchronisé avec le Tray)
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.notificationsPaused}
              onChange={(e) => update({ notificationsPaused: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              Réduire dans le System Tray à la fermeture
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Garde StreamAlert actif en arrière-plan lorsque vous fermez la fenêtre
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.minimizeToTray}
              onChange={(e) => update({ minimizeToTray: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Démarrer avec Windows</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Lance automatiquement StreamAlert à l'ouverture de session
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.autostartEnabled}
              onChange={(e) => update({ autostartEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Historique des rappels</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Effacer les journaux de notifications passées
            </div>
          </div>
          <button className="btn btn-sm btn-danger" onClick={onClearLogs}>
            <Trash2 size={14} />
            Vider l'historique
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3 className="section-title">Mises à jour & Version</h3>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              Version actuelle : v{appVersion}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              {updateStatus ??
                "Vérifiez automatiquement les nouvelles versions publiées sur GitHub."}
            </div>
          </div>
          <div className="actions-row">
            <button
              className="btn btn-sm"
              onClick={handleCheckUpdate}
              disabled={checkingUpdate || installingUpdate}
            >
              <RefreshCw size={14} />
              {checkingUpdate ? "Vérification..." : "Vérifier les mises à jour"}
            </button>
            {availableUpdate && (
              <button
                className="btn btn-sm btn-primary"
                onClick={handleInstallUpdate}
                disabled={installingUpdate}
              >
                <Download size={14} />
                {installingUpdate ? "Installation..." : `Installer v${availableUpdate.version}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
