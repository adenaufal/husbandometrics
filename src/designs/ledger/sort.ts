import type { BoardMovement } from '../../lib/board';
import { Character, METRIC_SOURCES, type MetricSourceId } from '../../types';

export type SortKey =
  | 'rank'
  | 'lw'
  | 'name'
  | 'type'
  | MetricSourceId
  | 'coverage'
  | 'delta'
  | 'score';

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  key: SortKey;
  direction: SortDirection;
}

export const DEFAULT_SORT: SortState = { key: 'rank', direction: 'asc' };

/** Ranks and names read best ascending; measured quantities, largest first. */
export const firstDirection = (key: SortKey): SortDirection =>
  key === 'rank' || key === 'lw' || key === 'name' || key === 'type' ? 'asc' : 'desc';

const isSource = (key: SortKey): key is MetricSourceId =>
  (METRIC_SOURCES as readonly string[]).includes(key);

/**
 * Sorts a copy of the list. A missing value - a source that did not measure
 * someone, a character absent from last week's board - always sorts last, in
 * either direction: "not measured" is not the smallest number.
 *
 * A source column sorts by its raw count. The score is monotonic in the count
 * for a fixed peak, so the order is the same either way.
 */
export const sortCharacters = (
  characters: Character[],
  sort: SortState,
  movement: BoardMovement,
  scoreFor: (character: Character) => number,
) => {
  if (sort.key === 'rank' && sort.direction === 'asc') return characters;

  const valueOf = (character: Character): number | string | null => {
    const { key } = sort;
    if (isSource(key)) return character.counts?.[key] ?? null;
    switch (key) {
      case 'rank':
        return character.rank;
      case 'lw':
        return movement.byId.get(character.id)?.previousRank ?? null;
      case 'name':
        return character.name;
      case 'type':
        return character.source_type;
      case 'coverage':
        return character.measured_sources.length;
      case 'delta':
        return movement.byId.get(character.id)?.delta ?? null;
      case 'score':
        return scoreFor(character);
      default:
        return null;
    }
  };

  const sign = sort.direction === 'asc' ? 1 : -1;

  return [...characters].sort((a, b) => {
    const left = valueOf(a);
    const right = valueOf(b);
    if (left === null && right === null) return a.rank - b.rank;
    if (left === null) return 1;
    if (right === null) return -1;
    const compared =
      typeof left === 'string' && typeof right === 'string'
        ? left.localeCompare(right, 'en')
        : (left as number) - (right as number);
    return compared * sign || a.rank - b.rank;
  });
};
