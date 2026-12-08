import type { LostItemStatus } from '../../api/extras.types';

export const LOST_STATUS_STYLES: Record<LostItemStatus, string> = {
  Stored: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  Claimed: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  Returned: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  Disposed: 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
};

export const VALUABLE_CATEGORIES = ['Electronics', 'Jewelry', 'Documents', 'Money'];

export function formatDate(date: string, locale: string): string {
  // Business dates ("2026-12-08") are calendar days, not instants: format without a time zone shift.
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(y, m - 1, d));
}
