import type { CSSProperties } from "react";
import { hostOf, pathOf } from "../../lib/url";
import { sourceKind, type SourceKind } from "../../lib/sourceKind";
import type { Source } from "../../api/hooks/useProject";

/**
 * The captured-sources list. Each row opens the source in a new tab and shows a
 * kind badge (heuristic — see sourceKind), the hostname, and either the title or
 * the URL path with an "— untitled" caveat when a page provided no title.
 *
 * No "retrieved" date is shown: the slim spec's source shape is only
 * `{ id, url, title }` (no capture timestamp), so rather than fabricate one we
 * omit it — the footer note explains the automatic capture and the title
 * fallback instead.
 */

// Badge palette by kind. official / primary get their own treatment; press and
// any other bucket share the neutral grey badge (handoff).
const BADGE_STYLES: Record<SourceKind, CSSProperties> = {
  official: { background: "#2A2723", color: "#F6F5F2", border: "1px solid #2A2723" },
  primary: { background: "#EEF1FB", color: "#2B4ED0", border: "1px solid #D7DEF5" },
  press: { background: "#F1EEE8", color: "#8A857C", border: "1px solid #E2DED7" },
  other: { background: "#F1EEE8", color: "#8A857C", border: "1px solid #E2DED7" },
};

export function SourcesPanel({ sources }: { sources: Source[] }) {
  return (
    <div className="overflow-hidden rounded-card-lg border border-border-divider bg-surface-input">
      <div className="flex items-center justify-between border-b border-border-row bg-surface-raised px-4 pb-3 pt-[14px]">
        <span className="text-[10px] font-medium uppercase tracking-[.11em] text-text-label">
          SOURCES
        </span>
        <span className="font-plex-mono text-[11px] text-text-subtle">
          {sources.length} linked
        </span>
      </div>

      <div>
        {sources.map((source, index) => (
          <SourceRow key={source.id} source={source} index={index} />
        ))}
      </div>

      <div className="bg-surface-raised px-4 py-[11px] text-[11px] leading-[1.5] text-[#9A958B]">
        Sources are captured automatically at discovery. Titles fall back to the host when a page
        provides none — always open the link to verify.
      </div>
    </div>
  );
}

function SourceRow({ source, index }: { source: Source; index: number }) {
  const host = hostOf(source.url);
  const kind = sourceKind(host);

  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      className="flex gap-[11px] border-b border-[#F1EEE8] px-4 py-3 no-underline transition-colors duration-[120ms] hover:bg-surface-sunken"
    >
      <span className="mt-[1px] w-[14px] flex-none font-plex-mono text-[11px] text-text-faint">
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="min-w-0 flex-1">
        <span className="mb-[3px] flex items-center gap-[7px]">
          <span
            className="inline-flex flex-none items-center rounded-[3px] px-[5px] py-[1.5px] font-plex-sans text-[9px] font-medium uppercase tracking-[.05em]"
            style={BADGE_STYLES[kind]}
          >
            {kind}
          </span>
          <span className="overflow-hidden text-ellipsis whitespace-nowrap font-plex-mono text-[10.5px] text-text-subtle">
            {host}
          </span>
        </span>
        {source.title !== null ? (
          <span className="block text-[12.5px] font-medium leading-[1.4] text-accent">
            {source.title}
          </span>
        ) : (
          <span className="block break-all text-[12.5px] leading-[1.4] text-accent">
            {pathOf(source.url)}
            <span className="font-normal italic text-text-faint"> — untitled</span>
          </span>
        )}
      </span>
      <svg
        className="mt-[2px] flex-none"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#C2BCB1"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 17L17 7" />
        <path d="M8 7h9v9" />
      </svg>
    </a>
  );
}
