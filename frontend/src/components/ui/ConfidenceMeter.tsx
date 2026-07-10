import { confidenceFill } from "../../lib/confidence";

/**
 * Confidence readout: a 46px track whose fill darkens up the confidence ladder
 * plus a two-decimal numeral. The ladder makes certainty legible down a column
 * — high confidence reads near-black, speculative reads faint. `value` is
 * clamped to [0,1]; set `showBar={false}` for the numeral alone.
 */

export function ConfidenceMeter({
  value,
  showBar = true,
}: {
  value: number;
  showBar?: boolean;
}) {
  const clamped = Math.min(1, Math.max(0, value));
  // Numeral goes dark once we're at least half-confident, faint below that.
  const numeralColor = clamped >= 0.5 ? "#34322C" : "#8A857C";

  return (
    <span className="inline-flex items-center" style={{ gap: 8 }}>
      {showBar && (
        <span
          className="inline-block overflow-hidden"
          style={{
            width: 46,
            height: 5,
            borderRadius: 3,
            background: "#E9E6E0",
          }}
        >
          <span
            className="block h-full"
            style={{
              width: `${Math.round(clamped * 100)}%`,
              background: confidenceFill(clamped),
            }}
          />
        </span>
      )}
      <span
        className="font-plex-mono text-[12px] font-medium"
        style={{ color: numeralColor }}
      >
        {clamped.toFixed(2)}
      </span>
    </span>
  );
}
