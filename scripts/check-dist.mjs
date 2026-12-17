#!/usr/bin/env node
/**
 * Fails if the committed dist/ differs from the build output. Run it right
 * after `npm run build:lib`.
 *
 * dist/lingui-angular/ is committed because installs with CI set skip the
 * build, but dist/ is also gitignored, so `git diff` alone misses new files.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

process.chdir(new URL('..', import.meta.url).pathname);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const errors = [];

// 1. Every `types` target in package.json exists and is committed.
const { exports } = JSON.parse(readFileSync('package.json', 'utf8'));
for (const [entry, { types }] of Object.entries(exports)) {
  if (!types || !existsSync(types)) {
    errors.push(`types target of "${entry}" does not exist: ${types}`);
  } else if (!git('ls-files', '--', types)) {
    errors.push(`types target of "${entry}" is not committed: ${types}`);
  }
}

// 2. Committed files match the build.
const diff = spawnSync('git', ['diff', '--exit-code', '--', 'dist/'], { stdio: 'inherit' });
if (diff.status !== 0) errors.push('committed dist/ differs from the build output');

// 3. The build produced no library files that are missing from git.
const untracked = git('ls-files', '--others', '--', 'dist/lingui-angular/');
if (untracked) errors.push(`build output is not committed:\n${untracked}`);

if (errors.length) {
  for (const error of errors) console.error(`[check-dist] ${error}`);
  console.error('[check-dist] run "npm run build:lib" and commit with "git add -f dist/lingui-angular"');
  process.exit(1);
}
console.log('[check-dist] dist/ matches the build.');
