import js from '@eslint/js';
import pluginQuery from '@tanstack/eslint-plugin-query';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import { sharedPlugins, sharedRules, testRules } from '../eslint.shared.mjs';

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.app.json', './tsconfig.test.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { ...sharedPlugins, '@tanstack/query': pluginQuery },
    rules: {
      ...sharedRules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@tanstack/query/exhaustive-deps': 'warn',
      '@tanstack/query/no-rest-destructuring': 'error',
      '@tanstack/query/stable-query-client': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'MemberExpression[object.type=MemberExpression][object.object.name=process][object.property.name=env]',
          message: "Don't use process.env. Use import.meta.env through src/config.ts.",
        },
      ],
    },
  },
  {
    files: ['src/**/*.test.{ts,tsx}', 'src/test/**/*.{ts,tsx}'],
    rules: testRules,
  },
  {
    files: ['src/config.test.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['src/routes-config/handle.tsx', 'src/test/test-utils.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  prettier,
]);
