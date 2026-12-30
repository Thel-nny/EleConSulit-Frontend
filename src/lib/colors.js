/**
 * The app's colors, in one place. Used two ways:
 *  - tailwind.config.js turns them into classes: bg-primary, text-muted, bg-accent…
 *  - components import them where a real color value is needed (icon colors, SVG
 *    fills, placeholderTextColor, ActivityIndicator): those props don't take className.
 * Plain CommonJS so tailwind.config.js can require() it.
 *
 * Palette (cyan scale): Deep Cyan #003B46 · Rich Teal #07575B · Light Cyan #66A5AD
 * · Pale Cyan #C4DFE6 · Icy Teal #F1F8F9. Peach and danger stay warm on purpose:
 * warnings and errors must not blend into the brand.
 *
 * Contrast (WCAG): every text pair below is ≥ 4.5:1 except `faint` (4.2:1, footers
 * only). On the Deep Cyan header use `glow` for text; `accent` there is shapes only.
 */
const colors = {
  primary: {
    DEFAULT: "#07575B", // Rich Teal: buttons, links, icons
    dark: "#003B46", // Deep Cyan: the header, pressed buttons
    tint: "#C4DFE6", // Pale Cyan: pressed cards, pale icon tiles
  },
  accent: { DEFAULT: "#66A5AD", soft: "#E3F0F3" }, // Light Cyan: bolts, card strips, progress
  glow: { DEFAULT: "#C4DFE6", soft: "#DCEDF1" }, // Pale Cyan: text and the live trace on the dark header
  peach: { DEFAULT: "#F7B292", soft: "#FDE9DF" }, // warm accent: warnings, declined
  ink: "#01262D", // headlines
  body: "#23454B", // supporting text on cards
  muted: "#46666C", // body text
  faint: "#5E7C82", // footers, placeholders
  line: "#CFE3E8", // borders, underlines
  surface: "#F1F8F9", // page background (Icy Teal)
  tile: "#E1EFF2", // square behind icons
  danger: "#B3361A",
  white: "#FFFFFF",
};

module.exports = { colors };
