/**
 * A uniform neutral monogram for an agency. Deliberately NOT colour-coded —
 * every agency renders identically so none reads as more important than
 * another (a core product stance). Pass a 2-letter `code` from
 * `codeForAgency()`.
 */
export function AgencyBadge({ code }: { code: string }) {
  return (
    <span
      className="inline-flex flex-none items-center justify-center rounded-chip border border-border-subtle bg-[#EFEDE7] px-[5px] font-plex-mono text-[9px] font-medium tracking-[.03em] text-text-muted"
      style={{ minWidth: 24, height: 18 }}
    >
      {code}
    </span>
  );
}
