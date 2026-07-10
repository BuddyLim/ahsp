import { formatDay } from "./time";

/**
 * Display helpers for a discovery run. Kept out of the query hook (which speaks
 * domain data) and out of components (which shouldn't re-derive formatting).
 */

/**
 * A human-facing scan label, e.g. `SCAN #0065·0709`.
 *
 * The backend identifies scans by a plain integer; the mock's hex id
 * (`#A7F2·0719`) is a design flourish, not real data. Rather than fabricate one,
 * we derive a deterministic 4-hex code from the integer id and append the
 * run's start date (`MMDD`) — so the label is stable, references a real id, and
 * still reads like the handoff.
 */
export function scanLabel(id: number, startedAt: Date): string {
  const hex = id.toString(16).toUpperCase().padStart(4, "0").slice(-4);
  const month = String(startedAt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(startedAt.getUTCDate()).padStart(2, "0");
  return `SCAN #${hex}·${month}${day}`;
}

/** A coarse elapsed duration between two instants ("6m 41s", "1m 12s", "23s"),
 *  for terminal states' "finished in …" / "aborted after …" copy. */
export function formatDuration(startedAt: Date, finishedAt: Date): string {
  const totalSeconds = Math.max(0, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

/** The first of next month — when the monthly search budget refills. The budget
 *  is server-owned; this is a client-side reset-date readout only. */
export function nextBudgetReset(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

/** Whole days from `now` until `target`, rounded up (a reset "in 23 days"). */
export function daysUntil(target: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86_400_000));
}

/** The reset line's date ("1 Aug 2026"), reusing the calendar-day formatter. */
export function formatResetDay(now: Date = new Date()): string {
  return formatDay(nextBudgetReset(now));
}
