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

## Scoring

Pure functions in game.ts implement lowest, highest, countdown and wins rules. Games may finish at a score, after a round count or manually. Round entries are signed integers limited to six digits. Totals may exceed this per-round limit.

Tap and swipe express changes as steps. Countdown converts a forward step into a deduction. Keep these semantics in game logic so all input modes agree.

## Native projects

Expo generates android/ and ios/ from app.json and installed config plugins. Both folders are ignored. Express lasting native configuration through app.json or a config plugin. Local build output and machine-specific SDK paths do not belong in source control.

Android signing credentials require a separate secure backup. They cannot be recovered from this repository. See the release guide before regenerating native projects or distributing an update.
