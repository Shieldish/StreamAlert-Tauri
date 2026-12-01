export function formatDateTimeInTz(isoString: string, timeZone: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat("fr-FR", {
      timeZone,
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatClockInTz(now: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(now);
  } catch {
    return now.toLocaleTimeString("fr-FR");
  }
}

export function toLocalDateTimeInputValue(isoString: string, timeZone: string): string {
  try {
    const date = new Date(isoString);
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
    const hour = get("hour") === "24" ? "00" : get("hour");
    return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
  } catch {
    return "";
  }
}

export function formatCountdown(targetIso: string, nowMs: number): {
  label: string;
  isPast: boolean;
  isLive: boolean;
  totalSeconds: number;
} {
  const targetMs = new Date(targetIso).getTime();
  const diffMs = targetMs - nowMs;

  if (diffMs <= 0 && diffMs > -3600_000) {
    return { label: "EN COURS", isPast: false, isLive: true, totalSeconds: 0 };
  }
  if (diffMs <= -3600_000) {
    return { label: "Terminé", isPast: true, isLive: false, totalSeconds: 0 };
  }

  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  if (days > 0) {
    return {
      label: `${days}j ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`,
      isPast: false,
      isLive: false,
      totalSeconds: totalSec,
    };
  }
  return {
    label: `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`,
    isPast: false,
    isLive: false,
    totalSeconds: totalSec,
  };
}
