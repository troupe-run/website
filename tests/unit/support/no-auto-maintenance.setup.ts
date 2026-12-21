import { withoutAutoMaintenance } from './no-auto-maintenance';

// vitest's setup file (vitest.config.ts): it runs in each test worker before the test file, so every git the test
// starts, directly or through the scripts it tests, inherits the setting. The vitest config's own docs sync runs in
// vitest's main process, so the real .cache/ keeps git's maintenance.
Object.assign(process.env, withoutAutoMaintenance(process.env));
