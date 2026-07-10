import { confidenceBand } from "../../lib/confidence";
import { hostOf } from "../../lib/url";
import { sourceKind } from "../../lib/sourceKind";
import type { Source } from "../../api/hooks/useProject";

/**
 * The confidence readout card: qualitative band, the large numeric score over a
 * ladder-filled bar, a band description, and footer stats. `sources` count and
 * distinct-domain / official tallies are derived here from the source list — the
 * "official" tally leans on the hostname heuristic (an approximation; see
 * sourceKind / API_GAPS #3).
 */
export function ConfidencePanel({
  confidence,
  sources,
}: {
  confidence: number;
  sources: Source[];
}) {
  const band = confidenceBand(confidence);
  const hosts = sources.map((source) => hostOf(source.url));
  const distinctDomains = new Set(hosts).size;
  const officialCount = hosts.filter((host) => sourceKind(host) === "official").length;

  return (
    <div className="rounded-card-lg border border-border-divider bg-surface-raised px-[18px] pb-5 pt-[18px]">
      <div className="mb-[14px] flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-[.11em] text-text-label">
          CONFIDENCE
        </span>
        <span className="text-[11px] font-medium" style={{ color: band.labelColor }}>
          {band.label} confidence
        </span>
      </div>

      <div className="mb-3 flex items-baseline gap-1">
        <span
          className="font-plex-mono text-[38px] font-medium leading-none tracking-[-.01em]"
          style={{ color: band.numeralColor }}
        >
          {confidence.toFixed(2)}
        </span>
        <span className="font-plex-mono text-[14px] text-text-faint">/ 1.00</span>
      </div>

      <div className="mb-4 h-[7px] overflow-hidden rounded-[4px] bg-confidence-track">
        <div
          className="h-full rounded-[4px]"
          style={{ width: `${Math.round(confidence * 100)}%`, background: band.fillColor }}
        />
      </div>

      <div className="mb-4 text-[12.5px] leading-[1.55] text-text-muted">{band.description}</div>

      <div className="flex gap-2 border-t border-border-row pt-[14px]">
        <FooterStat value={sources.length} caption="sources" />
        <FooterStat value={distinctDomains} caption="domains" />
        <FooterStat value={officialCount} caption="official" />
      </div>
    </div>
  );
}

function FooterStat({ value, caption }: { value: number; caption: string }) {
  return (
    <div className="flex-1">
      <div className="font-plex-mono text-[17px] font-medium text-[#34322C]">{value}</div>
      <div className="text-[10.5px] tracking-[.02em] text-[#9A958B]">{caption}</div>
    </div>
  );
}
