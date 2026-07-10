/**
 * The header row shared by the running/completed/failed views: a leading glyph
 * (breathing dot or status icon) + bold title + subtitle on the left, and the
 * mono scan id over a time line on the right. Keeping it in one place means the
 * three states line up by construction and differ only in glyph and copy.
 */
export function ScanCardHeader({
  glyph,
  title,
  subtitle,
  scanId,
  timeLine,
}: {
  glyph: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  scanId: string;
  timeLine: string;
}) {
  return (
    <div className="px-[22px] pb-[18px] pt-[20px]">
      <div className="flex items-start justify-between gap-[16px]">
        <div className="min-w-0">
          <div className="mb-[5px] flex items-center gap-[9px]">
            {glyph}
            <span className="text-[16px] font-bold tracking-[-.01em] text-text-heading">
              {title}
            </span>
          </div>
          <div className="text-[12.5px] leading-[1.55] text-text-muted">{subtitle}</div>
        </div>
        <div className="flex-none text-right">
          <div className="font-plex-mono text-[11.5px] font-medium text-text-secondary">
            {scanId}
          </div>
          <div className="mt-[3px] font-plex-mono text-[11px] text-[#9A958B]">{timeLine}</div>
        </div>
      </div>
    </div>
  );
}
