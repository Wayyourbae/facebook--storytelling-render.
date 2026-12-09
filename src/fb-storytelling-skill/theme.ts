import { Easing } from "remotion";

// One theme object: easings, springs, fonts (claude_remotion_skill rule 9).
// Per-video colours live in data.json and are merged into a theme object
// per composition in Story.tsx — never inline hex/easing in components
// beyond that theme.
export const baseTheme = {
  fonts: { display: "Inter", body: "Inter" },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
  spring: {
    snappy: { damping: 14, stiffness: 160, mass: 0.6 },
    smooth: { damping: 20, stiffness: 90, mass: 1 },
    bouncy: { damping: 11, stiffness: 170, mass: 0.7 },
  },
} as const;

export const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
