# Architecture

Rounds is an offline scorekeeper built with Expo SDK 55, React Native, React 19 and TypeScript. One phone holds the players, scores and game history. Gameplay does not use a backend.

## Source layout

| Location                              | Responsibility                                                      |
| ------------------------------------- | ------------------------------------------------------------------- |
| app/_layout.tsx                       | Gesture, keyboard and safe-area providers                           |
| app/index.tsx                         | Font loading, audio feedback, responsive shell and screen selection |
| src/store.ts                          | Zustand state, navigation, persistence triggers and session actions |
| src/storage.ts                        | AsyncStorage repository, defaults and game archives                 |
| src/game.ts                           | Pure scoring, round editing, game completion and rematches          |
| src/groups.ts and src/players.ts      | Named groups and reusable player selection                          |
| src/Setup.tsx and src/SavedGroups.tsx | Setup, settings, Home and group management                          |
| src/Board.tsx and src/Games.tsx       | Scoreboard, results and game history                                |
| src/Entry.tsx                         | Pending round and choice of scoring input                           |
| src/Dial.tsx                          | Dial gestures and keypad                                            |
| src/QuickScores.tsx                   | Tap meter pads and swipe cards                                      |
| src/ui.tsx                            | Shared controls, typography, palette and flip counters              |
| scripts/materials.mjs                 | Deterministic bundled textures, sound and app icons                 |
| tests/                                | Pure logic tests and Chrome interaction scenarios                   |

## State and navigation

The Zustand store selects the screen rendered inside the shared app shell. Screens are not separate web URLs. A game and its pending draft survive app restarts. Header actions and Android Back use the navigation helpers in store.ts.

Input mode and point increment are user preferences. Switching input methods preserves the pending round. Wins games use a winner picker.

## Persistence

AsyncStorage keeps the current snapshot at `rounds.v1`. It contains the current game, draft, settings, saved groups and an index of past games. Archives live in separate `rounds.game.<id>` records. The repository writes archive records before updating the index.

Defaults are merged when loading older settings. Missing history or groups from older installs become empty arrays. Storage errors are shown in the app. The UI does not silently clear saved data on a load failure.

Starting a replacement game archives the previous game if it has recorded rounds. An unfinished game is retained as ended early. Rematches copy players and rules and start with fresh scores. Editing or deleting a saved group does not change earlier results.

## Backups and deletion

The backup panel uses a versioned JSON file with an export timestamp. The parser in `src/backup.ts` validates the game rules, round dimensions and values, drafts, named groups and settings before offering a restore. It rejects files over 8 MiB and checks individual records for Android storage limits. Each import gets fresh local archive IDs. The store keeps the previous screen and data until the new index has been written. Deleting a game uses this same path. Removed archive records are cleaned up after the index changes.

The local Expo module in `modules/rounds-documents` opens Android’s create and open document pickers. Only the selected file is accessed. The module reads back the exported bytes before confirming success. The web adapter uses downloads and a local file input. Backups contain unencrypted player data. No upload or account is involved.

## Scoring

Pure functions in game.ts implement lowest, highest, countdown and wins rules. Games may finish at a score, after a round count or manually. Round entries are signed integers limited to six digits. Totals may exceed this per-round limit.

The dial computes bounded values for every sample on the UI thread. A single pending preview and a 60 ms interval limit JavaScript work during a spin. Gesture finalization sends the last absolute value. A rapid sequence of changes skips overlapping flip animations.

Tap and swipe express changes as steps. Countdown converts a forward step into a deduction. Keep these semantics in game logic so all input modes agree.

## Native projects

Expo generates android/ and ios/ from app.json and installed config plugins. Both folders are ignored. Express lasting native configuration through app.json or a config plugin. Local build output and machine-specific SDK paths do not belong in source control.

The release signing config is generated by plugins/withReleaseSigning.cjs. It reads credentials from environment variables and blocks unsigned release builds. Android signing credentials require a separate secure backup. They cannot be recovered from this repository. See the release guide before regenerating native projects or distributing an update.
