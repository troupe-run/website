// git's automatic maintenance turned off through the environment's git config, for every git a unit test runs
// (spec: quality-check; design cache-tests-no-auto-maintenance D1, D2). `git commit` and `git fetch` otherwise leave
// a detached `git maintenance run --auto` deleting files in the repository after they return, and a test that then
// deletes the repository races it: on Linux `rmSync` stops early and reports success, leaving the folder, and on
// macOS it throws ENOTEMPTY (#208, #209). Config the environment already sets is kept: the setting is appended.

type Env = Record<string, string | undefined>;

export function withoutAutoMaintenance(env: Env): Env {
  const count = env.GIT_CONFIG_COUNT ?? '0';
  if (!/^\d+$/.test(count)) {
    throw new Error(
      `GIT_CONFIG_COUNT is ${JSON.stringify(count)}, which isn't a count. Fix: unset it or set it to one.`,
    );
  }
  const n = Number(count);
  return {
    ...env,
    GIT_CONFIG_COUNT: String(n + 1),
    [`GIT_CONFIG_KEY_${n}`]: 'maintenance.auto',
    [`GIT_CONFIG_VALUE_${n}`]: 'false',
  };
}
