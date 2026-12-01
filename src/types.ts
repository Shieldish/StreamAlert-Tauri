export interface Event {
  id: string;
  title: string;
  description: string;
  category: string;
  url: string | null;
  startTime: string;
  timezone: string;
  isActive: boolean;
  isPreloaded: boolean;
  reminderOffsets: number[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventInput {
  title: string;
  description?: string;
  category?: string;
  url?: string | null;
  startTime: string;
  timezone?: string;
  isActive?: boolean;
  reminderOffsets?: number[];
}

export interface UpdateEventInput {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  url?: string | null;
  startTime?: string;
  timezone?: string;
  isActive?: boolean;
  reminderOffsets?: number[];
}

export interface ReminderLog {
  id: string;
  eventId: string;
  eventTitle: string;
  offsetMinutes: number;
  scheduledFor: string;
  sentAt: string;
  status: string;
}

export interface ReminderNotificationPayload {
  eventId: string;
  title: string;
  body: string;
  offsetMinutes: number;
  url: string | null;
  sentAt: string;
}

export interface AppSettings {
  timezone: string;
  defaultReminderOffsets: number[];
  notificationsEnabled: boolean;
  notificationsPaused: boolean;
  soundEnabled: boolean;
  autostartEnabled: boolean;
  minimizeToTray: boolean;
  theme: "dark" | "light";
  missedReminderWindowMinutes: number;
}
