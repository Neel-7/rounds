export type Mode = 'low' | 'high' | 'down' | 'wins';
export type End = 'limit' | 'rounds' | 'manual';
export type Rules = { mode: Mode; start: number; end: End; limit: number };
export type Game = Rules & {
  names: string[];
  rounds: number[][];
  finished: boolean;
  playoff: boolean;
  endedAt?: number;
  showPoints?: boolean;
};
export type Draft = {
  index: number;
  scores: number[];
  player: number;
};
export const presets: Record<Mode, Rules> = {
  low: { mode: 'low', start: 0, end: 'limit', limit: 100 },
  high: { mode: 'high', start: 0, end: 'limit', limit: 100 },
  down: { mode: 'down', start: 501, end: 'limit', limit: 0 },
  wins: { mode: 'wins', start: 0, end: 'limit', limit: 3 },
};
export const MAX_POINTS = 999999;
export const pad = (n: number) => String(n).padStart(2, '0');
export const signed = (n: number) => (n > 0 ? '+' + n : String(n));
export const bound = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function createGame(names: string[], rules: Rules): Game {
  return {
    ...rules,
    names: names.map((s, i) => s.trim() || 'Player ' + (i + 1)),
    rounds: [],
    finished: false,
    playoff: false,
  };
}
export function draftFor(game: Game, index = game.rounds.length): Draft {
  return { index, player: 0, scores: game.rounds[index]?.slice() ?? game.names.map(() => 0) };
}
export function totals(game: Game, exclude = -1) {
  const scores = game.names.map(() => game.start);
  game.rounds.forEach((row, i) => {
    if (i !== exclude)
      row.forEach((v, p) => {
        scores[p] = scores[p]! + v;
      });
  });
  return scores;
}
export function leaders(game: Game, scores = totals(game)) {
  const best = game.mode === 'low' || game.mode === 'down' ? Math.min(...scores) : Math.max(...scores);
  return scores.flatMap((score, i) => (score === best ? [i] : []));
}
export function automaticEnd(game: Game) {
  if (!game.rounds.length) return false;
  if (game.end === 'rounds') return game.rounds.length >= game.limit;
  if (game.end === 'manual') return false;
  return totals(game).some((n) => (game.mode === 'down' ? n <= game.limit : n >= game.limit));
}
export function saveRound(game: Game, draft: Draft): Game {
  if (
    draft.index > game.rounds.length ||
    draft.index < 0 ||
    draft.scores.length !== game.names.length ||
    !draft.scores.every((n) => Number.isInteger(n) && Math.abs(n) <= MAX_POINTS)
  )
    throw Error('Invalid round');
  if (
    game.mode === 'wins' &&
    (draft.scores.filter((n) => n === 1).length !== 1 || draft.scores.some((n) => n !== 0 && n !== 1))
  )
    throw Error('Choose a winner');
  const rounds = game.rounds.slice();
  rounds[draft.index] = draft.scores.slice();
  const next = { ...game, rounds };
  const added = draft.index === game.rounds.length;
  next.finished =
    automaticEnd(next) || (game.playoff && added) || (!added && game.end === 'manual' && game.finished);
  if (added) next.playoff = false;
  return next;
}
export function removeRound(game: Game, index: number) {
  const next = { ...game, rounds: game.rounds.filter((_, i) => i !== index), playoff: false };
  next.finished =
    automaticEnd(next) || (game.end === 'manual' && game.finished && next.rounds.length > 0);
  return next;
}
export function ruleLabel(game: Rules, showGoal = true) {
  const mode = { low: 'Lowest wins', high: 'Highest wins', down: 'Countdown', wins: 'Most wins' }[
    game.mode
  ];
  if (!showGoal) return mode;
  return (
    mode +
    ' · ' +
    (game.end === 'manual'
      ? 'Open'
      : game.end === 'rounds'
        ? game.limit + (game.limit === 1 ? ' round' : ' rounds')
        : game.limit)
  );
}

export function gameDate(g: Game) {
  return g.endedAt
    ? new Date(g.endedAt).toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';
}
export const roundCount = (g: Game) => g.rounds.length + (g.rounds.length === 1 ? ' round' : ' rounds');

export function historyRule(game: Game) {
  return ruleLabel(game, game.end !== 'rounds' || game.limit !== game.rounds.length);
}

export function rematch(game: Game) {
  const { mode, start, end, limit } = game;
  return createGame(game.names, { mode, start, end, limit });
}
export function stepScore(score: number, steps: number, unit: number, mode: Mode) {
  return bound(score + steps * unit * (mode === 'down' ? -1 : 1), -MAX_POINTS, MAX_POINTS);
}
