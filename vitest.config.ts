/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // No git a unit test runs starts a detached `git maintenance`, which would race the test deleting the repository
    // (tests/unit/support/no-auto-maintenance.ts says why; #209).
    setupFiles: ['tests/unit/support/no-auto-maintenance.setup.ts'],
  },
});
