module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // jsxImportSource makes `className` work on React Native components.
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
