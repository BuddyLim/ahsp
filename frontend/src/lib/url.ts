/**
 * URL decomposition for source rows. The backend gives only a raw source `url`;
 * the Detail view shows the human hostname and, when a source has no title, the
 * host+path as a fallback label. Both parse with `URL` and fall back to naive
 * string slicing when the value isn't a parseable absolute URL (a captured
 * source could in principle be malformed).
 */

/** Hostname without a leading `www.`, e.g. `moh.gov.sg`. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0];
  }
}

/** Host + path with the `www.` prefix and any trailing slash stripped, e.g.
 *  `register.ai-in-health-asia.org/2025/sessions/keynote`. Used as the visible
 *  label when a source has no title. */
export function pathOf(url: string): string {
  try {
    const parsed = new URL(url);
    return (parsed.hostname.replace(/^www\./, "") + parsed.pathname).replace(/\/$/, "");
  } catch {
    return url.replace(/^https?:\/\//, "");
  }
}
