import eslintComments from '@eslint-community/eslint-plugin-eslint-comments';
import { importX } from 'eslint-plugin-import-x';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import unusedImports from 'eslint-plugin-unused-imports';

export const sharedPlugins = {
  'import-x': importX,
  'unused-imports': unusedImports,
  'simple-import-sort': simpleImportSort,
  'eslint-comments': eslintComments,
};

export const sharedRules = {
  'arrow-body-style': 'off',
  'no-empty': 'off',
  'no-nested-ternary': 'off',
  'no-underscore-dangle': 'off',
  'no-console': ['error', { allow: ['count', 'countReset', 'time', 'timeEnd', 'error'] }],
  'no-param-reassign': ['error', { props: false }],
  '@typescript-eslint/no-magic-numbers': [
    'warn',
    {
      ignore: [0, 1, -1, 2, 10, 100, 255, 1000, 200, 201, 204, 400, 401, 403, 404, 409, 500],
      ignoreEnums: true,
      ignoreNumericLiteralTypes: true,
      ignoreReadonlyClassProperties: true,
      ignoreTypeIndexes: true,
    },
  ],
  'eslint-comments/require-description': 'error',
  '@typescript-eslint/no-unused-vars': [
    'error',
    { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
  ],
  'unused-imports/no-unused-imports': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/no-use-before-define': ['error', { functions: false }],
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/no-unsafe-type-assertion': 'error',
  '@typescript-eslint/consistent-type-assertions': [
    'warn',
    { assertionStyle: 'as', objectLiteralTypeAssertions: 'allow' },
  ],
  '@typescript-eslint/no-deprecated': 'warn',
  '@typescript-eslint/require-await': 'error',
  'import-x/first': 'error',
  'import-x/newline-after-import': 'error',
  'import-x/no-duplicates': 'error',
  'simple-import-sort/exports': 'warn',
};

export const testRules = {
  '@typescript-eslint/consistent-type-assertions': 'off',
  '@typescript-eslint/no-unsafe-type-assertion': 'off',
  '@typescript-eslint/no-magic-numbers': 'off',
};
