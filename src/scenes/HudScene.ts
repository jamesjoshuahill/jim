import Phaser from 'phaser';
import { TILE } from '../art/shapes.ts';
import { houseState, saveHouse } from '../save.ts';
import { BLANKET, CANDLE, type House, MOUSE, type Scolding, TOO_MANY_MARKS, type Verdict } from '../sim/house.ts';
import { hungerWord } from '../sim/hunger.ts';
import { clockTime, objective, rankFor, streetRankFor } from '../sim/story.ts';
import type { Street } from '../sim/street.ts';
import type { GameEvent, Interaction, Punishment, Smack } from '../sim/world.ts';
import type { PlayScene } from './PlayScene.ts';
import type { BedtimeStart } from './BedtimeScene.ts';
import type { MouseStart } from './MouseScene.ts';
import type { SupperStart } from './SupperScene.ts';
import { enterLevel } from './enter.ts';
import { bustKey } from './pictures.ts';
import { CREAM, DARK, GOLD, VIEW, dayClock, fitCamera, label, panel } from './ui.ts';

/** Everything pinned to the screen: goal, pockets, prompts and the big messages. */
export class HudScene extends Phaser.Scene {
  private play!: PlayScene;
  private goal!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Text;
  private arrow!: Phaser.GameObjects.Triangle;
  private pockets: Phaser.GameObjects.Image[] = [];
  private pocketNote!: Phaser.GameObjects.Text;
  private pocketsShown = '';
  private chores: Phaser.GameObjects.Text[] = [];
  private choreList!: Phaser.GameObjects.Container;
  private tummy!: Phaser.GameObjects.Text;
  private markCount!: Phaser.GameObjects.Text;
  /** One ink blot for each black mark there can be. */
  private blots: Phaser.GameObjects.Graphics[] = [];
  private clock: ReturnType<typeof dayClock> | null = null;
  private purse: Phaser.GameObjects.Text | null = null;
  private bars!: Phaser.GameObjects.Graphics;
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
      'Move: arrows / WASD    Run: Shift    Use: Space    Eat: E    Throw food: Q    Raspberry: F    Pause: P', 17,
      { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1).setAlpha(0.85);
    panel(this, VIEW.width - 356, 68, 340, 40);
    this.tummy = label(this, VIEW.width - 340, 78, '', 17);
    this.bars = this.add.graphics();
    const { jobs: chores, street, house } = this.play.world;
    this.purse = null;
    this.clock = house && house.timeLeft !== null ? dayClock(this, 608, 14) : null;
    if (house) {
      panel(this, VIEW.width - 356, 160, 340, 64);
      label(this, VIEW.width - 340, 170, 'Black marks', 17);
      this.markCount = label(this, VIEW.width - 340, 191, '', 20, { fontStyle: 'bold' });
      this.blots = Array.from({ length: TOO_MANY_MARKS }, (_, i) => {
        const [x, y] = [VIEW.width - 176 + i * 56, 192];
        this.add.graphics({ x, y }).fillStyle(0xe9dcc0, 1).fillRoundedRect(-22, -22, 44, 44, 4)
          .lineStyle(1.5, 0x8d7443, 1).strokeRoundedRect(-19, -19, 38, 38, 2);
        return blot(this, x, y).setVisible(i < house.marks.length);
      });
    }
    if (street || house) {
      panel(this, VIEW.width - 356, 114, 340, 40);
      this.add.image(VIEW.width - 326, 134, 'coin').setScale(0.75 / 3);
      this.purse = label(this, VIEW.width - 306, 124, '', 17);
    }
    const jobs = street ? street.def.jobs : chores;
    this.chores = jobs.map((_, i) => label(this, 34, 101 + i * 23, '', 16));
    this.choreList = this.add.container(0, 0, [
      panel(this, 16, 68, house ? 286 : 262, 40 + jobs.length * 23, 0.7),
      label(this, 34, 78, house ? `${house.rank}, day ${house.state.day}` : street ? 'Jobs (paid in coins)' : 'Chores (paid in food)', 16, { color: GOLD, fontStyle: 'italic' }),
      ...this.chores,
    ]);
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
    const bell = world.house?.bell;
    this.goal.setText(bell ? `${goal.text}   (${clockTime(bell.left)} left)` : goal.text).setColor(bell && bell.left < 20 ? '#f0a08a' : CREAM);

    const action = world.phase === 'playing' ? world.interaction() : null;
    this.prompt.setVisible(!!action && !this.overlay).setText(action ? promptFor(action, player.hasKey, player.food.at(-1), world.street) : '');

    this.showBars();

    // An arrow orbiting the player, pointing at the goal.
    const camera = this.play.cameras.main;
    const x = player.pos.x * TILE - camera.worldView.x;
    const y = player.pos.y * TILE - camera.worldView.y - 34;
    const at = goal.at ?? player.pos;
    const angle = Math.atan2(at.y - player.pos.y, at.x - player.pos.x);
    const far = Math.hypot(at.x - player.pos.x, at.y - player.pos.y) > 2.5;
    // Out of the way of the progress bar while there is work to do.
    this.arrow.setVisible(far && world.phase === 'playing' && action?.kind !== 'work')
      .setPosition(x + Math.cos(angle) * 72, y + Math.sin(angle) * 72).setRotation(angle);

    const carried = [...(player.hasKey ? ['key'] : []), ...Array.from({ length: world.house?.silver ?? 0 }, () => 'silver spoon'), ...player.food];
    if (carried.join() !== this.pocketsShown) {
      this.pocketsShown = carried.join();
      for (const pic of this.pockets) pic.destroy();
      // A full pocket squashes up, so nothing falls off the edge.
      const gap = Math.min(42, 200 / Math.max(1, carried.length - 1));
      this.pockets = carried.map((name, i) => this.add.image(VIEW.width - 238 + i * gap, 38, name).setScale(1 / 3));
      this.pocketNote.setText(carried.length ? 'Pockets:' : 'Pockets: just fluff');
    }
  }

  private showBars(): void {
    const { player, spots, jobs, street, house } = this.play.world;
    const { bars } = this;
    this.tummy.setText(`Tummy:  ${hungerWord(player.energy)}`);
    const colour = player.energy < 25 ? 0xb8452f : player.energy < 50 ? 0xd08a34 : 0x7f9a4c;
    const x = VIEW.width - 150;
    bars.clear().fillStyle(0x3a302a, 1).fillRoundedRect(x, 81, 118, 14, 4);
    bars.fillStyle(colour, 1).fillRoundedRect(x, 81, Math.max(8, player.energy * 1.18), 14, 4);

    if (house) this.showMarks(house);
    this.choreList.setVisible(!this.play.world.outside);
    if (street) {
      this.purse?.setText(`Coins:  ${street.coins}${street.stolen ? `   (${street.stolen} pinched)` : ''}`);
      street.def.jobs.forEach((job, i) => {
        const done = street.done.has(job.id);
        const mine = spots.filter((s) => s.job.id === job.id);
        const count = job !== street.active ? '' : job.kind === 'sell' ? `  ${street.sold} of ${job.count}` : mine.length > 1 ? `  ${mine.filter((s) => s.done).length} of ${mine.length}` : '';
        this.chores[i]!.setText(`${done ? '✓' : job === street.active ? '»' : '•'}  ${street.known.has(job.id) ? job.title : '?'}${count}`)
          .setAlpha(done ? 0.5 : 1).setColor(job === street.active ? GOLD : CREAM);
      });
      return;
    }
    jobs.forEach((job, i) => {
      const mine = spots.filter((s) => s.job === job);
      const done = mine.filter((s) => s.done).length;
      const count = mine.length > 1 ? `  ${done} of ${mine.length}` : '';
      const rung = house?.bell?.def.job === job.id;
      const waiting = house?.ready(job) === false;
      this.chores[i]!.setText(`${done === mine.length ? '✓' : rung ? '»' : '•'}  ${job.title}${count}${waiting ? '  (bell)' : ''}`)
        .setAlpha(done === mine.length || waiting ? 0.5 : 1).setColor(rung ? GOLD : CREAM);
    });
  }

  private showMarks(house: House): void {
    this.purse?.setText(`Coins:  ${house.coins}`);
    if (house.dayTime) this.clock?.(house.dayTime, house.undone().length === 0 ? 'Work done for today' : undefined);
    const marks = house.marks.length;
    this.markCount.setText(`${marks} of ${TOO_MANY_MARKS}`).setColor(marks === 0 ? CREAM : marks < TOO_MANY_MARKS - 1 ? GOLD : '#f0a08a');
    this.blots.forEach((pic, i) => {
      if (i >= marks || pic.visible) return;
      // Splat.
      pic.setVisible(true).setScale(2.6);
      this.tweens.add({ targets: pic, scale: 1, duration: 320, ease: 'Bounce.out' });
    });
  }

  private onSim(event: GameEvent): void {
    if (event.type === 'caught' && event.scolding) {
      this.showOverlay('Caught!', `“${event.line}”\n${event.guard.def.name}\n\n${scolded(event.scolding)}`,
        event.scolding.toBed ? 'Straight to bed...' : 'Marched back below stairs...', { bust: event.guard.def.look, key: false });
    } else if (event.type === 'bedtime') {
      this.clearOverlay();
      this.goToBed(event.verdict);
    } else if (event.type === 'caught') {
      this.showOverlay('Caught!', `“${event.line}”\n${event.guard.def.name}\n\n${event.smack ? smackCosts(event.smack) : consequences(event.punishment)}`,
        event.smack ? 'Marched back to Grimstone Road...' : event.punishment ? 'Marched back to bed...' : 'Marched back to the gate...',
        { bust: event.guard.def.look, key: event.punishment?.lostKey ?? false });
    } else if (event.type === 'respawned') {
      this.clearOverlay();
    } else if (event.type === 'won') {
      const { street } = this.play.world;
      if (street) this.haveSupper(street);
      else this.showWin();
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

  /** Time with the mouse if he has one, everybody asleep in the attic, the butler's verdict, then up again for another day. */
  private goToBed(verdict: Verdict): void {
    this.scene.setVisible(false);
    const { belongings, lessons = 0 } = verdict.next;
    if (!belongings.includes(MOUSE)) {
      this.lookAlongAttic(verdict);
      return;
    }
    this.scene.pause('play');
    this.scene.launch('mouse', {
      lessons,
      candle: belongings.includes(CANDLE),
      blanket: belongings.includes(BLANKET),
      done: (taught) => {
        // The day itself was saved when he went to bed.
        if (taught) saveHouse({ ...houseState(), lessons: lessons + 1 });
        this.scene.resume('play');
        this.lookAlongAttic(verdict);
      },
    } satisfies MouseStart);
  }

  private lookAlongAttic(verdict: Verdict): void {
    this.play.lightsOut();
    const keyboard = this.input.keyboard!;
    const hurry = (event: KeyboardEvent): void => {
      if (!event.repeat) next();
    };
    const next = (): void => {
      wait.remove();
      keyboard.off('keydown-SPACE', hurry);
      this.showVerdict(verdict);
    };
    const wait = this.time.delayedCall(LIGHTS_OUT, next);
    // Not the key press that sent him to bed.
    this.time.delayedCall(400, () => keyboard.on('keydown-SPACE', hurry));
  }

  private showVerdict(verdict: Verdict): void {
    this.scene.pause('play');
    const leave = (go: () => void) => (): void => {
      this.scene.stop('play');
      go();
    };
    this.scene.launch('bedtime', {
      verdict,
      morning: leave(() => enterLevel(this, 'house')),
      title: leave(() => this.scene.start('title')),
    } satisfies BedtimeStart);
  }

  /** A feast and a letter come before the end screen of the streets. */
  private haveSupper(street: Street): void {
    this.scene.pause('play');
    this.scene.launch('supper', {
      timesPinched: street.timesPinched,
      // Wait for the key press that put the letter down to pass.
      done: () => this.time.delayedCall(50, () => this.showWin()),
    } satisfies SupperStart);
  }

  private showWin(): void {
    const { time, timesCaught, player, street } = this.play.world;
    const minutes = Math.floor(time / 60);
    const seconds = String(Math.floor(time % 60)).padStart(2, '0');
    const caught = timesCaught === 0 ? 'Never caught' : `Caught ${timesCaught} time${timesCaught === 1 ? '' : 's'}`;
    if (street) {
      const day = street.timesPinched === 0 ? 'Nothing pinched' : `Pinched ${street.timesPinched} time${street.timesPinched === 1 ? '' : 's'}`;
      this.showOverlay('A place at last!',
        `Six jobs done, one enormous supper, and a place in a posh house. Not bad for somebody who had only fluff in their pockets.\n\n${caught}   •   ${day}   •   Coins: ${street.coins}   •   ${minutes}:${seconds}\n\nThey'll call you: ${streetRankFor(timesCaught, street.timesPinched)}`,
        'Enter: Larkspur House     R: London again     T: title');
      this.whenPressed({ ENTER: () => enterLevel(this, 'house'), R: () => this.scene.start('play', { level: 'streets' }), T: () => this.scene.start('title') });
      return;
    }
    this.showOverlay('You’ve escaped!',
      `You vanish into the fog with all of London ahead of you.\n\n${caught}   •   Out in ${minutes}:${seconds}   •   Suppers kept: ${player.food.length}\n\nThey'll call you: ${rankFor(timesCaught, player.food.length)}`,
      'Press Enter to walk into London, or R to escape all over again');
    this.whenPressed({ ENTER: () => this.scene.start('play', { level: 'streets' }), R: () => this.scene.start('play', { level: 'workhouse' }) });
  }

  /** The keys on an end screen. Each leaves the level behind. */
  private whenPressed(keys: Record<string, () => void>): void {
    for (const [key, go] of Object.entries(keys)) {
      this.input.keyboard!.once(`keydown-${key}`, () => {
        this.scene.stop('play');
        go();
      });
    }
  }

  /** `caught` adds a portrait of whoever did it, and the key if they took it back. */
  private showOverlay(title: string, body: string, foot: string, caught?: { bust: string; key: boolean }): void {
    this.clearOverlay();
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    const left = cx - 410 + (caught ? 205 : 0);
    const right = cx + 410 - (caught?.key ? 135 : 0);
    const middle = (left + right) / 2;
    const text = label(this, middle, cy - 60, body, caught ? 22 : 25, { align: 'center', wordWrap: { width: right - left - 40 }, lineSpacing: 6 }).setOrigin(0.5, 0);
    const h = Math.max(text.height + 200, caught ? 330 : 0);
    const top = cy - 170;
    this.overlay = this.add.container(0, 0, [
      this.add.rectangle(cx, cy, VIEW.width, VIEW.height, 0x0d0a14, 0.6),
      panel(this, cx - 410, top, 820, h, 0.96),
      label(this, middle, top + 60, title, 62, { color: GOLD, fontStyle: 'bold italic' }).setOrigin(0.5),
      text,
      label(this, middle, top + h - 36, foot, 23, { color: GOLD }).setOrigin(0.5),
    ]);
    if (!caught) return;
    this.overlay.add(this.add.image(cx - 298, top + h / 2, bustKey(caught.bust)).setScale(1 / 2));
    if (!caught.key) return;
    const key = this.add.image(cx + 338, top + h / 2 - 64, 'key-on-hook').setOrigin(0.5, 0).setScale(1 / 2);
    this.overlay.add(key);
  }

  private clearOverlay(): void {
    this.overlay?.destroy();
    this.overlay = null;
  }
}

/** A fat blot of ink, with a few splashes. */
function blot(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const ink = scene.add.graphics({ x, y }).fillStyle(0x0d0a0c, 1).fillCircle(0, 0, 12);
  for (const [dx, dy, r] of [[-9, -6, 5], [8, -8, 5], [10, 6, 5], [-5, 10, 5], [-15, 5, 2], [14, -14, 2], [3, 16, 2]] as const) ink.fillCircle(dx, dy, r);
  return ink;
}

function promptFor(action: Interaction, hasKey: boolean, snack: string | undefined, street: Street | null): string {
  switch (action.kind) {
    case 'ask': {
      const { def, linesSaid, alert, stall } = action.folk;
      const asked = linesSaid > 0 || alert > 0 || !!stall || !!street?.def.jobs.some((j) => j.giver === def.id && street.known.has(j.id));
      return asked ? `Space:  Talk to ${def.name}` : `Space:  Ask ${def.name} for work`;
    }
    case 'sell': return `Space:  Offer ${action.folk.def.name} a newspaper`;
    case 'handOver': return street?.active?.kind === 'deliver' ? `Space:  Give ${action.folk.def.name} the parcel` : `Space:  Tell ${action.folk.def.name} the good news`;
    case 'pinch': return action.folk.stall ? `Hold Space:  Pinch a ${action.folk.stall.sells}` : `Hold Space:  Pick ${pocketOf(action.folk.def.name)}`;
    case 'buy': return `Space:  Buy a ${action.stall.sells} for ${action.stall.price} coin${action.stall.price === 1 ? '' : 's'}`;
    case 'climb': return 'Space:  Climb up the chimney';
    case 'dog': return 'Space:  Call the little dog';
    case 'work': return `Hold Space:  ${action.spot.job.verb}`;
    case 'game': return `Space:  ${action.spot.job.verb}`;
    case 'sleep': return 'Space:  Go to bed';
    case 'spoon': return 'Space:  Pinch a silver spoon';
    case 'clue': return `Space:  ${action.clue.look}`;
    case 'shop': return action.shop.id === 'cook' ? 'Space:  Buy something to eat' : 'Space:  See what the pedlar has';
    case 'fetch': return action.job.at === 'sink' ? 'Space:  Fill a pail with water' : `Space:  Pick up ${action.job.fetch!.lost ? 'the' : /^(jug|scuttle)/.test(action.job.fetch!.what) ? 'a' : 'some'} ${action.job.fetch!.what}`;
    case 'leave': return 'Space:  Climb out';
    case 'hide': return `Space:  ${action.text}`;
    case 'bell': return 'Space:  Ring the dinner bell';
    case 'key': return 'Space:  Pinch the key';
    case 'gate': return hasKey ? 'Space:  Unlock the gate' : 'Space:  Try the gate';
    case 'food': return `Space:  Pinch the ${action.name}`;
    case 'talk': return `Space:  Talk to ${action.kid.def.name}`;
    case 'bribe': return `Space:  Buy ${action.kid.def.name} off with your ${snack}`;
    case 'dropped': return `Space:  Pick up the ${action.food.name}`;
  }
}

/** How long the look at everybody asleep lasts, in milliseconds. */
const LIGHTS_OUT = 3800;

const pocketOf = (name: string): string => `${name}'s pocket`;

function scolded({ mark, marks, lost, kept, toBed }: Scolding): string {
  return [
    `A black mark in Mr Starch’s book, for ${mark.why === 'pinching' ? 'pinching' : `being in ${mark.where}`}.`,
    ...(lost.length ? [`He takes back the ${lost.join(' and the ')}.`] : []),
    ...(kept ? [`Nobody thought to look in your deep pocket. The ${kept} is still yours.`] : []),
    toBed ? 'That makes three. No more work for you today.' : `${marks === 1 ? 'That is one' : 'That is two'}. Three make a bad day.`,
  ].join('\n');
}

function smackCosts({ stolenCoins, food }: Smack): string {
  return [
    'Smack! Right on the backside. Now you feel weaker.',
    ...(stolenCoins ? [`He takes back the ${stolenCoins === 1 ? 'coin' : `${stolenCoins} coins`} you pinched. What you earned is still yours.`] : []),
    ...(food ? [`Your ${food} is evidence, he says. He eats the evidence.`] : []),
  ].join('\n');
}

function consequences(punishment: Punishment | null): string {
  if (!punishment) return 'He shares his sandwich with you, at least.';
  const { lostKey, lockedAway } = punishment;
  return [
    'Swish! The cane. Now you are sore and tired.',
    ...(lostKey ? ['The key goes back on its hook, and the gate is locked.'] : []),
    ...(lockedAway ? [`The ${lockedAway.name} is locked away. Less to eat for you!`] : []),
  ].join('\n');
}
