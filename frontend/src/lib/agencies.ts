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
