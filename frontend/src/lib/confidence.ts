/**
 * Confidence derivations shared by the confidence readouts.
 *
 * `confidenceFill` is the fill-ladder colour (bar darkens as certainty rises) —
 * used by both the Explorer's compact ConfidenceMeter and the Detail panel, so
 * the ladder is defined once here. `confidenceBand` adds the *qualitative* layer
 * the Detail panel needs on top of the raw number: a High/Medium/Low/Speculative
 * label, the label/numeral colours, and a plain-language description of what the
 * band means. Thresholds and colours are transcribed from the handoff.
 */

/** Fill colour for a confidence bar; darkens up the ladder. `value` in [0,1]. */
export function confidenceFill(value: number): string {
  if (value >= 0.8) return "#2A2723";
  if (value >= 0.6) return "#57534B";
  if (value >= 0.45) return "#8A857C";
  return "#B4AFA6";
}

export type ConfidenceBand = {
  /** Qualitative label: High / Medium / Low / Speculative. */
  label: string;
  /** Colour for the qualitative label text. */
  labelColor: string;
  /** Colour for the large numeric readout. */
  numeralColor: string;
  /** Colour for the progress-bar fill (the shared ladder). */
  fillColor: string;
  /** One-sentence explanation of what this confidence band means. */
  description: string;
};

export function confidenceBand(value: number): ConfidenceBand {
  const fillColor = confidenceFill(value);
  if (value >= 0.8) {
    return {
      label: "High",
      labelColor: "#2A2723",
      numeralColor: "#2A2723",
      fillColor,
      description:
        "Corroborated by multiple official, first-party sources. Core facts are well established and unlikely to change.",
    };
  }
  if (value >= 0.6) {
    return {
      label: "Medium",
      labelColor: "#8A6B36",
      numeralColor: "#4A4740",
      fillColor,
      description:
        "Supported by credible secondary sources and one primary signal, but awaiting official confirmation. Treat key fields as provisional.",
    };
  }
  if (value >= 0.45) {
    return {
      label: "Low",
      labelColor: "#9A6B1E",
      numeralColor: "#6B6862",
      fillColor,
      description:
        "Assembled from limited or indirect signals. Verify independently before relying on any detail.",
    };
  }
  return {
    label: "Speculative",
    labelColor: "#9A6B1E",
    numeralColor: "#8A857C",
    fillColor,
    description:
      "Inferred from a single weak signal. Existence and scope are unconfirmed.",
  };
}
