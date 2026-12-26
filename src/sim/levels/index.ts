import type { LevelDef } from '../level.ts';
import { streets } from './streets.ts';
import { workhouse } from './workhouse.ts';

/** Every level, in the order they are played. */
export const LEVELS = { workhouse, streets } satisfies Record<string, LevelDef>;
export type LevelId = keyof typeof LEVELS;
