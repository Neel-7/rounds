import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initial, startSession, repository, withoutGame, type Snapshot } from './storage';
import { draftFor, saveRound, totals, type Game } from './game';

const repo = repository(AsyncStorage);
export type Screen =
  | 'home'
  | 'groups'
  | 'group'
  | 'setup'
  | 'board'
  | 'score'
  | 'history'
  | 'result'
  | 'settings'
  | 'games'
  | 'past';
type State = Snapshot & {
  screen: Screen;
  viewed?: Game;
  editing?: Snapshot['groups'][number];
  count: number;
  previous?: number[];
  ready: boolean;
  replacing: boolean;
  error: 'load' | 'save' | null;
  from: Screen;
  update: (changes: Partial<Omit<State, 'update'>>) => void;
};
export const useStore = create<State>((set) => ({
  ...initial,
  screen: 'home',
  count: 4,
  ready: false,
  replacing: false,
  error: null,
  from: 'home',
  update: (changes) => set(changes.screen ? { previous: undefined, ...changes } : changes),
}));
export const update = useStore.getState().update;
function session(state: Snapshot) {
  const screen: Screen = state.draft
    ? 'score'
    : state.game?.finished
      ? 'result'
      : state.game
        ? 'board'
        : 'home';
  return { ...state, screen, count: state.game?.names.length ?? 4 };
}
export async function restore() {
  try {
    const state = await repo.load();
    update({
      ...session(state),
      ready: true,
      error: null,
    });
  } catch {
    update({ error: 'load' });
  }
}
// Restore and deletion are explicit transactions. Keep the current screen and
// snapshot intact until the storage index has committed.
export async function replaceData(snapshot: Snapshot, deleting = false) {
  const state = useStore.getState();
  if (state.replacing) return;
  update({ replacing: true });
  try {
    await repo.save(snapshot);
    update({
      ...session(snapshot),
      ...(deleting && { screen: 'games' as const, count: state.count }),
      from: deleting && snapshot.game ? state.from : 'home',
      viewed: undefined,
      editing: undefined,
      error: null,
      replacing: false,
    });
  } catch (error) {
    update({ replacing: false });
    throw error;
  }
}
export function deleteGame(game: Game) {
  return replaceData(withoutGame(useStore.getState(), game), true);
}
export function persist() {
  if (useStore.getState().replacing) return;
  const { game, draft, settings, past, groups } = useStore.getState();
  repo
    .save({ game, draft, settings, past, groups })
    .then(() => {
      if (useStore.getState().error === 'save') update({ error: null });
    })
    .catch(() => update({ error: 'save' }));
}
useStore.subscribe((now, prev) => {
  if (
    prev.ready &&
    !prev.replacing &&
    (now.past !== prev.past ||
      now.groups !== prev.groups ||
      now.game !== prev.game ||
      now.draft !== prev.draft ||
      now.settings !== prev.settings)
  )
    persist();
});
export function startGame(game: Game) {
  update({
    ...startSession(useStore.getState(), game),
    screen: 'board',
    viewed: undefined,
    count: game.names.length,
  });
}
export function showGame(game: Game, previous?: number[]) {
  const current = useStore.getState().game;
  if (game.finished && (!current?.finished || current.playoff)) game = { ...game, endedAt: Date.now() };
  else if (!game.finished && game.endedAt) game = { ...game, endedAt: undefined };
  update({
    screen: game.finished ? 'result' : 'board',
    game,
    previous,
    draft: null,
    count: game.names.length,
  });
}
export function enter(game: Game, index?: number) {
  update({ screen: 'score', draft: draftFor(game, index) });
}
export function submit() {
  const { game, draft } = useStore.getState();
  if (!game || !draft) return;
  showGame(saveRound(game, draft), totals(game));
}
export function back() {
  const { screen, game, draft, from } = useStore.getState();
  if (useStore.getState().replacing) return true;
  switch (screen) {
    case 'home':
      return false;
    case 'group':
    case 'setup':
      update({
        screen: useStore.getState().viewed ? 'past' : screen === 'group' ? 'groups' : 'home',
        editing: undefined,
      });
      break;
    case 'past':
      update({ screen: 'games', viewed: undefined });
      break;
    case 'games':
    case 'settings':
      update({ screen: from });
      break;
    case 'score':
      update({
        screen:
          draft && game && draft.index < game.rounds.length
            ? 'history'
            : game?.playoff
              ? 'result'
              : 'board',
        game: game?.playoff ? { ...game, playoff: false } : game,
        draft: null,
      });
      break;
    case 'history':
      update({ screen: game?.finished ? 'result' : 'board' });
      break;
    default:
      update({ screen: 'home' });
  }
  return true;
}
