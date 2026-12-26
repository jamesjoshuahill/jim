import { LEVELS, type LevelId } from './sim/levels/index.ts';

const KEY = 'oliver.open';

/** Remembered here too, in case the browser will not let us keep anything. */
const open = new Set<LevelId>(['workhouse']);

/** The levels the player has got to, in order. The first is always open. */
export function openLevels(): LevelId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(saved)) for (const id of Object.keys(LEVELS) as LevelId[]) if (saved.includes(id)) open.add(id);
  } catch {
    // Storage is blocked or full of nonsense: play on without it.
  }
  return (Object.keys(LEVELS) as LevelId[]).filter((id) => open.has(id));
}

export function openLevel(id: LevelId): void {
  open.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify(openLevels()));
  } catch {
    // As above.
  }
}
