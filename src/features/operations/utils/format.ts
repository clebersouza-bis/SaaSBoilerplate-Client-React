import type {
  RoomHousekeepingStatus,
  TicketPriority,
  TicketStatus,
} from '../api/types';

/** Radix Select does not accept "" as an item value; this stands for "none / all". */
export const NONE = '__none__';

export const fromSelect = (value: string): string | null => (value === NONE ? null : value);
export const toSelect = (value: string | null | undefined): string => value || NONE;

/** "in 15 min" / "15 min ago" in the active UI language. */
export function formatRelative(iso: string, locale: string, now: Date = new Date()): string {
  const diffMs = new Date(iso).getTime() - now.getTime();
  const minutes = Math.round(diffMs / 60000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 48) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
}

export function formatDateTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
}

/** Value for <input type="datetime-local"> from an ISO string (local time). */
export function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO (UTC) string from a datetime-local value, or null when empty. */
export function fromDateTimeLocal(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export const TICKET_STATUS_STYLES: Record<TicketStatus, string> = {
  Open: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
  InProgress: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  OnHold: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200',
  Done: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  Cancelled: 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
};

export const TICKET_PRIORITY_STYLES: Record<TicketPriority, string> = {
  Low: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  Normal: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  High: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200',
  Urgent: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
};

/** Room tile colors on the board, by housekeeping status. */
export const HOUSEKEEPING_STYLES: Record<RoomHousekeepingStatus, { tile: string; dot: string; badge: string }> = {
  Dirty: {
    tile: 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40',
    dot: 'bg-red-500',
    badge: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  },
  InProgress: {
    tile: 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40',
    dot: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  },
  Clean: {
    tile: 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  },
  Inspected: {
    tile: 'border-sky-300 bg-sky-50 dark:border-sky-800 dark:bg-sky-950/40',
    dot: 'bg-sky-500',
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  },
};

export const PRIORITY_RANK: Record<TicketPriority, number> = { Low: 0, Normal: 1, High: 2, Urgent: 3 };

/** Natural room order: floor, then number length, then number ("101" < "1001"). */
export function compareRoomNumbers(a: string, b: string): number {
  return a.length - b.length || a.localeCompare(b);
}
