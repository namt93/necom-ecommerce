import prettier from 'eslint-config-prettier';
import jest from 'eslint-plugin-jest';
import tseslint from 'typescript-eslint';

import { sharedPlugins, sharedRules, testRules } from './eslint.shared.mjs';

export default tseslint.config(
  { ignores: ['**/dist/**', 'web/**'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: ['services/*/tsconfig.json', 'services/*/tsconfig.db.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: sharedPlugins,
    rules: sharedRules,
  },
  {
    files: ['**/*.test.ts', '**/src/test/**/*.ts'],
    plugins: { jest },
    rules: {
      ...jest.configs['flat/recommended'].rules,
      'jest/expect-expect': 'off',
      'jest/no-standalone-expect': 'off',
      ...testRules,
    },
  },
  {
    files: ['services/*/db/**/*.ts', 'services/*/src/index.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['services/*/db/**/*.ts', 'services/*/src/config.ts', 'services/*/src/models/**/*.ts'],
    rules: { '@typescript-eslint/no-magic-numbers': 'off' },
  },
  prettier
);
