# Design guidelines

Rounds uses the appearance of a mechanical scorekeeping instrument. Its materials are warm graphite, lightly textured stone and orange controls. Keep the interface readable during play.

## Visual language

| Token              | Value                     |
| ------------------ | ------------------------- |
| Ink                | #171715                   |
| Shell              | #e2dfd8                   |
| Orange             | #ff5b0a                   |
| Ivory              | #fff9e9                   |
| Display and labels | Inter, bundled            |
| Technical labels   | IBM Plex Mono, bundled    |
| Counter numerals   | Barlow Condensed, bundled |

Use the shared components in src/ui.tsx. Text needs hierarchy through size and weight. Give player names and scores priority over instructions. Use dividers when they help track rows. Keep decorative details away from text.

## Dial and input modes

The main dial is the established reference for texture, lighting and depth. Preserve its finger rest, knurled edge, tick marks, proportions and gesture behavior unless the proposed change specifically concerns the dial.

The icon uses a close crop of that dial against orange, with a cream index mark. Android adaptive artwork extends beyond the mask. Keep the large dial and app icon as separate assets.

Tap uses graphite meter pads. The entire pad adds one configured step. A separate reverse key undoes one step. Holding a pad opens the keypad. Orange marks fill over ten steps and remain full for larger values. The numeric score is authoritative. The meter is a visual cue, not a game completion indicator.

Swipe uses a player card that follows horizontal movement and returns on a spring. Dial and keypad handle one player at a time. Scoring method selection belongs in the ellipsis menu, with the user's choice persisted.

## Motion and accessibility

Use short press feedback, score pulses and restrained spring motion. Prefer transforms and opacity. Respect both the operating system and app reduced-motion preferences. Sound remains optional.

Keep touch targets at least 44 logical pixels when space permits. Provide accessible control names and preserve non-gesture ways to adjust scores. Never rely on color alone to communicate the score or selected state.

Check small phones around 320 × 568, common phones around 390 × 844 and larger layouts. Verify long names, large totals, negative scores and a scrollable 20-player game. Keep save actions reachable.

## Product wording

Use Players, Saved groups, Round history and Game history consistently. Keep versions out of the UI. Home contains a Saved groups link. Group management belongs on its own screen. Avoid adding group cards back to Home.
