import { readFileSync, writeFileSync } from 'node:fs';
const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
const tag = process.argv[2];
if (!/^v\d+\.\d+\.\d+$/.test(tag ?? '') || tag !== 'v' + expo.version)
  throw new Error('Release tag must be v' + expo.version + ' and use a stable version.');
if (!Number.isInteger(expo.android.versionCode) || expo.android.versionCode < 1)
  throw new Error('Android versionCode must be a positive integer.');
const notes = 'docs/releases/' + tag + '.md';
readFileSync(notes, 'utf8');
const lines = [
  'tag=' + tag,
  'version=' + expo.version,
  'version-code=' + expo.android.versionCode,
  'package=' + expo.android.package,
  'notes=' + notes,
];
if (process.env.GITHUB_OUTPUT)
  writeFileSync(process.env.GITHUB_OUTPUT, lines.join('\n') + '\n', { flag: 'a' });
console.log(lines.join('\n'));
