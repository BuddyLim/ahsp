/**
 * Source kind classification for the Detail sources panel.
 *
 * The slim spec exposes a source as only `{ id, url, title }` — there is no
 * server-provided `kind` (logged as API_GAPS #3). So we approximate it from the
 * hostname alone: this is a *client-side heuristic*, not ground truth, and can
 * misclassify (e.g. a conference registration host reads as `primary`, not the
 * handoff's finer `talk`). It only drives the badge colour, so a wrong guess is
 * cosmetic, never load-bearing.
 *
 * Heuristic, in order:
 *  - `*.gov.sg`               → official (Singapore government first-party)
 *  - a known press hostname   → press
 *  - anything else            → primary (a first-party org site, best guess)
 *
 * `other` exists in the union for callers that want a neutral bucket; the
 * hostname heuristic itself never returns it.
 */
export type SourceKind = "official" | "primary" | "press" | "other";

// Well-known news/press outlets that cover SG public-sector tech. Extend as
// needed; membership here only changes a badge colour.
const PRESS_HOSTS: readonly string[] = [
  "straitstimes.com",
  "channelnewsasia.com",
  "todayonline.com",
  "businesstimes.com.sg",
  "mothership.sg",
  "techinasia.com",
  "reuters.com",
  "bloomberg.com",
];

export function sourceKind(hostname: string): SourceKind {
  const host = hostname.replace(/^www\./, "").toLowerCase();
  if (host === "gov.sg" || host.endsWith(".gov.sg")) return "official";
  if (PRESS_HOSTS.some((press) => host === press || host.endsWith(`.${press}`))) {
    return "press";
  }
  return "primary";
}
