/**
 * The canonical agency model, mirrored from `config/agencies.yaml`.
 *
 * The backend canonicalizes every project's `agency` to a seed entry's full
 * `name` (see `src/ahsp/config.py::canonicalize_agency`); fresh scans store the
 * clean full name, with the short code kept only as an alias. The frontend keys
 * on that same canonical model so badges, the mono short code, and the agency
 * filter all resolve against real data.
 *
 * This table is embedded client-side because the API exposes no `GET /agencies`
 * endpoint (API_GAPS #1). It MUST be kept in sync with `config/agencies.yaml`:
 * order, names, and aliases are copied from there; the 2-letter `code` is a
 * display-only monogram (reusing the design handoff's where it overlaps).
 */
type AgencySeed = {
  /** Canonical full name — the value the backend stores and filters on. */
  name: string;
  /** Short code shown as mono text beside the badge (PMO, HTX, …). */
  alias: string;
  /** 2-letter badge monogram. */
  code: string;
};

// In seed order (matches config/agencies.yaml). DSTA also answers to MINDEF as
// a secondary alias; that variant is handled by the normalized alias lookup
// below rather than given its own row.
const SEED: readonly AgencySeed[] = [
  { name: "Prime Minister's Office", alias: "PMO", code: "PM" },
  { name: "Smart Nation Group", alias: "SNG", code: "SN" },
  { name: "Infocomm Media Development Authority", alias: "IMDA", code: "IM" },
  { name: "Government Technology Agency", alias: "GovTech", code: "GT" },
  { name: "Ministry of Health", alias: "MOH", code: "MO" },
  { name: "Ministry of Education", alias: "MOE", code: "ME" },
  { name: "Ministry of Manpower", alias: "MOM", code: "MM" },
  { name: "Monetary Authority of Singapore", alias: "MAS", code: "MA" },
  { name: "Defence Science and Technology Agency", alias: "DSTA", code: "DS" },
  { name: "Home Team Science and Technology Agency", alias: "HTX", code: "HX" },
  { name: "Land Transport Authority", alias: "LTA", code: "LT" },
  { name: "National Environment Agency", alias: "NEA", code: "NE" },
  { name: "Inland Revenue Authority of Singapore", alias: "IRAS", code: "IR" },
  { name: "Central Provident Fund Board", alias: "CPF", code: "CP" },
  { name: "Agency for Science, Technology and Research", alias: "A*STAR", code: "AS" },
];

// Secondary aliases beyond the primary short code, in normalized form. DSTA's
// procurement notices sometimes attribute work to MINDEF (see agencies.yaml).
const EXTRA_ALIASES: Readonly<Record<string, string>> = {
  mindef: "Defence Science and Technology Agency",
};

/**
 * Normalize an agency string the way the backend's `_norm` does, so canonical
 * names and mild variants collapse to the same key: lowercase, treat `&` as
 * `and`, drop any parenthetical, strip the standalone word "singapore", reduce
 * remaining punctuation to spaces, and collapse whitespace.
 */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/\([^)]*\)/g, " ") // drop "(HTX)", "(Singapore)", …
    .replace(/[^a-z0-9 ]/g, " ") // non-alnum → space
    .replace(/\bsingapore\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const BY_NORMALIZED_NAME = new Map(SEED.map((entry) => [normalize(entry.name), entry]));
const BY_NORMALIZED_ALIAS = new Map<string, AgencySeed>([
  ...SEED.map((entry) => [normalize(entry.alias), entry] as const),
  ...Object.entries(EXTRA_ALIASES).map(
    ([alias, name]) => [normalize(alias), BY_NORMALIZED_NAME.get(normalize(name))!] as const,
  ),
]);

/**
 * Resolve a free-text agency string to its canonical seed entry, or `undefined`
 * when it matches none. Lookup order mirrors the backend's `canonicalize_agency`:
 *
 *   1. exact canonical full-name match (normalized)
 *   2. alias match (normalized) — catches bare short forms and MINDEF
 *   3. a single, unambiguous parenthetical alias in the string — graceful
 *      degradation for stale live rows like "Home Team Science & Technology
 *      Agency (HTX)" whose name half fails to match but whose "(HTX)" does
 *
 * Because `normalize` already strips parentheticals, most canonical-name
 * variants resolve at step 1; step 3 only fires when the name half is unknown.
 */
function resolveAgency(agency: string): AgencySeed | undefined {
  const normalized = normalize(agency);
  const byName = BY_NORMALIZED_NAME.get(normalized);
  if (byName) return byName;

  const byAlias = BY_NORMALIZED_ALIAS.get(normalized);
  if (byAlias) return byAlias;

  const parentheticals = [...agency.matchAll(/\(([^)]*)\)/g)].map((match) => match[1].trim());
  if (parentheticals.length === 1) {
    return BY_NORMALIZED_ALIAS.get(normalize(parentheticals[0]));
  }
  return undefined;
}

/**
 * 2-letter badge monogram for an agency. Falls back to the first two letters
 * (uppercased) for agencies outside the seed — an approximation, since the live
 * `agency` field is free text (API_GAPS #1).
 */
export function codeForAgency(agency: string): string {
  return resolveAgency(agency)?.code ?? agency.trim().slice(0, 2).toUpperCase();
}

/**
 * Short code (PMO, HTX, …) shown as the mono text beside the badge. Falls back
 * to the resolved 2-letter monogram when the agency is unknown.
 */
export function aliasForAgency(agency: string): string {
  return resolveAgency(agency)?.alias ?? codeForAgency(agency);
}

/**
 * Canonical full name for an agency: identity when already canonical, expansion
 * of a bare alias, else the input trimmed (unknown agencies are left as written,
 * matching the backend).
 */
export function fullNameForAgency(agency: string): string {
  return resolveAgency(agency)?.name ?? agency.trim();
}

/**
 * The 15 canonical agencies in seed order, for the Explorer's filter dropdown.
 * The dropdown filters by the canonical `name` (so it matches live data) while
 * it may display the `alias`.
 */
export const AGENCIES: readonly { name: string; alias: string }[] = SEED.map(
  ({ name, alias }) => ({ name, alias }),
);
