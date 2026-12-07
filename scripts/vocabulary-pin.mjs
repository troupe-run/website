// npm run vocabulary:pin: sets troupe-glossary.json to troupe-run/troupe's current main, the commit whose glossary the
// vocabulary check reads (spec: vocabulary; pin-troupe-glossary design D5). Commit it with the brand guide's §6
// statuses for any term the new glossary adds, so the check passes.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PIN_FILE, mainFromLsRemote, pinText } from './vocabulary-lib.mjs';
import { TROUPE_REMOTE } from './troupe-docs-lib.mjs';

try {
  const out = execFileSync('git', ['ls-remote', TROUPE_REMOTE, 'refs/heads/main'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const ref = mainFromLsRemote(out);
  writeFileSync(fileURLToPath(new URL(`../${PIN_FILE}`, import.meta.url)), pinText(ref));
  console.log(`vocabulary:pin: ${PIN_FILE} now pins troupe-run/troupe ${ref}, its main`);
  console.log('vocabulary:pin: run npm run docs:sync, then give the brand guide §6 a status for each new term');
} catch (error) {
  console.error(`vocabulary:pin: couldn't read troupe-run/troupe's main: ${(error.stderr || error.message).trim()}`);
  process.exit(1);
}
