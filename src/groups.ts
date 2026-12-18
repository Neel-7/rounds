import type { Rules } from './game';
import { nameKey } from './players';

export type SavedGroup = {
  name: string;
  names: string[];
  rules: Rules;
};

// Group names are unique. Editing a group replaces its entry without
// changing the order or touching any games played with these players.
export function groupNameError(groups: SavedGroup[], name: string, editing?: SavedGroup) {
  if (!nameKey(name)) return 'Enter a group name.';
  if (groups.some((g) => g !== editing && nameKey(g.name) === nameKey(name)))
    return 'That name is taken. Try another.';
}

export function saveGroup(
  groups: SavedGroup[],
  name: string,
  names: string[],
  rules: Rules,
  editing?: SavedGroup,
) {
  const error = groupNameError(groups, name, editing);
  if (error) throw Error(error);
  const { mode, start, end, limit } = rules;
  const group = {
    name: name.trim(),
    names: names.map((n) => n.trim()),
    rules: { mode, start, end, limit },
  };
  return editing ? groups.map((g) => (g === editing ? group : g)) : [group, ...groups];
}
