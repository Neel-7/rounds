# Rounds

[![Checks](https://github.com/Neel-7/rounds/actions/workflows/checks.yml/badge.svg)](https://github.com/Neel-7/rounds/actions/workflows/checks.yml)
[![Latest release](https://img.shields.io/github/v/release/Neel-7/rounds)](https://github.com/Neel-7/rounds/releases/latest)

**[Download the latest Android APK](https://github.com/Neel-7/rounds/releases/latest/download/Rounds.apk)** · [All releases](https://github.com/Neel-7/rounds/releases)

An offline scorekeeper for one shared phone. The dial, flip counters and keypad work with 2–20 players. The app uses Expo SDK 55 and TypeScript.

<p>
  <img src="docs/images/home.png" width="230" alt="Rounds Home with the mechanical player count dial">
  <img src="docs/images/tap.png" width="230" alt="Tap scoring with player meter pads">
  <img src="docs/images/history.png" width="230" alt="Game history with individual scorecards">
</p>

## Android installation

Download Rounds.apk from the latest release, open it on an ARM64 Android phone and allow installation from the browser when Android asks. You can disable that permission again after installation. Install future releases over the existing app to retain local data when the signing certificate matches.

**Still using a test APK from 1.0 through 1.4?** Keep it installed. Use the [one-time migration APK](https://github.com/Neel-7/rounds/releases/download/v1.5.0/Rounds-Migration-1.5.0-arm64.apk) and follow the [migration steps](#moving-from-an-early-android-test-build) before uninstalling.

Updates are downloaded and installed manually. Each release includes its changes, installation notes and SHA256SUMS.txt. The source ZIP is for development.

## Backup and restore

In Rounds 1.5 or later on Android, open **Settings → Backup & restore → Save backup**. Pick a folder such as Documents. Wait for **Backup saved and verified**. The file includes the current game, any pending round, archived games, saved groups and settings. During score entry, open **…** and tap the gear to reach Settings. Wins mode shows the gear directly.

Copy the JSON file to your new phone and choose **Restore from file**. Check the date and counts. **Replace & restore** replaces everything in Rounds on that phone. Save a backup of the destination first if it contains anything you want to keep. The file is unencrypted and includes names and scores, so keep it private. The web preview also supports backup downloads and file selection.

### Moving from an early Android test build

1. Install the [migration APK for test builds 1.0–1.4](https://github.com/Neel-7/rounds/releases/download/v1.5.0/Rounds-Migration-1.5.0-arm64.apk) as an update to your old copy. It uses the original test certificate. If Android refuses the update, stop and keep your old app.
2. Open **Settings → Backup & restore → Save backup**. Save in Documents and wait for **Backup saved and verified**. Reopen the file with **Restore from file**, verify the counts and tap **Cancel**. Keep another copy somewhere safe.
3. Only after checking your backup, uninstall the test copy. Uninstalling permanently removes its local data.
4. Install the [latest regular APK](https://github.com/Neel-7/rounds/releases/latest/download/Rounds.apk), open **Backup & restore** and restore the file.

If you installed the public release starting with 1.4.1, install the newer public APK over it. You can skip the migration APK and uninstall step.

## Repository guides

- [Contributing](CONTRIBUTING.md)
- [Architecture](docs/architecture.md)
- [Design guidelines](docs/design-guidelines.md)
- [Android builds and releases](docs/release-guide.md)
- [Dependency maintenance](docs/dependency-maintenance.md)

## Play

Turn the dial or use the keypad to choose a player count. Open **Set up game** to change rules and names. Use the keyboard’s Next key to move through the player names. Blank fields become numbered players. The arrow buttons change player order.

Use **Previous players** in setup to pick names from the current and earlier games. Select names in the order you want, then press **Add selected**. Blank spots fill first. The list expands up to 20 players. The **Groups** tab replaces the setup list with a previous group and keeps your selected scoring rules.

Choose **Saved groups → New group** on Home or **Save group** during setup or from a game in history. Give the group a unique name. Groups keep their player order and scoring rules on this device. Open **Saved groups** from Home and tap **Start** to play or **Edit** to change the name, players or rules. Deleting a group leaves current and past games intact.

In **Game history**, open a game and choose **Start rematch** to play again with the same players, starting scores and rules. **Reuse group** opens the players in their original order with your default scoring rules. If a new game would replace one with recorded rounds still in progress, **Save & start** first archives the current game.

- **Lowest** adds penalties. If anyone reaches the end score, the lowest total wins.
- **Highest** adds earned points. The highest total wins.
- **Down** subtracts positive entries from the starting score. Reaching or passing the target ends a score-limited game. The lowest total wins.
- **Wins** awards one point to the selected player per round.

Each mode also supports fixed rounds and manual endings. Use the scoreboard menu to finish early. Tied players share victory unless you choose an extra round for the group.

The first round opens with **Dial**. Use the **…** menu beside Cancel to change the input method. Rounds remembers your choice and keeps points already entered. Settings also lets you set the point increment, default rules, sound and motion.

- **Dial** and **Keypad** use one player at a time. Press **Next** or tap a name. Swipe the player strip for larger groups. The keypad enters exact values.
- **Tap** shows a meter pad for each player. Tap anywhere on a pad to advance one step or use the smaller reverse key to subtract a step. Hold a pad for the exact keypad. The orange scale fills over ten steps. You can keep scoring after it fills.
- **Swipe** moves a player card. Swipe right to advance one step or left to reverse, or tap the arrows on the card. A forward step subtracts points in countdown games. Select another player at the top or press **Next**.
- **Save round** counts unentered scores as zero. Entries accept signed integers up to six digits.

The scoreboard shows each player’s round scores as tiles with the latest one highlighted. Swipe a long score list to review earlier rounds. The game menu can hide these scores for one game. Settings controls the default. Open the clock button on the scoreboard to edit or remove a round.

**Game history** on the home screen and game menu lists games stored on this device. Rematches and new games preserve previous games with recorded rounds. Games replaced before finishing are marked as ended early. Open a scorecard and tap the trash icon to delete a single game. Confirming removes that game and its rounds from this device. Deleting the current game also ends play. Saved groups and exported files are unaffected. The app can import the game, pending round and preferences stored by the first release. Games previously overwritten by that release cannot be recovered. No account or server is needed for gameplay.

## Development

Use Node 24 and npm. The version is recorded in .nvmrc. The native directories are generated by Expo and excluded from version control.

```sh
nvm use
npm ci
npm run dev
```

Use `npm run android` for a local Android development build with a configured Android SDK and JDK 17. Use `npm run ios` on macOS with Xcode. Development builds connect to Metro. Use a release build for standalone offline play.

## Verification

```sh
npm run typecheck
npm test
npm run build:web
npm run test:browser:local
```

The browser runner builds a web preview, starts a temporary local server, executes the scenarios and closes the server. It requires Google Chrome. To test an existing preview server, set ROUNDS_URL and use npm run test:browser instead. Screenshots are written to the system temporary directory.

GitHub Actions runs type checks, logic tests, the web build and browser scenarios on main pushes and pull requests. Web previews and failure screenshots are retained for seven days. Version tags trigger a separate Android release workflow after these checks pass. It builds a signed ARM64 APK, verifies the package and signing certificate, and publishes the download with a checksum.

Run `npx expo export --platform android --output-dir dist/android` or the equivalent for iOS to check the native JavaScript bundles.

For device checks, try a fast dial rotation through the angle seam, rapid player changes, editing a round after reopening the app, sound and haptics, reduced motion and offline relaunch.

## Materials

The app bundles the dial layers, noise texture, cropped dial icons and synthesized key sound. Regenerate them with `node scripts/materials.mjs`. The typefaces are Inter, Barlow Condensed and IBM Plex Mono, bundled through the Expo Google Fonts packages.

## License

Rounds is available under the [MIT license](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for bundled font licenses and dependency attribution.
