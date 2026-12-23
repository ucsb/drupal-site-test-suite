// ESLint flat config for the custom-code JS lane of `drush utest:lint`.
//
// The lint orchestrator passes this file with `--config`. ESLint then
// resolves `files` / `ignores` patterns against the current working
// directory (the repo root), as the old .eslintrc.json did.
//
// Ported from .eslintrc.json + .eslintignore (ESLint 8). The rule set is kept
// at parity with ESLint 8: see the "ESLint 8 parity" block below.

import js from '@eslint/js';
import globals from 'globals';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

export default [
  // Formerly .eslintignore. Vendored / minified JS the upstream doesn't
  // author; contrib and core; package-manager output and build artifacts.
  // Patterns are basename-anchored (`**/`) so they stay portable if the
  // linting bundle relocates. The orchestrator does the same discovery in
  // JavaScript before it hands files to ESLint.
  {
    ignores: [
      '**/*.min.js',
      '**/jquery.simpleWeather.js',
      '**/jquery.cookie.js',
      '**/masonry.pkgd.js',
      '**/eyeglass-exports.js',
      '**/modules/contrib/**',
      '**/themes/contrib/**',
      '**/profiles/contrib/**',
      '**/core/**',
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
    ],
  },

  js.configs.recommended,

  {
    linterOptions: {
      // ESLint 8 did not report unused eslint-disable comments by default.
      reportUnusedDisableDirectives: 'off',
    },
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'script',
      parserOptions: {
        // Part of the old `env: { node: true }`.
        ecmaFeatures: { globalReturn: true },
      },
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.jquery,
        Drupal: 'readonly',
        drupalSettings: 'readonly',
        drupalTranslations: 'readonly',
        jQuery: 'readonly',
        _: 'readonly',
        Cookies: 'readonly',
        Backbone: 'readonly',
        Modernizr: 'readonly',
        loadjs: 'readonly',
        Shepherd: 'readonly',
        Sortable: 'readonly',
        once: 'readonly',
        CKEditor5: 'readonly',
        tabbable: 'readonly',
        transliterate: 'readonly',
        bodyScrollLock: 'readonly',
        FloatingUIDOM: 'readonly',
      },
    },
    rules: {
      // ESLint 8 parity: `eslint:recommended` changed between ESLint 8 and
      // 10. Restore the ESLint 8 set so the lane reports the same issues.
      // Rules ESLint 9/10 removed from recommended:
      'no-extra-semi': 'error',
      'no-inner-declarations': ['error', 'functions', { blockScopedFunctions: 'disallow' }],
      'no-mixed-spaces-and-tabs': 'error',
      'no-new-symbol': 'error',
      // Rules ESLint 9/10 added to recommended:
      'no-constant-binary-expression': 'off',
      'no-empty-static-block': 'off',
      'no-new-native-nonconstructor': 'off',
      'no-unassigned-vars': 'off',
      'no-unused-private-class-members': 'off',
      'no-useless-assignment': 'off',
      'preserve-caught-error': 'off',
      // Rule defaults ESLint 9/10 changed:
      'no-constant-condition': ['error', { checkLoops: 'all' }],
      'no-shadow-restricted-names': ['error', { reportGlobalThis: false }],

      // Project rules (unchanged from .eslintrc.json).
      'consistent-return': 'off',
      'no-underscore-dangle': 'off',
      'no-param-reassign': 'off',
      'no-prototype-builtins': 'off',
      // caughtErrors: 'none' was the ESLint 8 default.
      'no-unused-vars': ['warn', { caughtErrors: 'none' }],
      'no-undef': 'error',
      'no-redeclare': 'error',
      'no-empty': ['warn', { allowEmptyCatch: true }],
      'no-cond-assign': ['error', 'except-parens'],
      'no-self-assign': 'error',
      'no-self-compare': 'error',
      'no-unreachable': 'error',
      'no-unused-expressions': 'warn',
      'max-nested-callbacks': ['warn', 3],
      'no-plusplus': ['warn', { allowForLoopAfterthoughts: true }],
    },
  },

  {
    files: ['**/*.mjs', 'tests/**/*.js', '**/js/ckeditor5_plugins/**/*.js'],
    languageOptions: {
      sourceType: 'module',
    },
  },

  // The test suite's own Node code (tests/ at the repo root, ESM). The
  // orchestrator never passes these files, so this block doesn't change what
  // the custom-code lane reports.
  {
    files: ['tests/**/*.{js,mjs,ts}'],
    languageOptions: {
      ecmaVersion: 'latest',
    },
    rules: {
      'no-unused-vars': ['warn', { caughtErrors: 'none', argsIgnorePattern: '^_' }],
    },
  },

  // TypeScript: plugin:@typescript-eslint/recommended, scoped to .ts files.
  ...tsPlugin.configs['flat/recommended'].map((config) => ({
    ...config,
    files: ['**/*.ts'],
  })),
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      sourceType: 'module',
      ecmaVersion: 2022,
    },
    rules: {
      'no-undef': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'warn',
    },
  },
];
