import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  AppSettings,
  CreateEventInput,
  Event,
  ReminderLog,
  ReminderNotificationPayload,
  UpdateEventInput,
} from "../types";

export const api = {
  listEvents: () => invoke<Event[]>("list_events"),
  createEvent: (input: CreateEventInput) => invoke<Event>("create_event", { input }),
  updateEvent: (input: UpdateEventInput) => invoke<Event>("update_event", { input }),
  deleteEvent: (id: string) => invoke<boolean>("delete_event", { id }),
  toggleEvent: (id: string, isActive: boolean) =>
    invoke<Event>("toggle_event", { id, isActive }),
  preloadWowsEvents: () => invoke<number>("preload_wows_events"),
  listReminderLogs: (limit = 50) => invoke<ReminderLog[]>("list_reminder_logs", { limit }),
  clearReminderLogs: () => invoke<void>("clear_reminder_logs"),
  getSettings: () => invoke<AppSettings>("get_settings"),
  saveSettings: (settings: AppSettings) => invoke<AppSettings>("save_settings", { settings }),
  listTimezones: () => invoke<string[]>("list_timezones"),
  testNotification: () => invoke<void>("test_notification"),
  openUrl: (url: string) => invoke<void>("open_external_url", { url }),
  importIcsFile: (path: string) => invoke<Event[]>("import_ics_file", { path }),
  exportIcsFile: (path: string) => invoke<number>("export_ics_file", { path }),

  onReminderTriggered: (
    handler: (payload: ReminderNotificationPayload) => void
  ): Promise<UnlistenFn> =>
    listen<ReminderNotificationPayload>("reminder-triggered", (e) => handler(e.payload)),

  onSettingsUpdated: (handler: (settings: AppSettings) => void): Promise<UnlistenFn> =>
    listen<AppSettings>("settings-updated", (e) => handler(e.payload)),
};
