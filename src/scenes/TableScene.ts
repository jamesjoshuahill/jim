import Phaser from 'phaser';
import { PIECE_SIZE, SCALE, paintExample, paintMenu, paintPiece, paintTable } from '../art/table.ts';
import { DETAIL } from '../art/shapes.ts';
import { type Vec, dist } from '../sim/geometry.ts';
import { COURSES, type Menu, NAMES, PIECES, type Piece, SPOTS, type Spot, TABLE, Table, type TableDef, type TableEvent } from '../sim/table.ts';
import { setMood } from '../music.ts';
import { sound, toggleMute } from '../sound.ts';
import { draw } from './pictures.ts';
import { DARK, GOLD, VIEW, type DayTime, dayClock, fitCamera, label, panel } from './ui.ts';

const STEP = 1 / 60;
const CLOTH = { x: (VIEW.width - TABLE.width * SCALE) / 2, y: 126, w: TABLE.width * SCALE, h: TABLE.height * SCALE } as const;
const CARD = { x: (VIEW.width - 620) / 2, y: 84, width: 620, height: 600 } as const;
/** One place laid properly, seen beside the menu before he starts. */
const EXAMPLE = { width: 540, height: 400, gap: 32, plate: { x: 266, y: 236 } } as const;
/** How far the menu moves over to leave room for it. */
const ASIDE = (EXAMPLE.width + EXAMPLE.gap) / 2;
/** How big the cutlery on the menu is, next to the real thing. */
const SMALL = 0.58;
const INK = '#3a3040';
const RULES = [
  'Start at the outside and work in, one course at a time.',
  'Forks on the left. Knives and spoons on the right.',
  'Wine glass above the main course knife. Water to its right.',
];
const KEYS = { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D', space: 'SPACE', e: 'E', p: 'P', esc: 'ESC', m: 'M' } as const;

const PLACED = ['Just so!', 'Very elegant.', 'There. Posh.', 'Straight as a soldier.'];
const WOBBLED = ['Wibble wobble. No.', 'It does not live there.', 'Mr Starch would faint.', 'Back you come.'];

export interface TableStart {
  def: TableDef;
  /** What is for dinner, which decides where everything goes. */
  menu: Menu;
  /** From hunger: how quick Jim's hands are. */
  pace: number;
  /** The time until bedtime when it began, if there is one. */
  day: DayTime | null;
  /** Told how many seconds it took. */
  done: (seconds: number) => void;
}

const at = ({ x, y }: Vec): Vec => ({ x: CLOTH.x + x * SCALE, y: CLOTH.y + y * SCALE });

/** Setting the table, while the house waits. The rules live in src/sim/table.ts. */
export class TableScene extends Phaser.Scene {
  table!: Table;
  private start!: TableStart;
  private keys!: Record<keyof typeof KEYS, Phaser.Input.Keyboard.Key>;
  private spare = 0;
  private drop = false;
  private held!: Phaser.GameObjects.Image;
  private hand!: Phaser.GameObjects.Graphics;
  private wobbler!: Phaser.GameObjects.Image;
  private title!: Phaser.GameObjects.Text;
  private count!: Phaser.GameObjects.Text;
  private words!: Phaser.GameObjects.Text;
  /** The menu itself, without the shade behind it. */
  private menuOnly!: Phaser.GameObjects.Container;
  private card!: Phaser.GameObjects.Container;
  /** Only until he starts: after that he has the menu to go by. */
  private example: Phaser.GameObjects.Container | null = null;
  /** The menu is up at the start, unless he is only putting things back, and whenever Jim asks to see it again. */
  private looking = true;
  private paused: Phaser.GameObjects.Container | null = null;
  private leaving = false;
  private clock: ReturnType<typeof dayClock> | null = null;

  constructor() {
    super('table');
  }

  init(data: TableStart): void {
    this.start = data;
  }

  create(): void {
    const { def, menu, pace } = this.start;
    this.table = new Table(def, menu, pace);
    this.spare = 0;
    this.drop = false;
    this.looking = !def.robbed;
    this.paused = null;
    this.leaving = false;
    this.paint();
    fitCamera(this);
    this.add.image(0, 0, `table-${def.places}`).setOrigin(0).setScale(1 / DETAIL);
    for (const { piece, at: spot } of this.table.laid) this.lay(piece, at(spot));
    this.hand = this.add.graphics().setDepth(2);
    this.wobbler = this.add.image(0, 0, 'piece-fork').setScale(1 / DETAIL).setDepth(3).setVisible(false);
    this.held = this.add.image(0, 0, 'piece-fork').setScale(1.12 / DETAIL).setDepth(4);
    panel(this, 16, 14, 700, 48);
    this.title = label(this, 34, 26, '', 21);
    this.clock = this.start.day ? dayClock(this, 728, 14) : null;
    panel(this, VIEW.width - 256, 14, 240, 48);
    this.count = label(this, VIEW.width - 238, 26, '', 21);
    this.words = label(this, 0, 0, '', 20, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 10, y: 6 } }).setOrigin(0.5, 1).setDepth(6).setAlpha(0);
    label(this, VIEW.width / 2, VIEW.height - 16, 'Move: arrows / WASD    Put down: Space    Look at the menu: E    Pause: P', 18, { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1);

    this.card = this.menuCard();
    this.example = null;
    if (def.robbed) {
      // Straight to the table, to see what has gone. The places he left alone show how it should look.
      this.card.setVisible(false);
      const { x, y } = at(this.table.plates.reduce((a, b) => (dist(a, this.table.taken[0]!) < dist(b, this.table.taken[0]!) ? a : b)));
      this.say('Some of it has gone! Sneed!', x, y, 2600);
    } else {
      this.example = this.examplePlace();
      this.card.add(this.example);
      this.menuOnly.x = -ASIDE;
    }
    this.listen();
    this.cameras.main.fadeIn(350);
  }

  /** Tonight's menu, with pictures of what each dish is eaten with, and Mr Starch's rules. */
  private menuCard(): Phaser.GameObjects.Container {
    const { menu } = this.start;
    const middle = CARD.x + (CARD.width - 8) / 2;
    const write = (y: number, text: string, size: number, style: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.GameObjects.Text =>
      label(this, middle, CARD.y + y, text, size, { color: INK, ...style }).setOrigin(0.5);
    const rows: { name: string; needs: readonly Piece[] }[] = COURSES.flatMap((course) => {
      const dish = menu[course];
      return dish ? [{ name: dish.name, needs: dish.cutlery }] : [];
    });
    rows.push({ name: 'Wine and water', needs: ['wineGlass', 'waterGlass'] });
    const pitch = 336 / rows.length;
    this.menuOnly = this.add.container(0, 0, [
      this.add.image(CARD.x, CARD.y, 'menu-card').setOrigin(0).setScale(1 / DETAIL),
      write(62, 'Menu', 42, { fontStyle: 'bold italic', color: '#8e2f3a' }),
      ...rows.flatMap(({ name, needs }, i) => {
        const y = CARD.y + 100 + (i + 0.5) * pitch;
        return [
          label(this, CARD.x + 60, y, name, 29, { color: INK, fontStyle: 'bold' }).setOrigin(0, 0.5),
          // Silver hardly shows on cream, so it lies on dark velvet.
          this.add.rectangle(CARD.x + CARD.width - 130, y, 136, 76, 0x43283a).setRounded(8),
          ...needs.map((piece, k) => this.add.image(CARD.x + CARD.width - 130 + (k - (needs.length - 1) / 2) * 56, y, `piece-${piece}`).setScale(SMALL / DETAIL)),
        ];
      }),
      ...RULES.map((rule, i) => write(462 + i * 32, rule, 18)),
    ]);
    return this.add.container(0, 0, [
      this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0d0a14, 0.5).setOrigin(0),
      this.menuOnly,
      label(this, VIEW.width / 2, CARD.y + CARD.height + 28, 'Have a good look, then press Space', 26, { color: GOLD, stroke: DARK, strokeThickness: 6 }).setOrigin(0.5),
    ]).setDepth(10);
  }

  /** What one place should look like when it is done, for tonight's menu. */
  private examplePlace(): Phaser.GameObjects.Container {
    const { height, gap, plate } = EXAMPLE;
    const pieces = Object.entries(this.table.setting) as [Spot, Piece][];
    return this.add.container(CARD.x + CARD.width - ASIDE + gap, CARD.y + (CARD.height - height) / 2, [
      this.add.image(0, 0, 'table-example').setOrigin(0).setScale(1 / DETAIL),
      label(this, plate.x, 48, 'Make every place look like this', 27, { color: '#8e2f3a', fontStyle: 'bold italic' }).setOrigin(0.5),
      ...pieces.map(([spot, piece]) => this.add.image(plate.x + SPOTS[spot].x * SCALE, plate.y + SPOTS[spot].y * SCALE, `piece-${piece}`).setScale(1 / DETAIL)),
    ]);
  }

  private paint(): void {
    const { def } = this.start;
    const key = `table-${def.places}`;
    if (!this.textures.exists(key)) draw(this, key, VIEW.width, VIEW.height, DETAIL, (c) => paintTable(c, VIEW.width, VIEW.height, CLOTH, this.table.plates.map(at)));
    if (!this.textures.exists('table-example')) draw(this, 'table-example', EXAMPLE.width, EXAMPLE.height, DETAIL, (c) => paintExample(c, EXAMPLE.width, EXAMPLE.height, EXAMPLE.plate));
    if (!this.textures.exists('menu-card')) draw(this, 'menu-card', CARD.width, CARD.height, DETAIL, (c) => paintMenu(c, CARD.width, CARD.height));
    for (const piece of PIECES) if (!this.textures.exists(`piece-${piece}`)) draw(this, `piece-${piece}`, PIECE_SIZE, PIECE_SIZE, DETAIL, (c) => paintPiece(c, piece));
  }

  private listen(): void {
    this.keys = this.input.keyboard!.addKeys(KEYS) as typeof this.keys;
    const { keys } = this;
    // The key that started this may still be held down.
    keys.space.on('down', (_key: unknown, event: KeyboardEvent) => {
      if (event.repeat || this.paused) return;
      if (this.looking) this.look(false);
      else this.drop = true;
    });
    keys.e.on('down', () => {
      if (!this.paused) this.look(!this.looking);
    });
    keys.m.on('down', () => toggleMute());
    for (const key of [keys.p, keys.esc]) key.on('down', () => this.togglePause());
  }

  private look(up: boolean): void {
    this.looking = up;
    this.card.setVisible(up);
    if (!up && this.example) {
      this.example.destroy();
      this.example = null;
      this.menuOnly.x = 0;
    }
    sound.rustle();
  }

  private togglePause(): void {
    if (this.paused) {
      this.paused.destroy();
      this.paused = null;
      return;
    }
    const { width, height } = VIEW;
    this.paused = this.add.container(0, 0, [
      this.add.rectangle(0, 0, width, height, 0x0d0a14, 0.6).setOrigin(0),
      label(this, width / 2, height / 2 - 20, 'Paused', 62, { color: GOLD, fontStyle: 'bold italic' }).setOrigin(0.5),
      label(this, width / 2, height / 2 + 40, 'Press P to carry on', 23).setOrigin(0.5),
    ]).setDepth(20);
  }

  override update(_time: number, deltaMs: number): void {
    setMood(this.paused ? 'silent' : 'grand');
    if (this.paused || this.looking || this.leaving) {
      this.drawAll();
      return;
    }
    const { keys } = this;
    this.spare += Math.min(deltaMs / 1000, 0.1);
    while (this.spare >= STEP) {
      this.spare -= STEP;
      const events = this.table.step({
        dx: Number(keys.right.isDown || keys.d.isDown) - Number(keys.left.isDown || keys.a.isDown),
        dy: Number(keys.down.isDown || keys.s.isDown) - Number(keys.up.isDown || keys.w.isDown),
        drop: this.drop,
      }, STEP);
      this.drop = false;
      for (const event of events) this.react(event);
    }
    this.drawAll();
  }

  private react(event: TableEvent): void {
    if (event.type === 'placed') {
      sound.clink();
      const { x, y } = at(event.at);
      this.lay(event.piece, { x, y });
      this.say(Phaser.Utils.Array.GetRandom(PLACED), x, y);
    } else if (event.type === 'wobbled') {
      sound.wobble();
      const { x, y } = at(event.at);
      this.say(Phaser.Utils.Array.GetRandom(WOBBLED), x, y);
    } else if (event.type === 'missed') {
      sound.huh();
    } else {
      sound.done();
      this.leaving = true;
      this.say('Fit for a queen!', VIEW.width / 2, 330);
      this.time.delayedCall(1300, () => {
        this.scene.stop();
        this.start.done(this.table.time);
      });
    }
  }

  private lay(piece: Piece, { x, y }: Vec): void {
    this.add.image(x, y, `piece-${piece}`).setScale(1 / DETAIL).setDepth(1);
  }

  private say(text: string, x: number, y: number, lasts = 1100): void {
    this.tweens.killTweensOf(this.words);
    this.words.setText(text).setPosition(x, y - 78).setAlpha(1);
    this.tweens.add({ targets: this.words, alpha: 0, delay: lasts, duration: 300 });
  }

  private drawAll(): void {
    const { day } = this.start;
    // No time passes while he reads the menu, and the clock says so.
    if (day) this.clock?.({ ...day, left: day.left - this.table.time }, this.looking ? 'Bedtime can wait' : undefined);
    const { table, held, hand, wobbler } = this;
    const left = table.tray.length;
    const back = this.start.def.robbed ? 'back' : 'out';
    this.count.setText(left ? `Still to put ${back}: ${left}` : 'All done!');
    this.title.setText(table.holding ? `Put ${back} the ${NAMES[table.holding]}` : 'The table is set');
    const { x, y } = at(table.hand);
    held.setVisible(!!table.holding && !table.wobbling).setPosition(x, y - 8);
    if (table.holding) held.setTexture(`piece-${table.holding}`);
    // A ring on the cloth where it would go.
    hand.clear();
    // The dents left in the cloth by whatever Sneed took.
    for (const gap of table.gaps) {
      const { x: gx, y: gy } = at(gap);
      hand.fillStyle(0x7a5a48, 0.16).fillEllipse(gx, gy, 42, 112).lineStyle(2, 0x7a5a48, 0.4).strokeEllipse(gx, gy, 42, 112);
    }
    const under = table.under();
    if (under && !table.wobbling) {
      const spot = at(under.at);
      hand.lineStyle(3, 0x8e2f3a, 0.55).strokeEllipse(spot.x, spot.y, 50, 124);
    }
    wobbler.setVisible(!!table.wobbling);
    if (table.wobbling) {
      const spot = at(table.wobbling.at);
      wobbler.setTexture(`piece-${table.wobbling.piece}`).setPosition(spot.x, spot.y).setAngle(Math.sin(this.time.now / 45) * 22 * table.wobbling.left);
    }
  }
}
