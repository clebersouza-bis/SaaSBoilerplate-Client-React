/** Today's calendar date at the hotel ("YYYY-MM-DD"), whatever the browser's zone. */
export function hotelToday(timeZone: string | null | undefined, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const value = new Date(Date.UTC(y, m - 1, d + days));
  return value.toISOString().slice(0, 10);
}

export function nightsBetween(arrival: string, departure: string): number {
  const a = Date.UTC(...(arrival.split('-').map(Number) as [number, number, number]));
  const b = Date.UTC(...(departure.split('-').map(Number) as [number, number, number]));
  // Months in Date.UTC are 0-based, but the offset cancels out in the difference.
  return Math.max(0, Math.round((b - a) / 86_400_000));
}
