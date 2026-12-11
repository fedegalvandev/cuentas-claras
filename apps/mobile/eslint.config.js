// ESLint para la app Expo: usa la config oficial de Expo (React, React Native, hooks).
const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([...expo, { ignores: ['dist', '.expo', 'node_modules', 'src/api/schema.ts'] }]);
