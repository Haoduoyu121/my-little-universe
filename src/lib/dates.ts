const DAY_MS = 86_400_000;

/** Parse a date-only string (YYYY-MM-DD) into a UTC calendar date. */
export function parseDateOnly(value?: string | null): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Today's local calendar date represented at UTC midnight. */
export function todayCalendarDate(now = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function toDateInputValue(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayInputValue(now = new Date()): string {
  return toDateInputValue(todayCalendarDate(now));
}

export function diffCalendarDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

export function daysTogether(startValue?: string, now = new Date()): number | null {
  const start = parseDateOnly(startValue);
  if (!start) return null;
  const diff = diffCalendarDays(start, todayCalendarDate(now));
  return diff >= 0 ? diff + 1 : null;
}

export function monthsTogether(startValue?: string, now = new Date()): number | null {
  const start = parseDateOnly(startValue);
  if (!start) return null;
  const today = todayCalendarDate(now);
  if (start > today) return null;
  let months =
    (today.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (today.getUTCMonth() - start.getUTCMonth());
  if (today.getUTCDate() < start.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

export function yearsTogether(startValue?: string, now = new Date()): number | null {
  const months = monthsTogether(startValue, now);
  return months === null ? null : Math.floor(months / 12);
}

/** Returns the next yearly occurrence and how many days remain. */
export function nextAnniversary(
  dateValue?: string,
  now = new Date(),
): { date: Date; days: number; years: number } | null {
  const start = parseDateOnly(dateValue);
  if (!start) return null;
  const today = todayCalendarDate(now);
  let year = today.getUTCFullYear();
  let next = anniversaryInYear(start, year);
  if (next < today) {
    year += 1;
    next = anniversaryInYear(start, year);
  }
  return {
    date: next,
    days: diffCalendarDays(today, next),
    years: year - start.getUTCFullYear(),
  };
}

export function anniversaryInYear(start: Date, year: number): Date {
  const month = start.getUTCMonth();
  const day = start.getUTCDate();
  // For Feb 29 anniversaries in non-leap years, celebrate on Feb 28.
  const candidate = new Date(Date.UTC(year, month, day));
  if (candidate.getUTCMonth() !== month) {
    return new Date(Date.UTC(year, month + 1, 0));
  }
  return candidate;
}

export function formatCalendarDate(date: Date): string {
  return `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}.${String(
    date.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function formatDateOnlyZh(value?: string): string {
  const date = parseDateOnly(value);
  if (!date) return "";
  return `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`;
}

export function formatMonthDayZh(value?: string): string {
  const date = parseDateOnly(value);
  if (!date) return "";
  return `${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`;
}

export function formatMonthYearZh(value?: string): string {
  const date = parseDateOnly(value);
  if (!date) return "";
  return `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月`;
}

export function daysUntilBirthday(dateValue: string | undefined, now = new Date()): number | null {
  const next = nextAnniversary(dateValue, now);
  return next ? next.days : null;
}

export function calendarGrid(year: number, month: number): Array<{ date: Date; inMonth: boolean }> {
  const first = new Date(Date.UTC(year, month, 1));
  const startWeekday = first.getUTCDay();
  const gridStart = new Date(first);
  gridStart.setUTCDate(first.getUTCDate() - startWeekday);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setUTCDate(gridStart.getUTCDate() + index);
    return { date, inMonth: date.getUTCMonth() === month };
  });
}

export function yearFromDate(value?: string): number | null {
  const date = parseDateOnly(value);
  return date ? date.getUTCFullYear() : null;
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "0:00";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
