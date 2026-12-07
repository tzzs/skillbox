import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', 'pnpm-lock.yaml'],
  },
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // Layering, enforced instead of documented in CONTRIBUTING.md:
  // business logic lives in @skillbox/core; the CLI is a thin entry point over
  // the core package, and the SPA only speaks the HTTP API + the @skillbox/shared
  // contract. Reaching past those seams is what the rules below fail on.
  {
    files: ['packages/cli/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['yaml', 'zod'],
              message:
                'Schema parsing belongs to @skillbox/core; import the core API instead of re-parsing config here.',
            },
            {
              group: ['../core/**', '../../core/**', '../../packages/core/**'],
              message: 'Import @skillbox/core, never its source files.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*'],
              message:
                'The SPA runs in the browser: filesystem and process access belong to the server.',
            },
            {
              group: ['@skillbox/core'],
              message:
                'The SPA talks to the HTTP API and types itself from @skillbox/shared; domain logic stays behind the server in @skillbox/core.',
            },
          ],
        },
      ],
    },
  },
)
