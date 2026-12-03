import type { CleaningType, HousekeepingTaskStatus } from '../../api/types';

export const HK_TASK_STATUS_STYLES: Record<HousekeepingTaskStatus, string> = {
  Pending: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  InProgress: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  Cleaned: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  Inspected: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  Skipped: 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
};

export const CLEANING_TYPE_STYLES: Record<CleaningType, string> = {
  Departure: 'border-violet-300 text-violet-800 dark:border-violet-700 dark:text-violet-200',
  Stayover: 'border-teal-300 text-teal-800 dark:border-teal-700 dark:text-teal-200',
  Vacant: 'border-slate-300 text-slate-700 dark:border-slate-600 dark:text-slate-200',
};

/** "1h 25min" / "40min". */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
