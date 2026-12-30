const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Compiles global.css (Tailwind) into React Native styles.
module.exports = withNativeWind(config, { input: "./global.css" });
