import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

const publicIconBridge = fileURLToPath(new URL('../../src/lib/quanta-material-icons.ts', import.meta.url))

export default defineConfig({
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
        resolve: {
          alias: [
            {
              find: new RegExp('^@higgsfield-ai/icons/.+$'),
              replacement: publicIconBridge,
            },
          ],
        },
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
              inline: [new RegExp('use-sync-external-store'), new RegExp('@base-ui/react')],
            },
          },
        },
      },
    ],
  },
})
