import Phaser from 'phaser';
import type { House } from '../sim/house.ts';
import type { GoodDef, ShopDef } from '../sim/level.ts';
import { setMood } from '../music.ts';
import { sound, toggleMute } from '../sound.ts';
import { bustKey } from './pictures.ts';
import { CREAM, DARK, GOLD, VIEW, fitCamera, label, panel } from './ui.ts';

const BOX = { x: 150, y: 70, w: 980, row: 62, top: 178 } as const;

export interface ShopStart {
  shop: ShopDef;
  house: House;
  /** The look of whoever is selling. */
  look: string;
  done: (seconds: number) => void;
}

type Row = { kind: 'good'; good: GoodDef } | { kind: 'spoon' } | { kind: 'leave' };

/** Buying from the cook or the pedlar, with the house standing still behind. What it costs is up to src/sim/house.ts. */
export class ShopScene extends Phaser.Scene {
  private start!: ShopStart;
  private chosen = 0;
  private list!: Phaser.GameObjects.Container;
  private words!: Phaser.GameObjects.Text;
  private ready = false;

  constructor() {
    super('shop');
  }

  init(data: ShopStart): void {
    this.start = data;
  }

  create(): void {
    const { shop, look } = this.start;
    this.chosen = 0;
    this.ready = false;
    fitCamera(this);
    this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0d0a14, 0.6).setOrigin(0);
    // There is always room for a spoon to sell, so nothing jumps about when it is sold.
    const rows = shop.goods.length + 1 + (shop.spoons ? 1 : 0);
    panel(this, BOX.x, BOX.y, BOX.w, BOX.top - BOX.y + rows * BOX.row + 62, 0.95);
    this.add.image(BOX.x + 22, BOX.y + 22, bustKey(look)).setOrigin(0).setScale(1 / 2 * 0.8);
    label(this, BOX.x + 175, BOX.y + 20, shop.name, 32, { color: GOLD, fontStyle: 'bold italic' });
    this.words = label(this, BOX.x + 175, BOX.y + 64, `“${shop.hello}”`, 20, { fontStyle: 'italic', wordWrap: { width: 760 } });
    this.list = this.add.container(0, 0);
    label(this, VIEW.width / 2, BOX.top + rows * BOX.row + 42, 'Choose: up and down    Buy: Space    Leave: Esc', 18, { color: GOLD }).setOrigin(0.5);
    this.show();

    const keyboard = this.input.keyboard!;
    const on = (names: readonly string[], act: () => void): void => {
      for (const name of names) keyboard.on(`keydown-${name}`, (event: KeyboardEvent) => {
        if (!event.repeat && this.ready) act();
      });
    };
    on(['UP', 'W'], () => this.move(-1));
    on(['DOWN', 'S'], () => this.move(1));
    on(['SPACE', 'ENTER'], () => this.pick());
    on(['ESC', 'P'], () => this.leave());
    on(['M'], () => toggleMute());
    // Nobody should spend a week's wages by leaning on the key that opened the shop.
    this.time.delayedCall(200, () => (this.ready = true));
  }

  override update(): void {
    setMood('grand');
  }

  private rows(): Row[] {
    const { shop, house } = this.start;
    return [...(shop.spoons && house.silver > 0 ? [{ kind: 'spoon' } as const] : []), ...shop.goods.map((good) => ({ kind: 'good', good }) as const), { kind: 'leave' }];
  }

  private move(by: number): void {
    const n = this.rows().length;
    this.chosen = (this.chosen + by + n) % n;
    sound.rustle();
    this.show();
  }

  private pick(): void {
    const { shop, house } = this.start;
    const row = this.rows()[this.chosen]!;
    if (row.kind === 'leave') {
      this.leave();
      return;
    }
    if (row.kind === 'spoon') {
      house.sellSpoon(shop);
      sound.coin();
      this.say(shop.spoons!.thanks);
      this.chosen = Math.min(this.chosen, this.rows().length - 1);
    } else if (house.buy(row.good)) {
      sound.coin();
      this.say(shop.sold);
    } else {
      sound.locked();
      this.say(house.canBuy(row.good) === 'have' ? 'You have one of those already, greedy.' : shop.poor);
    }
    this.show();
  }

  private say(words: string): void {
    this.words.setText(`“${words}”`);
  }

  private leave(): void {
    this.ready = false;
    this.scene.stop();
    this.start.done(0);
  }

  private show(): void {
    const { shop, house } = this.start;
    const { list } = this;
    list.removeAll(true);
    list.add(label(this, BOX.x + BOX.w - 28, BOX.y + 24, `Your sock: ${house.coins} coin${house.coins === 1 ? '' : 's'}`, 21).setOrigin(1, 0));
    this.rows().forEach((row, i) => {
      const y = BOX.top + 14 + i * BOX.row;
      const mine = i === this.chosen;
      const can = row.kind === 'good' ? house.canBuy(row.good) : 'yes';
      const [icon, name, note, price] = row.kind === 'leave' ? [null, 'That is all, thank you', '', '']
        : row.kind === 'spoon' ? ['silver spoon', `Sell a silver spoon${house.silver > 1 ? ` (you have ${house.silver})` : ''}`, 'Quickly, before anybody counts them.', `+${shop.spoons!.price}`]
          : [row.good.id, row.good.name, row.good.note, can === 'have' ? 'Yours' : String(row.good.price)];
      if (mine) list.add(this.add.rectangle(BOX.x + 175, y, BOX.w - 189, BOX.row - 6, 0xdcb765, 1).setOrigin(0));
      if (icon) list.add(this.add.image(BOX.x + 212, y + 28, icon).setScale(1.15 / 3));
      const colour = mine ? DARK : CREAM;
      const faint = can === 'yes' ? 1 : 0.55;
      list.add(label(this, BOX.x + 250, y + (note ? 5 : 15), name, 21, { color: colour, fontStyle: 'bold' }).setAlpha(faint));
      list.add(label(this, BOX.x + 250, y + 31, note, 16, { color: colour }).setAlpha(faint));
      if (!price) return;
      list.add(label(this, BOX.x + BOX.w - (can === 'have' ? 40 : 76), y + 15, price, 22, { color: colour, fontStyle: 'bold' }).setOrigin(1, 0).setAlpha(faint));
      if (can !== 'have') list.add(this.add.image(BOX.x + BOX.w - 52, y + 28, 'coin').setScale(0.8 / 3).setAlpha(faint));
    });
  }
}
