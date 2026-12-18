# Release guide

## Version and validation

Update expo.version and android.versionCode in app.json. Increase versionCode for every Android update. The current baseline is version 1.4.0 with versionCode 6.

Run the checks documented in CONTRIBUTING.md and verify the app on an Android device before distributing broadly. Check offline launch, restoration of a pending round, saved groups, history, keyboard navigation, sound, haptics and reduced motion.

## Signing continuity

Existing local APKs were signed with the original Android debug certificate. To install an update over those APKs, use the exact same signing key and package identifier `app.roundsdial.mobile`.

Securely back up the original keystore and its credentials separately before replacing the local native project. Do not commit or upload private keys. A freshly generated debug key on another machine may not match the original. Do not run prebuild with --clean on the original checkout before preserving its signing setup.

A fresh build from this repository is suitable for development. Matching updates to existing installs additionally require the preserved signing credentials. Set up a release signing configuration and Play App Signing deliberately before Play Store distribution. The project does not currently include an automated signed release workflow.

## Local Android build

Install Android SDK and JDK 17 and configure ANDROID_HOME for your machine.

```sh
npm ci
npx expo prebuild --platform android --no-install
cd android
NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The APK is written under android/app/build/outputs/apk/release/. Inspect the generated signing configuration before distributing it. For a store bundle, configure release signing and use `:app:bundleRelease`.

## Distribution

Create a version tag only after verification. Upload the APK and release notes as GitHub Release assets. Use an AAB for the Play Store. Keep all generated outputs outside source history.

The 512 × 512 icon is assets/play-store.png. Regenerate bundled materials with `node scripts/materials.mjs`. Keep the Android adaptive icon and the in-app badge in sync with the approved design.

GitHub Actions runs tests and builds a web preview. It neither publishes the app nor signs Android packages. Preview artifacts and browser failure screenshots are retained for seven days.
