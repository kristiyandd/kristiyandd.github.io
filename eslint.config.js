import js from '@eslint/js';
import eslintComments from '@eslint-community/eslint-plugin-eslint-comments';
import eslintReact from '@eslint-react/eslint-plugin';
import { defineConfig } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import boundaries from 'eslint-plugin-boundaries';
import importX from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const BOUNDARY_ELEMENTS = [
  { type: 'domain', pattern: 'src/features/*/domain', partialMatch: false, capture: ['feature'] },
  { type: 'ui', pattern: 'src/features/*/ui', partialMatch: false, capture: ['feature'] },
  { type: 'feature-api', pattern: 'src/features/*', partialMatch: false, capture: ['feature'] },
  { type: 'shared', pattern: 'src/shared', partialMatch: false },
  { type: 'layout', pattern: 'src/layouts', partialMatch: false },
  { type: 'page', pattern: 'src/pages', partialMatch: false },
];

const el = (type) => ({ element: { type } });
const to = (type) => ({ to: el(type) });
const own = (type) => ({ to: { element: { type, captured: { feature: '{{ from.element.captured.feature }}' } } } });

export default defineConfig(
  { ignores: ['dist/**', '.astro/**', 'node_modules/**', 'coverage/**', 'public/**'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [...tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/prefer-readonly': 'error',
    },
  },
  ...astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'import-x': importX, '@eslint-community/eslint-comments': eslintComments },
    settings: { 'import-x/resolver': { typescript: { alwaysTryTypes: true } } },
    rules: {
      'max-lines': ['error', { max: 400, skipBlankLines: false, skipComments: false }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
      complexity: ['error', 12],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
      'no-alert': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all'],
      'no-restricted-syntax': [
        'error',
        { selector: 'CatchClause[param=null]', message: 'Empty catch: name the error, e.g. catch (_err).' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      'import-x/no-duplicates': 'error',
      'import-x/no-cycle': 'error',
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          pathGroups: [{ pattern: '@{shared,features}/**', group: 'internal', position: 'before' }],
          'newlines-between': 'never',
          alphabetize: { order: 'asc' },
        },
      ],
      '@eslint-community/eslint-comments/no-use': 'error',
    },
  },
  {
    files: ['**/*.tsx'],
    extends: [
      eslintReact.configs['strict-type-checked'],
      eslintReact.configs['disable-conflict-eslint-plugin-react-hooks'],
    ],
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y-x': jsxA11y },
    rules: {
      ...reactHooks.configs.flat['recommended-latest'].rules,
      ...jsxA11y.configs.strict.rules,
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx,astro}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': BOUNDARY_ELEMENTS,
      'boundaries/include': ['src/**/*'],
      'import/resolver': { typescript: { alwaysTryTypes: true } },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { from: el('domain'), allow: [own('domain'), to('shared')] },
            { from: el('ui'), allow: [own('domain'), own('ui'), to('shared'), to('feature-api')] },
            { from: el('feature-api'), allow: [own('domain'), own('ui'), to('shared')] },
            { from: el('shared'), allow: [to('shared')] },
            { from: el('layout'), allow: [to('shared'), to('feature-api')] },
            { from: el('page'), allow: [to('layout'), to('feature-api'), to('shared')] },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['react', 'react-dom', 'react/*', 'astro', 'astro:*', 'three', 'gsap', 'nanostores', '**/ui/**'] },
      ],
      'no-restricted-globals': [
        'error',
        ...['document', 'window', 'localStorage', 'navigator', 'requestAnimationFrame', 'performance', 'fetch'],
      ],
      'no-restricted-syntax': [
        'error',
        { selector: 'CatchClause[param=null]', message: 'Empty catch: name the error, e.g. catch (_err).' },
        { selector: "NewExpression[callee.name='Date']", message: 'Domain code is deterministic: pass the date in.' },
        {
          selector: "MemberExpression[object.name='Date']",
          message: 'Domain code is deterministic: pass the date in.',
        },
        { selector: "MemberExpression[object.name='Math'][property.name='random']", message: 'Pass a seeded random.' },
      ],
    },
  },
  {
    files: ['**/*.test.ts', 'tests/**/*', 'scripts/**/*'],
    rules: { 'max-lines-per-function': 'off' },
  },
);
