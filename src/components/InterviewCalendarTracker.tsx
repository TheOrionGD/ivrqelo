import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Mic,
  Pencil,
  Plus,
  Radio,
  Trash2,
  Video,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  InterviewRoundType,
  JobTarget,
  ScheduledInterview,
} from "../types";
import {
  formatScheduledDateTime,
  getInterviewCountdown,
  isInterviewUpcomingOrLive,
  NotificationPermissionStatus,
  toLocalDateKey,
  toLocalDateTimeInputValue,
} from "../utils/interviewAlerts";
import { RevealText, ScrollRevealParagraph } from "./ui-kit";

interface InterviewCalendarTrackerProps {
  interviews: ScheduledInterview[];
  jobs: JobTarget[];
  notificationPermission: NotificationPermissionStatus;
  onRequestNotificationPermission: () => Promise<NotificationPermissionStatus>;
  onSendTestNotification: () => void;
  onSaveInterviews: (next: ScheduledInterview[]) => void;
  onLaunchCopilotForInterview: (interview: ScheduledInterview) => void;
  onLaunchMockForInterview: (interview: ScheduledInterview) => void;
}

const ROUND_TYPES: InterviewRoundType[] = [
  "Recruiter Screen",
  "Technical Coding",
  "System Design",
  "Behavioral / Hiring Manager",
  "Final Loop",
];

const PLATFORMS = ["Zoom", "Google Meet", "Microsoft Teams", "WebEx", "Phone"];
const REMINDER_OPTIONS = [5, 10, 15, 30, 60];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getUrgencyBadgeClass(urgency: ReturnType<typeof getInterviewCountdown>["urgency"]): string {
  switch (urgency) {
    case "live":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 animate-pulse";
    case "critical":
      return "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40";
    case "soon":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40";
    case "today":
      return "bg-[#EFE3D2] dark:bg-[#3A2B1F] text-[#754D30] dark:text-[#E5C6A0] border-[#D4C0A6] dark:border-[#6B4E35]";
    case "upcoming":
      return "bg-[#F2EAE0] dark:bg-[#241C16] text-[#4C4034] dark:text-[#D5C6B5] border-[#DDD0BE] dark:border-[#3E3125]";
    case "past":
      return "bg-[#F2EAE0] dark:bg-[#1E1712] text-[#7A6A5B] dark:text-[#A89786] border-[#E6DBCB] dark:border-[#2E241C]";
  }
}

function defaultNextHourInput(): string {
  const d = new Date(Date.now() + 60 * 60_000);
  d.setMinutes(0, 0, 0);
  return toLocalDateTimeInputValue(d);
}

export const InterviewCalendarTracker: React.FC<InterviewCalendarTrackerProps> = ({
  interviews,
  jobs,
  notificationPermission,
  onRequestNotificationPermission,
  onSendTestNotification,
  onSaveInterviews,
  onLaunchCopilotForInterview,
  onLaunchMockForInterview,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  // Add / Edit Form State
  const [formOpen, setFormOpen] = useState<boolean>(interviews.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [roundType, setRoundType] = useState<InterviewRoundType>("Technical Coding");
  const [dateTimeLocal, setDateTimeLocal] = useState<string>(() => defaultNextHourInput());
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [meetingPlatform, setMeetingPlatform] = useState<string>("Zoom");
  const [meetingLink, setMeetingLink] = useState("");
  const [notes, setNotes] = useState("");
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState<number>(15);
  const [formError, setFormError] = useState<string | null>(null);

  // 1-second live tick for real-time countdown timers
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const { upcomingInterviews, pastInterviews, nextSpotlight } = useMemo(() => {
    const upcoming: ScheduledInterview[] = [];
    const past: ScheduledInterview[] = [];

    for (const item of interviews) {
      if (isInterviewUpcomingOrLive(item, nowMs)) {
        upcoming.push(item);
      } else {
        past.push(item);
      }
    }

    upcoming.sort(
      (a, b) =>
        new Date(a.scheduledAtIso).getTime() - new Date(b.scheduledAtIso).getTime()
    );
    past.sort(
      (a, b) =>
        new Date(b.scheduledAtIso).getTime() - new Date(a.scheduledAtIso).getTime()
    );

    return {
      upcomingInterviews: upcoming,
      pastInterviews: past,
      nextSpotlight: upcoming[0] || null,
    };
  }, [interviews, nowMs]);

  const interviewsByDateKey = useMemo(() => {
    const map = new Map<string, ScheduledInterview[]>();
    for (const item of interviews) {
      const key = toLocalDateKey(item.scheduledAtIso);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [interviews]);

  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{
      dayNum: number | null;
      dateKey: string;
      items: ScheduledInterview[];
    }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ dayNum: null, dateKey: `empty-start-${i}`, items: [] });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const dateKey = toLocalDateKey(d);
      cells.push({
        dayNum: day,
        dateKey,
        items: interviewsByDateKey.get(dateKey) || [],
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dayNum: null, dateKey: `empty-end-${cells.length}`, items: [] });
    }
    return cells;
  }, [calendarMonth, interviewsByDateKey]);

  const todayKey = toLocalDateKey(new Date(nowMs));

  const visibleUpcoming = useMemo(() => {
    if (!selectedDateKey) return upcomingInterviews;
    return upcomingInterviews.filter(
      (iv) => toLocalDateKey(iv.scheduledAtIso) === selectedDateKey
    );
  }, [selectedDateKey, upcomingInterviews]);

  const visiblePast = useMemo(() => {
    if (!selectedDateKey) return pastInterviews;
    return pastInterviews.filter(
      (iv) => toLocalDateKey(iv.scheduledAtIso) === selectedDateKey
    );
  }, [selectedDateKey, pastInterviews]);

  const resetForm = () => {
    setEditingId(null);
    setCompany("");
    setRole("");
    setRoundType("Technical Coding");
    setDateTimeLocal(defaultNextHourInput());
    setDurationMinutes(45);
    setMeetingPlatform("Zoom");
    setMeetingLink("");
    setNotes("");
    setAlertEnabled(true);
    setReminderMinutesBefore(15);
    setFormError(null);
  };

  const applyQuickTimeOffset = (offsetMinutes: number, nextReminder?: number) => {
    const target = new Date(Date.now() + offsetMinutes * 60_000);
    target.setSeconds(0, 0);
    setDateTimeLocal(toLocalDateTimeInputValue(target));
    if (typeof nextReminder === "number") {
      setReminderMinutesBefore(nextReminder);
    }
  };

  const applyTomorrowMorning = () => {
    const target = new Date();
    target.setDate(target.getDate() + 1);
    target.setHours(10, 0, 0, 0);
    setDateTimeLocal(toLocalDateTimeInputValue(target));
  };

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim() || !dateTimeLocal) {
      setFormError("Company, Role, and Interview Date & Time are required.");
      return;
    }

    const parsedDate = new Date(dateTimeLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setFormError("Please enter a valid interview date and time.");
      return;
    }

    setFormError(null);

    if (alertEnabled && notificationPermission === "default") {
      await onRequestNotificationPermission();
    }

    const iso = parsedDate.toISOString();

    if (editingId) {
      const updated = interviews.map((item) =>
        item.id === editingId
          ? {
              ...item,
              company: company.trim(),
              role: role.trim(),
              roundType,
              scheduledAtIso: iso,
              durationMinutes,
              meetingPlatform,
              meetingLink: meetingLink.trim() || undefined,
              notes: notes.trim() || undefined,
              alertEnabled,
              reminderMinutesBefore,
              completed: false,
              snoozedUntilMs: undefined,
            }
          : item
      );
      onSaveInterviews(updated);
      resetForm();
      setFormOpen(false);
      return;
    }

    const created: ScheduledInterview = {
      id: `iv_${Date.now()}`,
      company: company.trim(),
      role: role.trim(),
      roundType,
      scheduledAtIso: iso,
      durationMinutes,
      meetingPlatform,
      meetingLink: meetingLink.trim() || undefined,
      notes: notes.trim() || undefined,
      alertEnabled,
      reminderMinutesBefore,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    onSaveInterviews([created, ...interviews]);
    setCalendarMonth(new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1));
    setSelectedDateKey(null);
    resetForm();
    setFormOpen(false);
  };

  const startEdit = (iv: ScheduledInterview) => {
    setEditingId(iv.id);
    setCompany(iv.company);
    setRole(iv.role);
    setRoundType(iv.roundType);
    setDateTimeLocal(toLocalDateTimeInputValue(iv.scheduledAtIso));
    setDurationMinutes(iv.durationMinutes);
    setMeetingPlatform(iv.meetingPlatform);
    setMeetingLink(iv.meetingLink || "");
    setNotes(iv.notes || "");
    setAlertEnabled(iv.alertEnabled);
    setReminderMinutesBefore(iv.reminderMinutesBefore);
    setFormError(null);
    setFormOpen(true);
  };

  const toggleInterviewAlert = async (iv: ScheduledInterview) => {
    const nextEnabled = !iv.alertEnabled;
    if (nextEnabled && notificationPermission === "default") {
      await onRequestNotificationPermission();
    }
    onSaveInterviews(
      interviews.map((item) =>
        item.id === iv.id ? { ...item, alertEnabled: nextEnabled } : item
      )
    );
  };

  const toggleCompleted = (id: string) => {
    onSaveInterviews(
      interviews.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const deleteInterview = (id: string) => {
    onSaveInterviews(interviews.filter((item) => item.id !== id));
    if (editingId === id) {
      resetForm();
    }
  };

  const spotlightCountdown = nextSpotlight
    ? getInterviewCountdown(nextSpotlight, nowMs)
    : null;

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header + Browser Notification Permission Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2] flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#8C5E3C] dark:text-[#D6B892]" />
            <RevealText trigger="mount">Interview Calendar Tracker</RevealText>
          </h2>
          <ScrollRevealParagraph
            trigger="mount"
            className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
            text="Track upcoming interview rounds with live per-second countdown timers and browser notification alerts."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notificationPermission === "granted" ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35">
              <BellRing className="w-3.5 h-3.5" />
              <span>Browser Alerts Active</span>
            </span>
          ) : notificationPermission === "denied" ? (
            <span
              title="Enable notifications in your browser site settings to receive OS-level alerts."
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/35"
            >
              <BellOff className="w-3.5 h-3.5" />
              <span>Browser Blocked · In-App Alerts On</span>
            </span>
          ) : notificationPermission === "default" ? (
            <button
              type="button"
              onClick={() => void onRequestNotificationPermission()}
              className="px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Browser Alerts</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#F2EAE0] dark:bg-[#241C16] text-[#5C4D3F] dark:text-[#D5C6B5] border border-[#DDD0BE] dark:border-[#3E3125]">
              <Bell className="w-3.5 h-3.5" />
              <span>In-App Alerts Active</span>
            </span>
          )}

          <button
            type="button"
            onClick={onSendTestNotification}
            className="px-3 py-1.5 text-xs font-semibold text-[#4C4034] dark:text-[#EFE7DA] bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3E3125] hover:border-[#8C5E3C] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#D6B892]" />
            <span>Test Alert</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (formOpen && !editingId) {
                setFormOpen(false);
              } else {
                resetForm();
                setFormOpen(true);
              }
            }}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] hover:bg-[#3F3127] dark:hover:bg-[#A16E49] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{formOpen && !editingId ? "Close Form" : "Schedule Interview"}</span>
          </button>
        </div>
      </div>

      {/* Next Interview Live Countdown Spotlight */}
      {nextSpotlight && spotlightCountdown && (
        <section className="rounded-2xl bg-[#1C1611] text-[#FAF7F2] border border-[#3E3125] p-5 sm:p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#3A2B1F] text-[#E5C6A0] text-[11px] font-semibold uppercase tracking-wider">
                  Next Interview
                </span>
                <span className="text-xs font-medium text-emerald-300">
                  {spotlightCountdown.label}
                </span>
                <span className="text-xs text-[#A89786]">
                  · {formatScheduledDateTime(nextSpotlight.scheduledAtIso)}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#FAF7F2] truncate">
                {nextSpotlight.company} — {nextSpotlight.role}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#D5C6B5]">
                <span>{nextSpotlight.roundType}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-[#D6B892]" />
                  {nextSpotlight.meetingPlatform}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  {nextSpotlight.alertEnabled ? (
                    <BellRing className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 text-[#8A7968]" />
                  )}
                  {nextSpotlight.alertEnabled
                    ? `Alert ${nextSpotlight.reminderMinutesBefore}m before & at start`
                    : "Alert muted"}
                </span>
              </div>
            </div>

            {/* Segmented Live Countdown Timer */}
            {spotlightCountdown.urgency === "live" ? (
              <div className="px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-center">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Session Live
                </div>
                <div className="text-xl font-mono font-bold text-[#FAF7F2] tabular-nums mt-0.5">
                  {spotlightCountdown.compact}
                </div>
              </div>
            ) : (
              <div
                aria-label="Next interview countdown"
                className="flex items-center gap-2"
              >
                {[
                  { label: "Days", val: spotlightCountdown.days },
                  { label: "Hrs", val: spotlightCountdown.hours },
                  { label: "Min", val: spotlightCountdown.minutes },
                  { label: "Sec", val: spotlightCountdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="w-14 sm:w-16 py-2 rounded-xl bg-[#271E17] border border-[#4A3B2D] text-center"
                  >
                    <div className="text-lg sm:text-xl font-mono font-bold text-[#FAF7F2] tabular-nums">
                      {String(unit.val).padStart(2, "0")}
                    </div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#A89786]">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-[#34281E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onLaunchCopilotForInterview(nextSpotlight)}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#A16E49] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Launch Live Copilot</span>
              </button>
              <button
                type="button"
                onClick={() => onLaunchMockForInterview(nextSpotlight)}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#EFE7DA] bg-[#292019] hover:bg-[#382C22] border border-[#4A3B2D] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 text-[#D6B892]" />
                <span>Warmup Mock Drill</span>
              </button>
              {nextSpotlight.meetingLink && (
                <a
                  href={nextSpotlight.meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-xs font-medium text-[#E5C6A0] hover:underline inline-flex items-center gap-1"
                >
                  <span>Join Call</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <span className="text-[11px] font-mono text-[#A89786]">
              {nextSpotlight.durationMinutes} min · Countdown updates live
            </span>
          </div>
        </section>
      )}

      {/* Schedule / Edit Form */}
      <AnimatePresence>
        {formOpen && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleSaveSubmit}
            className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                {editingId ? "Edit Scheduled Interview" : "Schedule Upcoming Interview"}
              </h3>
              {jobs.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#7A6A5B]">Quick-fill from JD:</span>
                  {jobs.slice(0, 3).map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => {
                        setCompany(job.company);
                        setRole(job.role);
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium bg-[#EFE7DA] dark:bg-[#292019] text-[#4C4034] dark:text-[#EFE7DA] hover:bg-[#EFE3D2] dark:hover:bg-[#382C22] rounded-md cursor-pointer"
                    >
                      {job.company} · {job.role}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/40 text-xs text-red-700 dark:text-red-200">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
                  Company *
                </span>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Stripe, Anthropic, Vercel"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
                  Role Title *
                </span>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Senior Staff Engineer"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
                  Interview Round
                </span>
                <select
                  value={roundType}
                  onChange={(e) => setRoundType(e.target.value as InterviewRoundType)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
                >
                  {ROUND_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1 text-xs sm:col-span-2 lg:col-span-1">
                <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
                  Date &amp; Time *
                </span>
                <input
                  type="datetime-local"
                  value={dateTimeLocal}
                  onChange={(e) => setDateTimeLocal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => applyQuickTimeOffset(2, 5)}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#EFE7DA] dark:bg-[#241C16] text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#754D30] cursor-pointer"
                  >
                    +2 min
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickTimeOffset(15, 15)}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#EFE7DA] dark:bg-[#241C16] text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#754D30] cursor-pointer"
                  >
                    +15 min
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickTimeOffset(60, 15)}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#EFE7DA] dark:bg-[#241C16] text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#754D30] cursor-pointer"
                  >
                    +1 hour
                  </button>
                  <button
                    type="button"
                    onClick={applyTomorrowMorning}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#EFE7DA] dark:bg-[#241C16] text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#754D30] cursor-pointer"
                  >
                    Tomorrow 10:00
                  </button>
                </div>
              </div>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
                  Platform &amp; Duration
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={meetingPlatform}
                    onChange={(e) => setMeetingPlatform(e.target.value)}
                    aria-label="Meeting Platform"
                    className="px-2.5 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    aria-label="Duration Minutes"
                    className="px-2.5 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none"
                  >
                    {[30, 45, 60, 90].map((m) => (
                      <option key={m} value={m}>
                        {m} min
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
                  Browser Notification Alert
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAlertEnabled((prev) => !prev)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      alertEnabled
                        ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/35"
                        : "bg-[#F2EAE0] dark:bg-[#241C16] text-[#5C4D3F] dark:text-[#A89786] border-[#DDD0BE] dark:border-[#3E3125]"
                    }`}
                  >
                    {alertEnabled ? (
                      <BellRing className="w-3.5 h-3.5" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5" />
                    )}
                    <span>{alertEnabled ? "On" : "Off"}</span>
                  </button>
                  <select
                    value={reminderMinutesBefore}
                    disabled={!alertEnabled}
                    onChange={(e) => setReminderMinutesBefore(Number(e.target.value))}
                    aria-label="Reminder Lead Time"
                    className="flex-1 px-2.5 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none disabled:opacity-50"
                  >
                    {REMINDER_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m} min before
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
                  Meeting Link or Notes (Optional)
                </span>
                <input
                  type="text"
                  value={meetingLink || notes}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.startsWith("http://") || val.startsWith("https://")) {
                      setMeetingLink(val);
                      setNotes("");
                    } else {
                      setMeetingLink("");
                      setNotes(val);
                    }
                  }}
                  placeholder="https://zoom.us/j/... or prep focus note"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] bg-[#F2EAE0] dark:bg-[#14100D] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
                />
              </label>

              <div className="flex items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setFormOpen(false);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg cursor-pointer"
                >
                  {editingId ? "Update Interview" : "Save Interview"}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Main Split: Interactive Monthly Calendar Grid + Upcoming Countdown Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Monthly Calendar Grid */}
        <section className="lg:col-span-5 bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
              {calendarMonth.toLocaleString(undefined, {
                month: "long",
                year: "numeric",
              })}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                aria-label="Previous month"
                className="p-1.5 rounded-md border border-[#DDD0BE] dark:border-[#3E3125] text-[#5C4D3F] dark:text-[#D5C6B5] hover:bg-[#EFE7DA] dark:hover:bg-[#292019] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDateKey(null);
                }}
                className="px-2 py-1 text-[11px] font-semibold rounded-md border border-[#DDD0BE] dark:border-[#3E3125] text-[#4C4034] dark:text-[#EFE7DA] hover:bg-[#EFE7DA] dark:hover:bg-[#292019] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                aria-label="Next month"
                className="p-1.5 rounded-md border border-[#DDD0BE] dark:border-[#3E3125] text-[#5C4D3F] dark:text-[#D5C6B5] hover:bg-[#EFE7DA] dark:hover:bg-[#292019] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[#8A7968]">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell) => {
              if (cell.dayNum === null) {
                return <div key={cell.dateKey} className="h-10 rounded-lg" />;
              }
              const isToday = cell.dateKey === todayKey;
              const isSelected = selectedDateKey === cell.dateKey;
              const hasActive = cell.items.some((iv) =>
                isInterviewUpcomingOrLive(iv, nowMs)
              );
              const hasAny = cell.items.length > 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() =>
                    setSelectedDateKey((prev) =>
                      prev === cell.dateKey ? null : cell.dateKey
                    )
                  }
                  className={`h-10 rounded-lg border text-xs font-medium flex flex-col items-center justify-center relative transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#8C5E3C] text-[#FAF7F2] border-[#8C5E3C]"
                      : isToday
                      ? "bg-[#EFE3D2] dark:bg-[#32261C] text-[#754D30] dark:text-[#E5C6A0] border-[#D4C0A6] dark:border-[#6B4E35] font-bold"
                      : "bg-[#F2EAE0]/70 dark:bg-[#14100D] text-[#4C4034] dark:text-[#D5C6B5] border-[#E6DBCB] dark:border-[#2E241C] hover:border-[#8C5E3C]"
                  }`}
                >
                  <span className="tabular-nums">{cell.dayNum}</span>
                  {hasAny && (
                    <span
                      className={`mt-0.5 w-1.5 h-1.5 rounded-full ${
                        isSelected
                          ? "bg-[#FAF7F2]"
                          : hasActive
                          ? "bg-emerald-500"
                          : "bg-[#8A7968]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#E6DBCB] dark:border-[#2E241C] flex items-center justify-between text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
            <span>
              {selectedDateKey
                ? `Filtering: ${selectedDateKey}`
                : `${upcomingInterviews.length} upcoming · ${pastInterviews.length} past`}
            </span>
            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="text-[#8C5E3C] dark:text-[#E5C6A0] font-semibold hover:underline cursor-pointer"
              >
                Show All Dates
              </button>
            )}
          </div>
        </section>

        {/* Upcoming Interviews List with Live Per-Card Countdown Timers */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />
                <span>
                  Upcoming Interviews ({visibleUpcoming.length})
                </span>
              </h3>
              <span className="text-[11px] font-mono text-[#8A7968]">
                1s live countdown
              </span>
            </div>

            {visibleUpcoming.length === 0 ? (
              <div className="py-8 text-center space-y-2.5 border border-dashed border-[#DDD0BE] dark:border-[#3E3125] rounded-xl">
                <CalendarDays className="w-7 h-7 mx-auto text-[#8A7968]" />
                <p className="text-xs text-[#5C4D3F] dark:text-[#A89786] max-w-sm mx-auto">
                  {selectedDateKey
                    ? "No upcoming interviews scheduled on this date."
                    : "No upcoming interviews scheduled yet. Add an interview to activate live countdown timers and browser alerts."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    if (selectedDateKey) {
                      setDateTimeLocal(`${selectedDateKey}T10:00`);
                    }
                    setFormOpen(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Interview</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleUpcoming.map((iv) => {
                  const cd = getInterviewCountdown(iv, nowMs);
                  return (
                    <div
                      key={iv.id}
                      className="p-4 rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#F2EAE0]/70 dark:bg-[#14100D] space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                              {iv.company}
                            </span>
                            <span className="text-xs font-medium text-[#5C4D3F] dark:text-[#D5C6B5]">
                              · {iv.role}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
                            <span>{formatScheduledDateTime(iv.scheduledAtIso)}</span>
                            <span>·</span>
                            <span>{iv.roundType}</span>
                            <span>·</span>
                            <span>
                              {iv.meetingPlatform} ({iv.durationMinutes}m)
                            </span>
                          </div>
                        </div>

                        <div
                          className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold tabular-nums shrink-0 ${getUrgencyBadgeClass(
                            cd.urgency
                          )}`}
                        >
                          {cd.compact}
                        </div>
                      </div>

                      {(iv.notes || iv.meetingLink) && (
                        <div className="text-xs text-[#5C4D3F] dark:text-[#B8A796] flex flex-wrap items-center gap-2">
                          {iv.notes && <span>{iv.notes}</span>}
                          {iv.meetingLink && (
                            <a
                              href={iv.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#8C5E3C] dark:text-[#E5C6A0] hover:underline inline-flex items-center gap-1"
                            >
                              <span>Meeting Link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6DBCB] dark:border-[#2E241C]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLaunchCopilotForInterview(iv)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] hover:bg-[#3F3127] dark:hover:bg-[#A16E49] rounded-md inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Radio className="w-3 h-3" />
                            <span>Copilot</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onLaunchMockForInterview(iv)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#4C4034] dark:text-[#EFE7DA] bg-[#FAF7F2] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] hover:border-[#8C5E3C] rounded-md inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Mic className="w-3 h-3 text-[#8C5E3C] dark:text-[#D6B892]" />
                            <span>Mock</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleInterviewAlert(iv)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded-md border inline-flex items-center gap-1 cursor-pointer ${
                              iv.alertEnabled
                                ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/35"
                                : "bg-[#FAF7F2] dark:bg-[#241C16] text-[#7A6A5B] dark:text-[#A89786] border-[#DDD0BE] dark:border-[#3E3125]"
                            }`}
                          >
                            {iv.alertEnabled ? (
                              <BellRing className="w-3 h-3" />
                            ) : (
                              <BellOff className="w-3 h-3" />
                            )}
                            <span>
                              {iv.alertEnabled
                                ? `${iv.reminderMinutesBefore}m Alert`
                                : "Muted"}
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleCompleted(iv.id)}
                            title="Mark interview completed"
                            className="p-1.5 text-[#7A6A5B] hover:text-emerald-600 dark:hover:text-emerald-400 rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(iv)}
                            title="Edit interview"
                            className="p-1.5 text-[#7A6A5B] hover:text-[#754D30] dark:hover:text-[#E5C6A0] rounded-md cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteInterview(iv.id)}
                            title="Delete interview"
                            className="p-1.5 text-[#7A6A5B] hover:text-red-600 dark:hover:text-red-400 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {visiblePast.length > 0 && (
            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A6A5B] dark:text-[#A89786]">
                Past &amp; Completed ({visiblePast.length})
              </h4>
              <div className="space-y-2">
                {visiblePast.map((iv) => (
                  <div
                    key={iv.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F2EAE0] dark:bg-[#14100D] border border-[#E6DBCB] dark:border-[#2E241C] text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#2E241C] dark:text-[#EFE7DA]">
                        {iv.company}
                      </span>{" "}
                      <span className="text-[#7A6A5B] dark:text-[#A89786]">
                        · {iv.role} ({formatScheduledDateTime(iv.scheduledAtIso)})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(iv)}
                        className="px-2 py-0.5 text-[11px] font-medium text-[#8C5E3C] dark:text-[#E5C6A0] hover:underline cursor-pointer"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInterview(iv.id)}
                        aria-label={`Delete ${iv.company}`}
                        className="p-1 text-[#8A7968] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
