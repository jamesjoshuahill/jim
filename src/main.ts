import Phaser from 'phaser';
import { DETAIL } from './art/shapes.ts';
import { BedtimeScene } from './scenes/BedtimeScene.ts';
import { BootScene } from './scenes/BootScene.ts';
import { ChimneyScene } from './scenes/ChimneyScene.ts';
import { FinaleScene } from './scenes/FinaleScene.ts';
import { HudScene } from './scenes/HudScene.ts';
import { MouseScene } from './scenes/MouseScene.ts';
import { PlayScene } from './scenes/PlayScene.ts';
import { ShopScene } from './scenes/ShopScene.ts';
import { SupperScene } from './scenes/SupperScene.ts';
import { TableScene } from './scenes/TableScene.ts';
import { TitleScene } from './scenes/TitleScene.ts';
import { TrayScene } from './scenes/TrayScene.ts';
import { WardrobeScene } from './scenes/WardrobeScene.ts';
import { VIEW } from './scenes/ui.ts';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW.width * DETAIL,
  height: VIEW.height * DETAIL,
  backgroundColor: '#14121c',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  audio: { noAudio: true }, // sound.ts makes its own
  scene: [BootScene, TitleScene, PlayScene, HudScene, FinaleScene, ChimneyScene, SupperScene, TableScene, TrayScene, WardrobeScene, ShopScene, MouseScene, BedtimeScene],
});

// Lets a browser console (or an automated check) look inside the running game.
if (import.meta.env.DEV) Object.assign(window, { jim: game });
