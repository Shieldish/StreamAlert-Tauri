import { useCallback, useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { Bell, Calendar, LayoutDashboard, Settings as SettingsIcon } from "lucide-react";
import { api } from "./api/tauri";
import { Dashboard } from "./pages/Dashboard";
import { Events } from "./pages/Events";
import { Settings } from "./pages/Settings";
import type {
  AppSettings,
  CreateEventInput,
  Event,
  ReminderLog,
  UpdateEventInput,
} from "./types";
import { formatClockInTz } from "./utils/date";

type Page = "dashboard" | "events" | "settings";

const DEFAULT_SETTINGS: AppSettings = {
  timezone: "Africa/Lome",
  defaultReminderOffsets: [15, 10, 5, 0],
  notificationsEnabled: true,
  notificationsPaused: false,
  soundEnabled: true,
  autostartEnabled: false,
  minimizeToTray: true,
  theme: "dark",
  missedReminderWindowMinutes: 30,
};

export function App() {
  const [page, setPage] = useState<Page>("dashboard");
  const [events, setEvents] = useState<Event[]>([]);
  const [logs, setLogs] = useState<ReminderLog[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [timezones, setTimezones] = useState<string[]>(["Africa/Lome", "UTC", "Europe/Paris"]);
  const [now, setNow] = useState(() => new Date());
  const [appVersion, setAppVersion] = useState("2.1.0");
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  const showToast = useCallback((title: string, body: string) => {
    setToast({ title, body });
    setTimeout(() => {
      setToast((current) => (current?.title === title && current?.body === body ? null : current));
    }, 5000);
  }, []);

  const refreshAll = useCallback(async () => {
    const [evList, logList, loadedSettings, tzList] = await Promise.all([
      api.listEvents(),
      api.listReminderLogs(50),
      api.getSettings(),
      api.listTimezones(),
    ]);
    setEvents(evList);
    setLogs(logList);
    setSettings(loadedSettings);
    setTimezones(tzList);
  }, []);

  useEffect(() => {
    void refreshAll();
    void getVersion().then(setAppVersion).catch(() => {});
  }, [refreshAll]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let unlistenReminder: (() => void) | undefined;
    let unlistenSettings: (() => void) | undefined;

    void api.onReminderTriggered((payload) => {
      showToast(payload.title, payload.body);
      void api.listReminderLogs(50).then(setLogs);
    }).then((fn) => {
      unlistenReminder = fn;
    });

    void api.onSettingsUpdated((next) => {
      setSettings(next);
    }).then((fn) => {
      unlistenSettings = fn;
    });

    return () => {
      unlistenReminder?.();
      unlistenSettings?.();
    };
  }, [showToast]);

  const handleCreateEvent = async (input: CreateEventInput) => {
    await api.createEvent(input);
    setEvents(await api.listEvents());
  };

  const handleUpdateEvent = async (input: UpdateEventInput) => {
    await api.updateEvent(input);
    setEvents(await api.listEvents());
  };

  const handleDeleteEvent = async (id: string) => {
    await api.deleteEvent(id);
    setEvents(await api.listEvents());
    showToast("Suppression", "Événement supprimé.");
  };

  const handleToggleEvent = async (id: string, isActive: boolean) => {
    await api.toggleEvent(id, isActive);
    setEvents(await api.listEvents());
  };

  const handlePreloadWows = async () => {
    const count = await api.preloadWowsEvents();
    setEvents(await api.listEvents());
    return count;
  };

  const handleImportIcs = async (path: string) => {
    const imported = await api.importIcsFile(path);
    setEvents(await api.listEvents());
    return imported.length;
  };

  const handleExportIcs = async (path: string) => {
    return api.exportIcsFile(path);
  };

  const handleSaveSettings = async (next: AppSettings) => {
    const saved = await api.saveSettings(next);
    setSettings(saved);
  };

  const handleTestNotification = async () => {
    try {
      await api.testNotification();
      showToast("Test envoyé", "Notification Windows déclenchée.");
    } catch (err) {
      showToast("Erreur notification", String(err));
    }
  };

  const handleClearLogs = async () => {
    await api.clearReminderLogs();
    setLogs([]);
    showToast("Historique vidé", "Les journaux de rappels ont été supprimés.");
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Bell size={20} />
          </div>
          <div>
            <div className="brand-title">StreamAlert</div>
            <div className="brand-sub">v{appVersion} • Tauri 2</div>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${page === "dashboard" ? "active" : ""}`}
            onClick={() => setPage("dashboard")}
          >
            <LayoutDashboard size={18} />
            Tableau de bord
          </button>
          <button
            className={`nav-item ${page === "events" ? "active" : ""}`}
            onClick={() => setPage("events")}
          >
            <Calendar size={18} />
            Événements
          </button>
          <button
            className={`nav-item ${page === "settings" ? "active" : ""}`}
            onClick={() => setPage("settings")}
          >
            <SettingsIcon size={18} />
            Paramètres
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="clock-box">
            <div className="clock-time">{formatClockInTz(now, settings.timezone)}</div>
            <div className="clock-tz">{settings.timezone}</div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {page === "dashboard" && (
          <Dashboard
            events={events}
            logs={logs}
            settings={settings}
            nowMs={now.getTime()}
            onNavigateEvents={() => setPage("events")}
          />
        )}

        {page === "events" && (
          <Events
            events={events}
            settings={settings}
            timezones={timezones}
            nowMs={now.getTime()}
            onCreate={handleCreateEvent}
            onUpdate={handleUpdateEvent}
            onDelete={handleDeleteEvent}
            onToggle={handleToggleEvent}
            onPreloadWows={handlePreloadWows}
            onImportIcs={handleImportIcs}
            onExportIcs={handleExportIcs}
            onNotifyStatus={(msg) => showToast("StreamAlert", msg)}
          />
        )}

        {page === "settings" && (
          <Settings
            settings={settings}
            timezones={timezones}
            appVersion={appVersion}
            onSave={handleSaveSettings}
            onTestNotification={handleTestNotification}
            onClearLogs={handleClearLogs}
          />
        )}
      </main>

      {toast && (
        <div className="toast">
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{toast.title}</div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{toast.body}</div>
        </div>
      )}
    </div>
  );
}

export default App;
