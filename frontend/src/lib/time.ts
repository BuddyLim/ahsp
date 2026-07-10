/**
 * Time helpers shared across screens.
 *
 * The backend emits datetimes as tz-less `YYYY-MM-DD HH:MM:SS` in UTC (see the
 * slim spec). Native `Date` parsing of a space-separated string is
 * implementation-defined and breaks in Safari, so we normalise to ISO 8601
 * with an explicit `Z` before parsing.
 */
export function parseBackendDate(value: string): Date {
  return new Date(`${value.replace(" ", "T")}Z`);
}

/**
 * A compact, single-unit relative age ("2h", "1d", "1w") for timestamp
 * columns. Coarsens as it climbs — minutes, then hours, then days, then weeks —
 * matching the Explorer's "UPDATED" column. `now` is injectable for testing.
 */
export function relativeTime(date: Date, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;

  return `${Math.round(days / 7)}w`;
}

/** The current month as a 3-letter abbreviation ("Jul"), for the budget meter. */
export function currentMonthAbbrev(now: Date = new Date()): string {
  return now.toLocaleString("en-US", { month: "short" });
}

/**
 * An absolute calendar day ("8 Jul 2026") for the Detail view's provenance and
 * key-facts dates. Formatted in UTC because the backend timestamps are UTC (see
 * `parseBackendDate`); formatting in local time could shift the displayed day.
 */
export function formatDay(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The wall-clock time of day ("14:32") a scan started/finished. UTC, to match
 *  the rest of the app's timestamp handling (see `formatDay`). */
export function formatTimeOfDay(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

/**
 * A running-clock elapsed reading — `MM:SS`, or `H:MM:SS` past the hour. Used by
 * the Scan Monitor's live elapsed tick. Mirrors the handoff's `fmt(sec)`.
 * Negative inputs (clock skew) are floored to zero so the readout never goes
 * backwards.
 */
export function formatElapsed(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${pad(minutes)}:${pad(secs)}`;
}
