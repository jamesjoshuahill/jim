import Phaser from 'phaser';
import { TILE } from '../art/shapes.ts';
import { objective, rankFor } from '../sim/story.ts';
import type { GameEvent, Interaction } from '../sim/world.ts';
import type { PlayScene } from './PlayScene.ts';
import { DARK, GOLD, VIEW, fitCamera, label, panel } from './ui.ts';

/** Everything pinned to the screen: goal, pockets, prompts and the big messages. */
export class HudScene extends Phaser.Scene {
  private play!: PlayScene;
  private goal!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Text;
  private arrow!: Phaser.GameObjects.Triangle;
  private pockets: Phaser.GameObjects.Image[] = [];
  private pocketNote!: Phaser.GameObjects.Text;
  private pocketsShown = '';
  private overlay: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('hud');
  }

  init(data: { play: PlayScene }): void {
    this.play = data.play;
  }

  create(): void {
    fitCamera(this);
    this.overlay = null;
    this.pockets = [];
    this.pocketsShown = '-';
    panel(this, 16, 14, 560, 48);
    this.goal = label(this, 34, 26, '', 21);
    panel(this, VIEW.width - 356, 14, 340, 48);
    this.pocketNote = label(this, VIEW.width - 340, 26, '', 20);
    label(this, VIEW.width / 2, VIEW.height - 16,
      'Move: arrows / WASD    Run: Shift    Use: Space    Throw food: Q    Raspberry: F    Pause: P', 17,
      { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1).setAlpha(0.85);
    this.prompt = label(this, VIEW.width / 2, VIEW.height - 74, '', 25,
      { color: DARK, backgroundColor: GOLD, padding: { x: 16, y: 8 }, fontStyle: 'bold' }).setOrigin(0.5);
    this.arrow = this.add.triangle(0, 0, 0, 0, 0, 16, 17, 8, 0xdcb765, 0.9).setStrokeStyle(1.5, 0x241c1c);

    const { events } = this.game;
    events.on('sim', this.onSim, this);
    events.on('paused', this.onPause, this);
    events.on('muted', this.onMute, this);
    this.events.once('shutdown', () => {
      events.off('sim', this.onSim, this);
      events.off('paused', this.onPause, this);
      events.off('muted', this.onMute, this);
    });
  }

  override update(): void {
    const { world } = this.play;
    const { player } = world;
    const goal = objective(world);
    this.goal.setText(goal.text);

    const action = world.phase === 'playing' ? world.interaction() : null;
    this.prompt.setVisible(!!action && !this.overlay).setText(action ? promptFor(action, player.hasKey, player.food.at(-1)) : '');

    // An arrow orbiting the player, pointing at the goal.
    const camera = this.play.cameras.main;
    const x = player.pos.x * TILE - camera.worldView.x;
    const y = player.pos.y * TILE - camera.worldView.y - 34;
    const angle = Math.atan2(goal.at.y - player.pos.y, goal.at.x - player.pos.x);
    const far = Math.hypot(goal.at.x - player.pos.x, goal.at.y - player.pos.y) > 2.5;
    this.arrow.setVisible(far && world.phase === 'playing')
      .setPosition(x + Math.cos(angle) * 72, y + Math.sin(angle) * 72).setRotation(angle);

    const carried = [...(player.hasKey ? ['key'] : []), ...player.food];
    if (carried.join() !== this.pocketsShown) {
      this.pocketsShown = carried.join();
      for (const pic of this.pockets) pic.destroy();
      this.pockets = carried.map((name, i) => this.add.image(VIEW.width - 238 + i * 42, 38, name).setScale(1 / 3));
      this.pocketNote.setText(carried.length ? 'Pockets:' : 'Pockets: just fluff');
    }
  }

  private onSim(event: GameEvent): void {
    if (event.type === 'caught') {
      this.showOverlay('CAUGHT!', `“${event.line}”\n${event.guard.def.name}`,
        this.play.world.outside ? 'Marched back to the gate...' : 'Marched back to bed...');
    } else if (event.type === 'respawned') {
      this.clearOverlay();
    } else if (event.type === 'won') {
      this.showWin();
    }
  }

  private onPause(): void {
    this.showOverlay('Paused', 'Even rascals need a rest.', 'Press P to carry on');
    const resume = (): void => {
      this.input.keyboard!.off('keydown-P', resume);
      this.input.keyboard!.off('keydown-ESC', resume);
      this.clearOverlay();
      // Otherwise the key that resumed the game would pause it again at once.
      this.play.input.keyboard!.resetKeys();
      this.scene.resume('play');
    };
    // Wait for the key press that paused the game to pass.
    this.time.delayedCall(50, () => {
      this.input.keyboard!.on('keydown-P', resume);
      this.input.keyboard!.on('keydown-ESC', resume);
    });
  }

  private onMute(muted: boolean): void {
    const note = label(this, VIEW.width / 2, 90, muted ? 'Sound off' : 'Sound on', 24, { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5);
    this.tweens.add({ targets: note, alpha: 0, delay: 600, duration: 400, onComplete: () => note.destroy() });
  }

  private showWin(): void {
    const { time, timesCaught, player } = this.play.world;
    const minutes = Math.floor(time / 60);
    const seconds = String(Math.floor(time % 60)).padStart(2, '0');
    const caught = timesCaught === 0 ? 'Never caught' : `Caught ${timesCaught} time${timesCaught === 1 ? '' : 's'}`;
    this.showOverlay('FREE!',
      `You melt into the foggy alley with all of London ahead of you.\n\n${caught}   •   Out in ${minutes}:${seconds}   •   Suppers kept: ${player.food.length}\n\nThey'll call you: ${rankFor(timesCaught, player.food.length)}`,
      'Press Enter to escape all over again');
    this.input.keyboard!.once('keydown-ENTER', () => {
      this.scene.stop();
      this.scene.start('play');
    });
  }

  private showOverlay(title: string, body: string, foot: string): void {
    this.clearOverlay();
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    const text = label(this, cx, cy - 60, body, 25, { align: 'center', wordWrap: { width: 760 }, lineSpacing: 6 }).setOrigin(0.5, 0);
    const h = text.height + 240;
    const top = cy - 170;
    this.overlay = this.add.container(0, 0, [
      this.add.rectangle(cx, cy, VIEW.width, VIEW.height, 0x0d0a14, 0.6),
      panel(this, cx - 410, top, 820, h, 0.96),
      label(this, cx, top + 60, title, 62, { color: GOLD, fontStyle: 'bold italic' }).setOrigin(0.5),
      text,
      label(this, cx, top + h - 40, foot, 23, { color: GOLD }).setOrigin(0.5),
    ]);
  }

  private clearOverlay(): void {
    this.overlay?.destroy();
    this.overlay = null;
  }
}

function promptFor(action: Interaction, hasKey: boolean, snack: string | undefined): string {
  switch (action.kind) {
    case 'leave': return 'SPACE  Climb out';
    case 'hide': return `SPACE  ${action.text}`;
    case 'bell': return 'SPACE  Ring the dinner bell';
    case 'key': return 'SPACE  Pinch the key';
    case 'gate': return hasKey ? 'SPACE  Unlock the gate' : 'SPACE  Try the gate';
    case 'food': return `SPACE  Pinch the ${action.name}`;
    case 'talk': return `SPACE  Talk to ${action.kid.def.name}`;
    case 'bribe': return `SPACE  Buy ${action.kid.def.name} off with your ${snack}`;
    case 'dropped': return `SPACE  Pick up the ${action.food.name}`;
  }
}
