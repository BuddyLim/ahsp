import { useUsage } from "../../api/hooks/useUsage";

/**
 * The first-run hero, shown when nothing is tracked yet. It replaces the table
 * with a single call to action — the same Start-scan flow the toolbar button
 * uses — plus a three-step explanation of what a scan does, so an empty app
 * still teaches. The credits hint reads real usage rather than a hard-coded 970.
 */
export function EmptyState({ onStart, isStarting }: { onStart: () => void; isStarting: boolean }) {
  const { data: usage } = useUsage();
  const creditsHint =
    usage &&
    `${usage.remaining} credits available this month · a scan typically uses ~${usage.budgetPerScan}`;

  return (
    <div className="flex flex-col items-center justify-center px-[24px] pb-[90px] pt-[82px] text-center">
      <div className="mb-[24px] flex h-[60px] w-[60px] items-center justify-center rounded-tile-lg border border-border-divider bg-surface-raised shadow-card">
        <RadarGlyph />
      </div>

      <h1 className="m-0 mb-[12px] font-plex-sans text-[23px] font-bold tracking-[-.015em] text-text-heading">
        No projects tracked yet
      </h1>
      <p
        className="m-0 mb-[30px] max-w-[456px] text-[14px] leading-[1.65] text-text-muted"
        style={{ textWrap: "pretty" }}
      >
        Run your first discovery scan to sweep the public-sector agency cohort for announced, planned
        and speculative AI projects. Findings land here as verifiable records — each with sources, a
        confidence score and provenance.
      </p>

      <button
        type="button"
        onClick={onStart}
        disabled={isStarting}
        className={`inline-flex items-center gap-[8px] rounded-notice border px-[18px] py-[9px] font-plex-sans text-[13.5px] font-medium text-white ${
          isStarting
            ? "cursor-default border-text-muted bg-text-muted opacity-[.85]"
            : "border-accent bg-accent hover:brightness-[1.08]"
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
          <path d="M12 12 L18.5 7.5" />
        </svg>
        <span>{isStarting ? "Starting scan…" : "Start your first scan"}</span>
      </button>
      {creditsHint && (
        <div className="mt-[13px] font-plex-mono text-[11px] text-[#9A958B]">{creditsHint}</div>
      )}

      <div className="mt-[52px] flex max-w-[640px] items-stretch overflow-hidden rounded-card-lg border border-border-divider bg-surface-raised">
        {STEPS.map((step, index) => (
          <div
            key={step.n}
            className="flex-1 px-[20px] py-[18px] text-left"
            style={index < STEPS.length - 1 ? { borderRight: "1px solid #E6E3DD" } : undefined}
          >
            <div className="mb-[9px] font-plex-mono text-[10.5px] text-text-faint">{step.n}</div>
            <div className="mb-[5px] text-[12.5px] font-bold text-[#34322C]">{step.title}</div>
            <div className="text-[11.5px] leading-[1.5] text-text-subtle">{step.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Sweep sources",
    body: "Runs targeted searches across agency sites, news and procurement notices.",
  },
  {
    n: "02",
    title: "Extract & verify",
    body: "Distils findings into records, capturing every source for traceability.",
  },
  {
    n: "03",
    title: "Score confidence",
    body: "Rates each record on source strength so you know what to trust.",
  },
];

/** The custom radar/scan glyph — concentric rings, centre dot and a sweep line,
 *  in the themeable accent (the empty-state hero icon from the handoff). */
function RadarGlyph() {
  return (
    <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="var(--ahsp-accent)" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4.4" />
      <circle cx="12" cy="12" r="1.1" fill="var(--ahsp-accent)" stroke="none" />
      <path d="M12 12 L20 5.5" />
    </svg>
  );
}
