import type Phaser from 'phaser';
import { houseState } from '../save.ts';
import type { LevelId } from '../sim/levels/index.ts';

/** Off to a level. If Mr Larkspur is waiting by the study fire, the house begins there. */
export function enterLevel(scene: Phaser.Scene, level: LevelId): void {
  if (level === 'house' && houseState().party === 'invited') scene.scene.start('finale');
  else scene.scene.start('play', { level });
}
