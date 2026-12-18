import type { Game } from './game';
import type { PastGame } from './storage';

export const MAX_PLAYERS = 20;
export const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

// Older games stored the generated labels alongside real names.
export function editableNames(game: Game) {
  return game.names.map((name, i) => (name === 'Player ' + (i + 1) ? '' : name.trim()));
}

export function previousPlayers(current: Game | null, history: PastGame[]) {
  const players = new Map<string, string>();
  const groups = new Map<string, string[]>();
  function collect(game: Game) {
    const names = editableNames(game);
    if (!names.some(Boolean)) return;
    for (const name of names) {
      const key = nameKey(name);
      if (key && !players.has(key)) players.set(key, name);
    }
    // Keep different player orders available, but collapse repeated rematches.
    const key = JSON.stringify(names.map(nameKey));
    if (!groups.has(key)) groups.set(key, names);
  }
  if (current) collect(current);
  for (const { game } of history) collect(game);
  return { players: [...players.values()], groups: [...groups.values()] };
}

export function fillPlayers(names: string[], selected: string[]) {
  const next = names.slice();
  const used = new Set(names.map(nameKey));
  for (const name of selected) {
    const key = nameKey(name);
    if (!key || used.has(key)) continue;
    const empty = next.findIndex((slot) => !slot.trim());
    if (empty >= 0) next[empty] = name;
    else if (next.length < MAX_PLAYERS) next.push(name);
    else break;
    used.add(key);
  }
  return next;
}
