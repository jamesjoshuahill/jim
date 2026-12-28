export type Rack = 'hat' | 'coat' | 'boots';
export const RACKS: readonly Rack[] = ['hat', 'coat', 'boots'];

/** What can be said for, or against, something to wear. */
export type Trait = 'rain' | 'sun' | 'warm' | 'smart' | 'gloomy' | 'noisy';

export interface Garment {
  id: string;
  name: string;
  traits: readonly Trait[];
}

/** What the gentleman would like today, as he puts it and as it is. */
export interface Wish {
  hint: string;
  wants: readonly Trait[];
  not: readonly Trait[];
}

/** All of it is what a Victorian gentleman would wear: nothing modern, and nothing of a lady's. */
export const GARMENTS: Readonly<Record<Rack, readonly Garment[]>> = {
  hat: [
    { id: 'hat-topper', name: 'Silk top hat', traits: ['smart'] },
    { id: 'hat-gloom', name: 'Black oilskin hat', traits: ['rain', 'gloomy'] },
    { id: 'hat-bells', name: 'Straw boater with bells', traits: ['sun', 'noisy'] },
    { id: 'hat-winter', name: 'Thick beaver top hat', traits: ['smart', 'warm'] },
    { id: 'hat-rain', name: 'Rainproof deerstalker', traits: ['rain'] },
    { id: 'hat-straw', name: 'Plain straw boater', traits: ['sun'] },
  ],
  coat: [
    { id: 'coat-linen', name: 'Cream linen jacket', traits: ['sun'] },
    { id: 'coat-rain', name: 'Mackintosh with a cape', traits: ['rain'] },
    { id: 'coat-tails', name: 'Black tailcoat', traits: ['smart'] },
    { id: 'coat-bells', name: 'Jacket with jingling buttons', traits: ['sun', 'noisy'] },
    { id: 'coat-winter', name: 'Thick wool overcoat, velvet collar', traits: ['smart', 'warm'] },
    { id: 'coat-gloom', name: 'Long black rain cape', traits: ['rain', 'gloomy'] },
  ],
  boots: [
    { id: 'boots-gloom', name: 'Tall black rain boots', traits: ['rain', 'gloomy'] },
    { id: 'boots-winter', name: 'Shiny boots, warm wool spats', traits: ['smart', 'warm'] },
    { id: 'boots-summer', name: 'Light summer shoes', traits: ['sun'] },
    { id: 'boots-rain', name: 'Rainproof walking boots', traits: ['rain'] },
    { id: 'boots-squeak', name: 'Squeaky summer shoes', traits: ['sun', 'noisy'] },
    { id: 'boots-dance', name: 'Patent evening shoes', traits: ['smart'] },
  ],
};

const MISSING: Readonly<Record<Trait, string>> = {
  rain: 'In the rain? I would dissolve, like a biscuit.',
  sun: 'In the sunshine? I would cook, like a ham.',
  warm: 'Brr. I should be found in spring, by a dog.',
  smart: 'To meet a duchess? She would give me a penny and a bun.',
  gloomy: 'Not nearly gloomy enough.',
  noisy: 'I should like to be heard coming.',
};

const UNWANTED: Readonly<Record<Trait, string>> = {
  gloomy: 'Whose funeral is it? Mine?',
  noisy: 'I would sound like a runaway sleigh.',
  rain: 'It is not raining. Not yet, anyway.',
  sun: 'I am not going to the seaside.',
  warm: 'I should melt before luncheon.',
  smart: 'Too grand. People would bow. I hate it when they bow.',
};

export const suits = (g: Garment, wish: Wish): boolean => wish.wants.every((t) => g.traits.includes(t)) && !wish.not.some((t) => g.traits.includes(t));

/** Why the gentleman will not wear it. */
export function refusal(g: Garment, wish: Wish): string {
  const missing = wish.wants.find((t) => !g.traits.includes(t));
  if (missing) return MISSING[missing];
  return UNWANTED[wish.not.find((t) => g.traits.includes(t)) ?? 'smart'];
}

export interface WardrobeInput {
  /** Along the rack, and from one rack to the next. True presses, not held keys. */
  along: -1 | 0 | 1;
  rack: -1 | 0 | 1;
  offer: boolean;
}

export type WardrobeEvent =
  | { type: 'worn'; rack: Rack; garment: Garment }
  | { type: 'refused'; garment: Garment; why: string }
  | { type: 'moved' | 'finished' };

/** Dressing the gentleman. He only ever refuses, so everybody gets there in the end. */
export class Wardrobe {
  readonly wish: Wish;
  /** The rack Oliver is at, and what he has his hand on in each. */
  rack: Rack = 'hat';
  readonly hand: Record<Rack, number> = { hat: 0, coat: 0, boots: 0 };
  readonly worn: Partial<Record<Rack, Garment>> = {};
  /** Turned down already, so not worth offering twice. */
  readonly refused = new Set<string>();
  time = 0;

  constructor(wish: Wish) {
    this.wish = wish;
  }

  get done(): boolean {
    return RACKS.every((r) => this.worn[r]);
  }

  get holding(): Garment {
    return GARMENTS[this.rack][this.hand[this.rack]]!;
  }

  step({ along, rack, offer }: WardrobeInput, dt: number): WardrobeEvent[] {
    if (this.done) return [];
    this.time += dt;
    const events: WardrobeEvent[] = [];
    if (rack !== 0 && this.moveTo(rack)) events.push({ type: 'moved' });
    if (along !== 0 && !this.worn[this.rack]) {
      const n = GARMENTS[this.rack].length;
      this.hand[this.rack] = (this.hand[this.rack] + along + n) % n;
      events.push({ type: 'moved' });
    }
    if (offer) events.push(...this.offer());
    return events;
  }

  /** On to the next rack that still has something to choose. */
  private moveTo(way: -1 | 1): boolean {
    for (let i = RACKS.indexOf(this.rack) + way; i >= 0 && i < RACKS.length; i += way) {
      if (this.worn[RACKS[i]!]) continue;
      this.rack = RACKS[i]!;
      return true;
    }
    return false;
  }

  private offer(): WardrobeEvent[] {
    const { rack, holding: garment } = this;
    if (!suits(garment, this.wish)) {
      this.refused.add(garment.id);
      return [{ type: 'refused', garment, why: refusal(garment, this.wish) }];
    }
    this.worn[rack] = garment;
    if (!this.moveTo(1)) this.moveTo(-1);
    return [{ type: 'worn', rack, garment }, ...(this.done ? [{ type: 'finished' } as const] : [])];
  }
}
