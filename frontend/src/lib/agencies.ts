/**
 * Agency identity resolution, mirrored from `config/agencies.yaml`.
 *
 * The backend canonicalizes every project's `agency` to a seed entry's full
 * `name` (see `src/ahsp/config.py::canonicalize_agency`); fresh scans store the
 * clean full name, with short forms kept only as aliases. The frontend keys on
 * the same canonical model so badges, the mono short code, and the agency filter
 * all resolve against real data.
 *
 * The canonical NAME + ALIAS table is now served by `GET /agencies` (API_GAPS
 * #1 RESOLVED) and consumed via `useAgencies()` / `AgencyProvider`. The `SEED`
 * below is retained only as the offline / first-paint / test fallback — it MUST
 * stay in sync with `config/agencies.yaml` (order, names, aliases). The 2-letter
 * badge `code` remains a frontend-owned display monogram (the backend has no
 * such glyph), keyed here by canonical name.
 *
 * Resolution binds to the live list at runtime: build a resolver from the fetched
 * agencies with `createAgencyResolver`, falling back to `SEED_AGENCIES`.
 */

/** The frontend-owned visual identity for a seed agency. */
type AgencyVisual = {
  /** Canonical full name — the value the backend stores and filters on. */
  name: string;
  /** Short code shown as mono text beside the badge (PMO, HTX, …). */
  alias: string;
  /** 2-letter badge monogram — frontend display concern, not from the backend. */
  code: string;
};

// In seed order (matches config/agencies.yaml). `alias` is the preferred short
// form to display, and `code` the badge monogram — both frontend visual choices
// (e.g. "CPF" is shown even though the yaml lists "CPF Board" first). The full
// alias list used for matching comes from SEED_AGENCIES / the live endpoint.
const VISUALS: readonly AgencyVisual[] = [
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

/** The name + alias table a resolver matches against — the `GET /agencies` shape. */
export type AgencyRecord = {
  name: string;
  aliases: readonly string[];
};

// The offline / first-paint / test fallback for GET /agencies. Mirrors
// config/agencies.yaml verbatim, including secondary aliases (DSTA↔MINDEF,
// CPF Board, Smart Nation) so offline resolution matches those variants too.
export const SEED_AGENCIES: readonly AgencyRecord[] = [
  { name: "Prime Minister's Office", aliases: ["PMO"] },
  { name: "Smart Nation Group", aliases: ["SNG", "Smart Nation"] },
  { name: "Infocomm Media Development Authority", aliases: ["IMDA"] },
  { name: "Government Technology Agency", aliases: ["GovTech"] },
  { name: "Ministry of Health", aliases: ["MOH"] },
  { name: "Ministry of Education", aliases: ["MOE"] },
  { name: "Ministry of Manpower", aliases: ["MOM"] },
  { name: "Monetary Authority of Singapore", aliases: ["MAS"] },
  { name: "Defence Science and Technology Agency", aliases: ["DSTA", "MINDEF"] },
  { name: "Home Team Science and Technology Agency", aliases: ["HTX"] },
  { name: "Land Transport Authority", aliases: ["LTA"] },
  { name: "National Environment Agency", aliases: ["NEA"] },
  { name: "Inland Revenue Authority of Singapore", aliases: ["IRAS"] },
  { name: "Central Provident Fund Board", aliases: ["CPF Board", "CPF"] },
  { name: "Agency for Science, Technology and Research", aliases: ["A*STAR", "ASTAR"] },
];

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

// The frontend-owned display identity keyed by normalized canonical name. Names
// that resolve to a seed agency pick up its badge monogram and preferred short
// code; agencies outside the seed degrade to a first-two-letters monogram.
const VISUAL_BY_NORMALIZED_NAME = new Map(
  VISUALS.map((visual) => [normalize(visual.name), visual]),
);

/** Resolver over a live (or seed-fallback) agency list. */
export type AgencyResolver = {
  /** 2-letter badge monogram for an agency string. */
  codeForAgency(agency: string): string;
  /** Short code (PMO, HTX, …) shown as mono text beside the badge. */
  aliasForAgency(agency: string): string;
  /** Canonical full name, or the input trimmed when unknown. */
  fullNameForAgency(agency: string): string;
  /** The agencies in list order, as `{ name, alias }` for filters and lists. */
  agencies: readonly { name: string; alias: string }[];
};

/**
 * Build a resolver bound to a specific agency list (the live `GET /agencies`
 * response, or `SEED_AGENCIES` offline). Name/alias matching comes from the
 * given records; the badge monogram and preferred short code come from the
 * frontend-owned `VISUALS`, degrading gracefully for agencies outside the seed.
 *
 * Match order mirrors the backend's `canonicalize_agency`:
 *   1. exact canonical full-name match (normalized)
 *   2. alias match (normalized) — catches bare short forms and MINDEF
 *   3. a single, unambiguous parenthetical alias — graceful degradation for
 *      stale rows like "Home Team Science & Technology Agency (HTX)" whose name
 *      half fails to match but whose "(HTX)" does
 */
export function createAgencyResolver(records: readonly AgencyRecord[]): AgencyResolver {
  const byNormalizedName = new Map<string, AgencyRecord>();
  const byNormalizedAlias = new Map<string, AgencyRecord>();
  for (const record of records) {
    byNormalizedName.set(normalize(record.name), record);
    for (const alias of record.aliases) {
      byNormalizedAlias.set(normalize(alias), record);
    }
  }

  function resolve(agency: string): AgencyRecord | undefined {
    const normalized = normalize(agency);
    const byName = byNormalizedName.get(normalized);
    if (byName) return byName;
    const byAlias = byNormalizedAlias.get(normalized);
    if (byAlias) return byAlias;

    const parentheticals = [...agency.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].trim());
    if (parentheticals.length === 1) {
      return byNormalizedAlias.get(normalize(parentheticals[0]));
    }
    return undefined;
  }

  function displayAlias(record: AgencyRecord): string {
    // Prefer the frontend's short form; else the first known alias, else fall
    // back to the monogram so nothing renders blank.
    return (
      VISUAL_BY_NORMALIZED_NAME.get(normalize(record.name))?.alias ??
      record.aliases[0] ??
      record.name.trim().slice(0, 2).toUpperCase()
    );
  }

  function codeForAgency(agency: string): string {
    const record = resolve(agency);
    const source = record?.name ?? agency;
    return (
      VISUAL_BY_NORMALIZED_NAME.get(normalize(source))?.code ??
      source.trim().slice(0, 2).toUpperCase()
    );
  }

  function aliasForAgency(agency: string): string {
    const record = resolve(agency);
    return record ? displayAlias(record) : codeForAgency(agency);
  }

  function fullNameForAgency(agency: string): string {
    return resolve(agency)?.name ?? agency.trim();
  }

  const agencies = records.map((record) => ({
    name: record.name,
    alias: displayAlias(record),
  }));

  return { codeForAgency, aliasForAgency, fullNameForAgency, agencies };
}
