import Phaser from 'phaser';
import { PIECE_SIZE, SCALE, paintMenu, paintPiece, paintTable } from '../art/table.ts';
import { DETAIL } from '../art/shapes.ts';
import type { Vec } from '../sim/geometry.ts';
import { COURSES, type Menu, NAMES, PIECES, TABLE, Table, type TableDef, type TableEvent } from '../sim/table.ts';
import { setMood } from '../music.ts';
import { sound, toggleMute } from '../sound.ts';
import { draw } from './pictures.ts';
import { DARK, GOLD, VIEW, type DayTime, dayClock, fitCamera, label, panel } from './ui.ts';

const STEP = 1 / 60;
const CLOTH = { x: (VIEW.width - TABLE.width * SCALE) / 2, y: 126, w: TABLE.width * SCALE, h: TABLE.height * SCALE } as const;
const CARD = { x: (VIEW.width - 620) / 2, y: 84, width: 620, height: 600 } as const;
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
  /** From hunger: how quick Oliver's hands are. */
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
  private card!: Phaser.GameObjects.Container;
  /** Up at the start, and whenever Oliver asks to see it again. */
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
    this.looking = true;
    this.paused = null;
    this.leaving = false;
    this.paint();
    fitCamera(this);
    this.add.image(0, 0, `table-${def.places}`).setOrigin(0).setScale(1 / DETAIL);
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
    this.listen();
    this.cameras.main.fadeIn(350);
  }

  /** Tonight's menu, with what each dish is eaten with, and Mr Starch's rules. */
  private menuCard(): Phaser.GameObjects.Container {
    const { menu } = this.start;
    const middle = CARD.x + (CARD.width - 8) / 2;
    const write = (y: number, text: string, size: number, style: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.GameObjects.Text =>
      label(this, middle, CARD.y + y, text, size, { color: INK, ...style }).setOrigin(0.5);
    const courses = [
      ...COURSES.map((course) => ({ name: menu[course].name, needs: menu[course].cutlery })),
      { name: 'Wine and water', needs: ['wineGlass', 'waterGlass'] as const },
    ];
    return this.add.container(0, 0, [
      this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0d0a14, 0.5).setOrigin(0),
      this.add.image(CARD.x, CARD.y, 'menu-card').setOrigin(0).setScale(1 / DETAIL),
      write(62, 'Menu', 42, { fontStyle: 'bold italic', color: '#8e2f3a' }),
      ...courses.flatMap(({ name, needs }, i) => [
        write(126 + i * 82, name, 29, { fontStyle: 'bold' }),
        write(156 + i * 82, needs.map((p) => NAMES[p]).join(' and '), 20, { fontStyle: 'italic', color: '#6b5a4a' }),
      ]),
      ...RULES.map((rule, i) => write(462 + i * 32, rule, 18)),
      label(this, VIEW.width / 2, CARD.y + CARD.height + 28, 'Have a good look, then press Space', 26, { color: GOLD, stroke: DARK, strokeThickness: 6 }).setOrigin(0.5),
    ]).setDepth(10);
  }

  private paint(): void {
    const { def } = this.start;
    const key = `table-${def.places}`;
    if (!this.textures.exists(key)) draw(this, key, VIEW.width, VIEW.height, DETAIL, (c) => paintTable(c, VIEW.width, VIEW.height, CLOTH, this.table.plates.map(at)));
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
      this.add.image(x, y, `piece-${event.piece}`).setScale(1 / DETAIL).setDepth(1);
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

  private say(text: string, x: number, y: number): void {
    this.tweens.killTweensOf(this.words);
    this.words.setText(text).setPosition(x, y - 78).setAlpha(1);
    this.tweens.add({ targets: this.words, alpha: 0, delay: 1100, duration: 300 });
  }

  private drawAll(): void {
    const { day } = this.start;
    if (day) this.clock?.({ ...day, left: day.left - this.table.time });
    const { table, held, hand, wobbler } = this;
    const left = table.tray.length;
    this.count.setText(left ? `Still to put out: ${left}` : 'All done!');
    this.title.setText(table.holding ? `Put out the ${NAMES[table.holding]}` : 'The table is set');
    const { x, y } = at(table.hand);
    held.setVisible(!!table.holding && !table.wobbling).setPosition(x, y - 8);
    if (table.holding) held.setTexture(`piece-${table.holding}`);
    // A ring on the cloth where it would go.
    hand.clear();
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
