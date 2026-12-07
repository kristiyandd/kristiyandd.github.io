/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/features/*/domain/**', 'src/shared/lib/**'],
      thresholds: { lines: 90, functions: 90, branches: 85 },
    },
  },
});
