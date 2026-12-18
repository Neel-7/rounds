import type { SavedGroup } from './groups';
import type { Draft, Game, Mode } from './game';

export type InputMode = 'dial' | 'tap' | 'swipe' | 'keypad';
export type Settings = {
  haptics: boolean;
  sound: boolean;
  reduced: boolean;
  input: InputMode;
  step: number;
  defaultMode: Mode;
  showRounds: boolean;
  highlight: boolean;
};
export type PastGame = { id: string; game: Game };
export type Snapshot = {
  game: Game | null;
  draft: Draft | null;
  settings: Settings;
  past: PastGame[];
  groups: SavedGroup[];
};
export const initial: Snapshot = {
  game: null,
  draft: null,
  past: [],
  groups: [],
  settings: {
    haptics: true,
    sound: false,
    reduced: false,
    input: 'dial',
    step: 1,
    defaultMode: 'low',
    showRounds: true,
    highlight: true,
  },
};
const key = 'rounds.v1';
const archiveKey = (id: string) => 'rounds.game.' + id;
type Storage = {
  getItem(k: string): Promise<string | null>;
  setItem(k: string, v: string): Promise<unknown>;
};

// The current game remains editable until it is replaced. A rematch uses
// the same path as a new game, so finishing or editing never creates copies.
export function startSession(
  { game, past }: Pick<Snapshot, 'game' | 'past'>,
  next: Game,
  now = Date.now(),
) {
  if (game?.rounds.length) {
    const id = now + '-' + past.length;
    const saved = game.finished ? game : { ...game, endedAt: now };
    past = [{ id, game: saved }, ...past];
  }
  return { game: next, past, draft: null };
}
export function repository(storage: Storage) {
  let pending: Snapshot | undefined;
  let writing: Promise<void> | undefined;
  const written = new Set<string>();
  // Archive large score tables separately. Write the record before its
  // index so an interrupted save leaves the previous session recoverable.
  async function flush() {
    try {
      while (pending) {
        const state = pending;
        pending = undefined;
        for (const item of state.past) {
          if (written.has(item.id)) continue;
          await storage.setItem(archiveKey(item.id), JSON.stringify(item.game));
          written.add(item.id);
        }
        await storage.setItem(
          key,
          JSON.stringify({ ...state, past: state.past.map((item) => item.id) }),
        );
      }
    } finally {
      writing = undefined;
    }
  }
  return {
    async load(): Promise<Snapshot> {
      const text = await storage.getItem(key);
      if (!text) return initial;
      const state: Omit<Snapshot, 'past'> & { past?: string[] } = JSON.parse(text);
      if (
        !state.settings ||
        (state.game && (!Array.isArray(state.game.names) || !Array.isArray(state.game.rounds))) ||
        (state.draft && (!state.game || state.draft.scores.length !== state.game.names.length))
      )
        throw Error('Unable to read session');
      const past = await Promise.all(
        (state.past ?? []).map(async (id) => {
          const raw = await storage.getItem(archiveKey(id));
          if (!raw) throw Error('Missing game');
          const game: Game = JSON.parse(raw);
          written.add(id);
          return { id, game };
        }),
      );
      return {
        ...state,
        groups: state.groups ?? [],
        past,
        settings: { ...initial.settings, ...state.settings },
      };
    },
    save(state: Snapshot) {
      pending = state;
      return (writing ??= flush());
    },
  };
}
