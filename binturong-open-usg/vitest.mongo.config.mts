import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

// MongoDB development-mode test suite (opt-in): probes only, against a throwaway
// local replica-set database. The Postgres suites (vitest.config.mts) stay the
// default `npm run test:int` path and are never pointed at Mongo.
export default defineConfig({
  // Explicit alias: tests/ is excluded from tsconfig.json (flavour-specific
  // suites cannot share the generated types), so tsconfig-paths discovery
  // no longer applies to test importers.
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'node',
    fileParallelism: false,
    // Vitest 4: pool options are top-level. One fork, isolated modules per file,
    // so Payload instances/connections never leak between spec files.
    pool: 'forks',
    maxWorkers: 1,
    isolate: true,
    setupFiles: ['./tests/mongo/setup.ts'],
    include: ['tests/mongo/**/*.mongo.spec.ts'],
    testTimeout: 120_000,
    hookTimeout: 180_000,
  },
})
