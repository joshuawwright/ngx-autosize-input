const { defineConfig } = require('eslint/config');
const nx = require('@nx/eslint-plugin');
const angular = require('angular-eslint');
const cypress = require('eslint-plugin-cypress');
const globals = require('globals');

module.exports = defineConfig([
  { ignores: ['**/dist/**', '**/coverage/**', '**/.nx/**'] },
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }],
        },
      ],
    },
  },
  {
    files: ['apps/tester/**/*.ts', 'libs/ngx-autosize-input/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'ngx-autosize-input',
          style: 'kebab-case',
        },
      ],
      '@angular-eslint/prefer-standalone': 'off',
    },
  },
  {
    files: ['libs/ngx-autosize-input/**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: ['autoSizeInput', 'cdkInput'],
          style: 'camelCase',
        },
      ],
    },
  },
  {
    files: ['apps/tester/**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'ngxAutosizeInput',
          style: 'camelCase',
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended],
  },
  {
    files: ['**/*.spec.{ts,tsx,js,jsx}'],
    languageOptions: { globals: globals.jest },
  },
  {
    files: ['apps/tester-e2e/**/*.{ts,js}'],
    extends: [cypress.configs.recommended],
  },
]);
