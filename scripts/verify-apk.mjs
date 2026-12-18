import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
const path = process.argv[2];
const tools = process.env.ROUNDS_BUILD_TOOLS;
const expected = process.env.ROUNDS_SIGNING_SHA256?.replace(/:/g, '').toLowerCase();
if (!tools || !/^[a-f0-9]{64}$/.test(expected ?? ''))
  throw new Error('Set ROUNDS_BUILD_TOOLS and the expected ROUNDS_SIGNING_SHA256.');
const signature = execFileSync(join(tools, 'apksigner'), ['verify', '--print-certs', path], {
  encoding: 'utf8',
});
const actual = signature.match(/Signer #1 certificate SHA-256 digest: ([a-f0-9]+)/i)?.[1]?.toLowerCase();
if (actual !== expected) throw new Error('APK signing certificate does not match the release key.');
const manifest = execFileSync(join(tools, 'aapt'), ['dump', 'badging', path], { encoding: 'utf8' });
for (const value of [
  "name='" + expo.android.package + "'",
  "versionCode='" + expo.android.versionCode + "'",
  "versionName='" + expo.version + "'",
]) {
  if (!manifest.split('\n')[0].includes(value)) throw new Error('APK manifest mismatch for ' + value);
}
if (!manifest.includes("native-code: 'arm64-v8a'")) throw new Error('Expected an ARM64 APK.');
console.log('Verified APK package, version, ARM64 architecture and signing certificate.');
