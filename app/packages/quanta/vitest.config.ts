import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  resolve: {
    // The public app intentionally replaces the private icon package with a
    // Material Symbols bridge. Use that same bridge in package tests so the
    // tests exercise the shipped components without requiring private Nexus access.
    alias: [
      {
        find: /^@higgsfield-ai\\/icons\\/.+$/,
        replacement: fileURLToPath(new URL('../../src/lib/quanta-material-icons.ts', import.meta.url)),
      },
    ],
  },
  test: {
    projects: [
      {
        test: {
          name: 'codegen',
          environment: 'node',
          include: ['scripts/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'runtime',
          environment: 'happy-dom',
          include: ['src/runtime/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'components',
          environment: 'happy-dom',
          include: ['src/components/**/*.test.tsx'],
          setupFiles: ['./src/test/setup-components.ts'],
          alias: {
            'use-sync-external-store/shim/with-selector':
              'use-sync-external-store/shim/with-selector.js',
            'use-sync-external-store/shim': 'use-sync-external-store/shim/index.js',
            'use-sync-external-store/with-selector': 'use-sync-external-store/with-selector.js',
          },
          server: {
            deps: {
              inline: [/use-sync-external-store/, /@base-ui\\/react/],
            },
          },
        },
      },
    ],
  },
})
