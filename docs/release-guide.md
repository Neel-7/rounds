# Release guide

## Stable releases

A stable version tag such as v1.4.1 starts .github/workflows/release.yml. The tag must match expo.version in app.json and point to a commit on main. The tagged commit must include docs/releases/v1.4.1.md.

The workflow runs type checks, logic tests, a web build and browser scenarios. It then builds an ARM64 Android APK, checks its package name, version and signing certificate, and publishes a GitHub Release with Rounds.apk and SHA256SUMS.txt.

Each release has the same download asset name. Share this permanent link.

https://github.com/Neel-7/rounds/releases/latest/download/Rounds.apk

Ordinary commits run checks and do not replace the stable APK. Users download updates manually. The latest link tracks the latest published stable release, not the latest untested commit.

## Signing secrets

Store the following repository secrets in GitHub Actions before publishing a tag.

| Name                     | Value                                   |
| ------------------------ | --------------------------------------- |
| ROUNDS_KEYSTORE_BASE64   | Base64 encoding of the signing keystore |
| ROUNDS_KEYSTORE_PASSWORD | Keystore password                       |
| ROUNDS_KEY_ALIAS         | Alias of the private signing key        |
| ROUNDS_KEY_PASSWORD      | Private key password                    |

Set the repository variable ROUNDS_SIGNING_SHA256 to the signing certificate's SHA-256 fingerprint, without separators. This fingerprint is public. Private keys and passwords are not.

The v1.4.1 public release certificate fingerprint is:

```text
359b203786ba20adfc467c104526bd9036d818a3dde3a2454c3e1618f592f54a
```

The release workflow decodes the keystore to the runner's temporary directory and deletes it after the build, including on a failed build. It never uploads the keystore as an artifact. The Expo plugin reads credentials from environment variables and blocks release builds when signing credentials are missing. Development debug builds still work.

Use a dedicated private signing key for public distribution. Keep a secure backup of the key and passwords outside GitHub and source control. Never commit signing credentials or print them in logs.

## Existing test installs

The APKs distributed before this release setup used the original local debug certificate. An APK signed with a different certificate cannot normally update an existing copy with the same package name. Never tell users to uninstall without explaining that their local game data can be lost.

Public releases start at v1.4.1 with a dedicated signing key. They cannot update the older debug-signed test APKs. Version 1.5 adds export and restore. The [v1.5.0 release](https://github.com/Neel-7/rounds/releases/tag/v1.5.0) includes a one-time migration APK and its separate SHA-256 checksum for users on test versions 1.0–1.4. Keep the migration download pinned to that release so it remains available after future updates. See the [migration steps](../README.md#moving-from-an-early-android-test-build).

The migration APK was signed locally with the original test certificate and uploaded separately from the regular release workflow. Its certificate SHA-256 fingerprint is `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`. Keep the test key separate from the release signing secrets. Only the regular release key signs `Rounds.apk`.

The maintainer's local private backup is in the ignored .release-secrets directory. signing.json contains the key passwords and path. Keep an encrypted copy outside this checkout. This backup must never be included in a commit, release asset, screenshot or log.

## Preparing a version

1. Update expo.version and increase android.versionCode in app.json for every new installable Android update.
2. Add release notes under docs/releases/vX.Y.Z.md, including device compatibility, known issues and any signing or storage changes.
3. Run the applicable checks in CONTRIBUTING.md. Test the APK on an Android device before distributing broadly.
4. Commit the complete change and push main. Create the matching version tag only when ready.

```sh
git tag vX.Y.Z
git push origin vX.Y.Z
```

The workflow creates a draft, uploads the verified APK and checksum, then publishes it. An existing release is not overwritten. If uploading a draft fails, review that draft before retrying. A published version should be fixed through a new version and tag.

To retry a workflow after fixing external configuration such as missing secrets, use GitHub Actions and rerun the failed jobs. Workflow dispatch is supported when run against the existing version tag, and is rejected when run against a branch.

## Local Android build

Install Node 24, Android SDK and JDK 17. Configure ANDROID_HOME for your machine and provide the four ROUNDS signing environment variables. ROUNDS_KEYSTORE_PATH is the absolute path to the keystore, not base64 content.

```sh
npm ci
npx expo prebuild --platform android --no-install
cd android
NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The APK is written under android/app/build/outputs/apk/release/. Verify it with scripts/verify-apk.mjs using ROUNDS_BUILD_TOOLS and ROUNDS_SIGNING_SHA256. Build outputs and signing keys remain ignored by Git.

The current app identifier is app.roundsdial.mobile. The Play Store icon is assets/play-store.png. For Play Store distribution, configure Play App Signing and publish an AAB rather than the GitHub APK. Review current Play policies before submission.
