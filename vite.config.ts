import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './', // relative URLs, so dist/ works from any folder (GitHub Pages, Vercel...)
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 30_000 },
});
