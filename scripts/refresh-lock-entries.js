#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

/**
 * Removes every bun.lock entry resolving to the given packages so the next `bun install`
 * re-resolves them to the newest version their dependents' ranges allow. Used to pick up a
 * CVE fix in a transitive dependency without touching package.json.
 *
 * bun also re-resolves other stale transitive entries on that install: rerun the full
 * verification afterwards.
 *
 * Usage: node scripts/refresh-lock-entries.js <pkg> [pkg...] && bun install
 */

const LOCK_PATH = path.resolve(__dirname, '..', 'bun.lock');
// One package entry per line: `    "<lock path>": ["<name>@<version>", ...`
const LOCK_ENTRY = /^ {4}"[^"]+": \["((?:@[^@"/]+\/)?[^@"]+)@/u;

const main = () => {
  const names = new Set(process.argv.slice(2));
  if (names.size === 0) {
    console.error('Usage: node scripts/refresh-lock-entries.js <pkg> [pkg...]');
    process.exit(1);
  }

  const lines = fs.readFileSync(LOCK_PATH, 'utf8').split('\n');
  const kept = lines.filter((line) => !names.has(line.match(LOCK_ENTRY)?.[1]));
  fs.writeFileSync(LOCK_PATH, kept.join('\n'));

  console.log(`Removed ${lines.length - kept.length} entries for: ${[...names].join(', ')}`);
  console.log('Next: bun install, then rerun the full verification.');
};

main();
