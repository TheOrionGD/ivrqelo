import { ScheduledInterview } from "../types";

export type NotificationPermissionStatus =
  | "granted"
  | "denied"
  | "default"
  | "unsupported";

export type CountdownUrgency =
  | "critical"
  | "soon"
  | "today"
  | "upcoming"
  | "live"
  | "past";

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  compact: string;
  label: string;
  urgency: CountdownUrgency;
  diffMs: number;
}

export function getNotificationPermissionState(): NotificationPermissionStatus {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermissionStatus> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") {
    return "granted";
  }
  if (Notification.permission === "denied") {
    return "denied";
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return getNotificationPermissionState();
  }
}

export function triggerInterviewBrowserNotification(options: {
  title: string;
  body: string;
  tag: string;
  onClick?: () => void;
}): boolean {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    Notification.permission !== "granted"
  ) {
    return false;
  }

  try {
    const notification = new Notification(options.title, {
      body: options.body,
      tag: options.tag,
    });
    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      options.onClick?.();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function getInterviewCountdown(
  interview: Pick<ScheduledInterview, "scheduledAtIso" | "durationMinutes" | "completed">,
  nowMs: number = Date.now()
): CountdownBreakdown {
  const startMs = new Date(interview.scheduledAtIso).getTime();
  const durationMs = Math.max(10, interview.durationMinutes || 45) * 60_000;
  const diffMs = startMs - nowMs;

  if (interview.completed || Number.isNaN(startMs) || diffMs <= -durationMs) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      compact: "Ended",
      label: interview.completed ? "Completed" : "Ended",
      urgency: "past",
      diffMs,
    };
  }

  if (diffMs <= 0) {
    const remainingMs = Math.max(0, startMs + durationMs - nowMs);
    const remMins = Math.floor(remainingMs / 60_000);
    const remSecs = Math.floor((remainingMs % 60_000) / 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      days: 0,
      hours: 0,
      minutes: remMins,
      seconds: remSecs,
      compact: `LIVE · ${pad(remMins)}:${pad(remSecs)} left`,
      label: "In Progress Now",
      urgency: "live",
      diffMs,
    };
  }

  const totalSec = Math.ceil(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  let compact: string;
  if (days > 0) {
    compact = `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  } else if (hours > 0) {
    compact = `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  } else {
    compact = `${pad(minutes)}m ${pad(seconds)}s`;
  }

  let urgency: CountdownUrgency = "upcoming";
  if (diffMs <= 5 * 60_000) {
    urgency = "critical";
  } else if (diffMs <= 30 * 60_000) {
    urgency = "soon";
  } else if (diffMs <= 24 * 60 * 60_000) {
    urgency = "today";
  }

  return {
    days,
    hours,
    minutes,
    seconds,
    compact,
    label:
      urgency === "critical"
        ? "Starting in moments"
        : urgency === "soon"
        ? "Starting soon"
        : urgency === "today"
        ? "Within 24 hours"
        : "Scheduled",
    urgency,
    diffMs,
  };
}

export function toLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function toLocalDateTimeInputValue(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

export function formatScheduledDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Invalid date";
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function isInterviewUpcomingOrLive(
  interview: ScheduledInterview,
  nowMs: number = Date.now()
): boolean {
  if (interview.completed) return false;
  const startMs = new Date(interview.scheduledAtIso).getTime();
  if (Number.isNaN(startMs)) return false;
  const durationMs = Math.max(10, interview.durationMinutes || 45) * 60_000;
  return startMs + durationMs > nowMs;
}
