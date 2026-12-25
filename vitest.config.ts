import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Unit tests can run on a clean checkout before Nuxt generates its configs.
  oxc: { tsconfig: false },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    reporters: ['default'],
    passWithNoTests: false
  }
})
