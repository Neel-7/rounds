import { MAX_POINTS, type Game, type Rules, type Draft } from './game';
import { MAX_PLAYERS, nameKey } from './players';
import { sessionText, type Settings, type Snapshot } from './storage';

export const MAX_BACKUP_BYTES = 8 * 1024 * 1024;
// Leave headroom for keys and row metadata in Android's SQLite cursor.
const MAX_ROW_BYTES = 2_000_000;
const modes = ['low', 'high', 'down', 'wins'];
const validScore = (n: number) => Number.isInteger(n) && Math.abs(n) <= MAX_POINTS;
const validTime = (n: number) => Number.isInteger(n) && n > 0 && n <= 8640000000000000;

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Invalid Rounds backup');
}

function readRules({ start, limit, end, mode }: Rules): Rules {
  check(validScore(start) && validScore(limit) && limit >= 0 && modes.includes(mode));
  check(
    end === 'manual' ||
      (end === 'rounds' && limit > 0) ||
      (end === 'limit' && (mode === 'down' ? limit < start : limit > start)),
  );
  return { start, limit, end, mode };
}

function readNames(names: string[], optional = false) {
  check(Array.isArray(names) && names.length >= 2 && names.length <= MAX_PLAYERS);
  check(names.every((n) => typeof n === 'string' && n.length <= 30 && (optional || n.trim())));
  return names;
}

function checkScores(scores: number[], game: Game, draft = false) {
  check(Array.isArray(scores) && scores.length === game.names.length && scores.every(validScore));
  if (game.mode === 'wins') {
    check(scores.every((n) => n === 0 || n === 1));
    const wins = scores.filter((n) => n === 1).length;
    check(wins === 1 || (draft && wins === 0));
  }
}

function readGame(game: Game): Game {
  const { names, rounds, finished, playoff, endedAt, showPoints } = game;
  readNames(names);
  check(typeof finished === 'boolean' && typeof playoff === 'boolean');
  check(endedAt === undefined || validTime(endedAt));
  check(showPoints === undefined || typeof showPoints === 'boolean');
  check(Array.isArray(rounds));
  for (const row of rounds) checkScores(row, game);
  return {
    ...readRules(game),
    names,
    rounds,
    finished,
    playoff,
    ...(endedAt !== undefined && { endedAt }),
    ...(showPoints !== undefined && { showPoints }),
  };
}

function readDraft({ index, scores, player }: Draft, game: Game | null) {
  check(game && Number.isInteger(index) && index >= 0 && index <= game.rounds.length);
  check(Number.isInteger(player) && player >= 0 && player < game.names.length);
  checkScores(scores, game, true);
  return { index, scores, player };
}

function readSettings(settings: Settings): Settings {
  const { haptics, sound, reduced, input, step, defaultMode, showRounds, highlight } = settings;
  check([haptics, sound, reduced, showRounds, highlight].every((v) => typeof v === 'boolean'));
  check(['dial', 'keypad', 'tap', 'swipe'].includes(input));
  check([1, 2, 5, 10].includes(step) && modes.includes(defaultMode));
  return { haptics, sound, reduced, input, step, defaultMode, showRounds, highlight };
}

// File contents never control storage keys or navigation. Stage imported games
// under fresh IDs so a failed write cannot change the live archive.
export function parseBackup(text: string, existing: Snapshot['past'] = []) {
  const encoder = new TextEncoder();
  check(text.length <= MAX_BACKUP_BYTES && encoder.encode(text).length <= MAX_BACKUP_BYTES);
  const file = JSON.parse(text);
  check(file?.format === 'rounds' && file.version === 1 && validTime(file.created));
  const game = file.game === null ? null : readGame(file.game);
  const draft = file.draft === null ? null : readDraft(file.draft, game);
  const settings = readSettings(file.settings);
  check(Array.isArray(file.groups) && Array.isArray(file.past));
  const groupNames = new Set<string>();
  const groups = file.groups.map(({ name, names, rules }: Snapshot['groups'][number]) => {
    check(
      typeof name === 'string' && name.length <= 36 && nameKey(name) && !groupNames.has(nameKey(name)),
    );
    groupNames.add(nameKey(name));
    return { name, names: readNames(names, true), rules: readRules(rules) };
  });
  const taken = new Set(existing.map((item) => item.id));
  let id = 0;
  const past = file.past.map((entry: Game) => {
    while (taken.has('import-' + id)) id++;
    const archived = readGame(entry);
    check(encoder.encode(JSON.stringify(archived)).length <= MAX_ROW_BYTES);
    return { id: 'import-' + id++, game: archived };
  });
  const snapshot: Snapshot = { game, draft, settings, groups, past };
  check(encoder.encode(sessionText(snapshot)).length <= MAX_ROW_BYTES);
  return { created: file.created as number, snapshot };
}

export function makeBackup({ game, draft, settings, groups, past }: Snapshot) {
  const text = JSON.stringify({
    format: 'rounds',
    version: 1,
    created: Date.now(),
    game,
    draft,
    settings,
    groups,
    past: past.map((item) => item.game),
  });
  // Never recommend uninstalling based on a file this app cannot import.
  parseBackup(text);
  return text;
}
