/**
 * Agency → 2-letter monogram code.
 *
 * Embedded client-side because the backend exposes no `GET /agencies` endpoint
 * (logged in API_GAPS.md). The map is the handoff's — it may diverge from the
 * server's canonical agency list; that divergence is a known gap, not a bug.
 * Any agency not in the map falls back to its first two letters, uppercased.
 */
const AGENCY_CODES: Readonly<Record<string, string>> = {
  GovTech: "GT",
  IMDA: "IM",
  MOH: "MO",
  MAS: "MA",
  DSTA: "DS",
  LTA: "LT",
  HTX: "HX",
  MHA: "MH",
  MINDEF: "MD",
  SPF: "SP",
  URA: "UR",
  NEA: "NE",
  CPF: "CP",
  IRAS: "IR",
  SNDGO: "SN",
};

export function codeForAgency(name: string): string {
  return AGENCY_CODES[name] ?? name.slice(0, 2).toUpperCase();
}

/**
 * Agency short name → full official name, for the Detail view's provenance line
 * and KEY FACTS. Embedded client-side for the same reason as the code map: the
 * backend exposes no `GET /agencies` (API_GAPS #1), so the long form isn't on
 * the wire. Unknown agencies fall back to their short name unchanged.
 */
const AGENCY_FULL_NAMES: Readonly<Record<string, string>> = {
  GovTech: "Government Technology Agency",
  IMDA: "Infocomm Media Development Authority",
  MOH: "Ministry of Health",
  MAS: "Monetary Authority of Singapore",
  DSTA: "Defence Science and Technology Agency",
  LTA: "Land Transport Authority",
  HTX: "Home Team Science and Technology Agency",
  MHA: "Ministry of Home Affairs",
  MINDEF: "Ministry of Defence",
  SPF: "Singapore Police Force",
  URA: "Urban Redevelopment Authority",
  NEA: "National Environment Agency",
  CPF: "Central Provident Fund Board",
  IRAS: "Inland Revenue Authority of Singapore",
  SNDGO: "Smart Nation and Digital Government Office",
};

export function fullNameForAgency(name: string): string {
  return AGENCY_FULL_NAMES[name] ?? name;
}

/**
 * The canonical agency list, in the handoff's display order. Drives the
 * Explorer's agency filter dropdown. Derived from the code map so there is a
 * single source of truth for "which agencies exist".
 */
export const AGENCIES: readonly string[] = Object.keys(AGENCY_CODES);
