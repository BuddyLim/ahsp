/**
 * Confidence readout: a 46px track whose fill darkens up the confidence ladder
 * plus a two-decimal numeral. The ladder makes certainty legible down a column
 * — high confidence reads near-black, speculative reads faint. `value` is
 * clamped to [0,1]; set `showBar={false}` for the numeral alone.
 */

// Fill colour climbs the ladder as confidence rises (handoff spec).
function ladderFill(value: number): string {
  if (value >= 0.8) return "#2A2723";
  if (value >= 0.6) return "#57534B";
  if (value >= 0.45) return "#8A857C";
  return "#B4AFA6";
}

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
              background: ladderFill(clamped),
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
