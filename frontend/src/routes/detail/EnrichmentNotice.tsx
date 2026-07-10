/**
 * The amber "this record may be incomplete" notice, shown only when a record
 * needs enrichment. The "Re-run enrichment" button is a placeholder: the
 * read-only backend has no enrichment endpoint (its one write action is
 * POST /scans), so the button is disabled with an explanatory title rather than
 * calling an invented API.
 */
export function EnrichmentNotice() {
  return (
    <div className="mt-[22px] flex items-start gap-3 rounded-notice border border-[#EADFC6] border-l-[3px] border-l-[#C79A4A] bg-[#FBF6EC] px-4 py-[13px]">
      <svg
        className="mt-[1px] flex-none"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#9A6B1E"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <line x1="12" y1="8" x2="12" y2="13" />
        <circle cx="12" cy="16.3" r="0.7" fill="#9A6B1E" stroke="none" />
      </svg>
      <div className="min-w-0 flex-1">
        <div className="mb-[2px] text-[12.5px] font-medium text-caveat-enrich-dark">
          This record may be incomplete
        </div>
        <div className="text-[12.5px] leading-[1.55] text-caveat-enrich-mid">
          Some fields below were inferred from secondary signals and are pending confirmation.
          Verify against the linked sources before relying on this entry — the next enrichment
          pass may revise the summary, timeline or budget.
        </div>
      </div>
      <button
        type="button"
        disabled
        title="Re-running enrichment isn't available in this build — enrichment runs server-side."
        className="inline-flex flex-none cursor-default items-center gap-[6px] rounded-control border border-[#E0CFA6] bg-surface-input px-[10px] py-[5px] font-plex-sans text-[11.5px] font-medium text-caveat-enrich-dark opacity-60"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12a9 9 0 11-3-6.7" />
          <path d="M21 4v5h-5" />
        </svg>
        <span>Re-run enrichment</span>
      </button>
    </div>
  );
}
