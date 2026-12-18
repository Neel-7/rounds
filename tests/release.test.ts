import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { configure } = require('../plugins/withReleaseSigning.cjs');

test('prebuild signing configuration is idempotent and does not embed credentials', () => {
  const gradle = 'android { buildTypes { release { signingConfig signingConfigs.debug } } }\n';
  const once = configure(gradle);
  assert.equal(configure(once), once);
  assert.match(once, /roundsHasSigning \? android.signingConfigs.roundsRelease : null/);
  assert.match(once, /if \(releasing && !roundsHasSigning\)/);
  assert.doesNotMatch(once, /storePassword ['"]/);
});

test('release metadata rejects tags that differ from app version', () => {
  const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
  const run = (tag: string) =>
    execFileSync(process.execPath, ['scripts/release-metadata.mjs', tag], { stdio: 'pipe' }).toString();
  assert.match(run('v' + expo.version), new RegExp('version-code=' + expo.android.versionCode));
  assert.throws(() => run('v0.0.0'));
  assert.throws(() => run('main'));
  assert.throws(() => run('v' + expo.version + '-beta'));
});
