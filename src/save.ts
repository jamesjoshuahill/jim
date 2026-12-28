import { type HouseState, NEW_SERVANT, readState } from './sim/house.ts';
import { LEVELS, type LevelId } from './sim/levels/index.ts';

const OPEN = 'jim.open';
const HOUSE = 'jim.house';
/** What these were called when the game was called Oliver. Read, never written, so nobody loses their progress. */
const OLD_NAMES: Record<string, string> = { [OPEN]: 'oliver.open', [HOUSE]: 'oliver.house' };

// Remembered here too, in case the browser will not let us keep anything.
const open = new Set<LevelId>(['workhouse']);
let service: HouseState | null = null;

function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? localStorage.getItem(OLD_NAMES[key]!) ?? 'null');
  } catch {
    // Storage is blocked or full of nonsense: play on without it.
    return null;
  }
}

function keep(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // As above.
  }
}

/** The levels the player has got to, in order. The first is always open. */
export function openLevels(): LevelId[] {
  const saved = load(OPEN);
  if (Array.isArray(saved)) for (const id of Object.keys(LEVELS) as LevelId[]) if (saved.includes(id)) open.add(id);
  return (Object.keys(LEVELS) as LevelId[]).filter((id) => open.has(id));
}

export function openLevel(id: LevelId): void {
  open.add(id);
  keep(OPEN, openLevels());
}

/** How far Jim has got in service at Larkspur House. */
export function houseState(): HouseState {
  // What happened on this visit comes first, as the browser may have refused to keep it.
  return service ?? readState(load(HOUSE), LEVELS.house.house) ?? NEW_SERVANT;
}

export function saveHouse(state: HouseState): void {
  service = state;
  keep(HOUSE, state);
}
