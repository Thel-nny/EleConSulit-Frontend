const { colors } = require("./src/lib/colors");

/**
 * EleConSulit design tokens. Use them in className, e.g.
 *   bg-primary  bg-primary-tint  text-muted  border-line  rounded-card
 * Colors live in src/lib/colors.js; change one there and every screen follows.
 *
 * Fonts are NOT set with classes: use <AppText weight="bold"> (src/components/ui/AppText.tsx).
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors,
      borderRadius: {
        field: "14px",
        card: "24px",
      },
    },
  },
  plugins: [],
};
