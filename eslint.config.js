// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    rules: {
      // Fetch-on-mount is the intended initial-load pattern across screens;
      // this rule (react-hooks v6) flags it conservatively even when setState
      // only runs after awaits. Revisit when introducing a data-fetching layer.
      "react-hooks/set-state-in-effect": "off",
    },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
        },
      },
    },
    ignores: ['dist/*'],
  },
]);
