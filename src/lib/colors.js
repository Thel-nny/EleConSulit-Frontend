/**
 * The app's colors, in one place. Used two ways:
 *  - tailwind.config.js turns them into classes: bg-primary, text-muted, bg-energy…
 *  - components import them where a real color value is needed (icon colors, SVG
 *    fills, placeholderTextColor, ActivityIndicator): those props don't take className.
 * Plain CommonJS so tailwind.config.js can require() it.
 *
 * Palette: deep green (trust, the brand), energy yellow (power, highlights),
 * lime (live signal), peach (warm accent), on a cream page.
 */
const colors = {
  primary: { DEFAULT: "#365E4F", dark: "#264538", tint: "#E3ECE5" },
  energy: { DEFAULT: "#F4BE18", soft: "#FCEFC4" }, // yellow: bolts, the waveform, highlights
  lime: { DEFAULT: "#A8D25C", soft: "#EDF5DE" }, // the live trace along the header edge
  peach: { DEFAULT: "#F7B292", soft: "#FDE9DF" }, // warm accent: warnings, declined
  ink: "#1D2A24", // headlines
  body: "#3C4A43", // supporting text on cards
  muted: "#5E6B65", // body text
  faint: "#86918B", // footers, placeholders
  line: "#E0DBD2", // borders, underlines
  surface: "#F9F6F1", // page background (cream)
  tile: "#EFEAE1", // square behind icons
  danger: "#B3361A",
  white: "#FFFFFF",
};

module.exports = { colors };
