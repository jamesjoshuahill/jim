import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pace } from '../src/sim/hunger.ts';
import { house } from '../src/sim/levels/house.ts';
import { COURSES, DISHES, type Menu, PIECES, SPOTS, type Spot, TABLE, Table, pilfer, planMenu, settingFor } from '../src/sim/table.ts';
import { DT, setTable } from './helpers.ts';

const def = { places: 2 };
const menuOf = (starter: string | null, main: string, pudding: string): Menu => {
  const find = (course: keyof Menu, name: string) => DISHES[course].find((d) => d.name === name)!;
  return { ...(starter && { starter: find('starter', starter) }), main: find('main', main), pudding: find('pudding', pudding) };
};
const menu = menuOf('Carrot soup', 'Roast chicken', 'Sticky toffee pudding');
const everyMenu = [undefined, ...DISHES.starter].flatMap((starter) => DISHES.main.flatMap((main) => DISHES.pudding.map((pudding): Menu => ({ ...(starter && { starter }), main, pudding }))));
const still = { dx: 0, dy: 0, drop: false };
const spotFor = (t: Table): Spot => (Object.keys(t.setting) as Spot[]).find((s) => t.setting[s] === t.holding)!;

test('cutlery works inwards to the plate, with the wine above the main course knife and the water to its right', () => {
  assert.deepEqual(settingFor(menu), {
    left2: 'fork', left1: 'dessertFork',
    right1: 'dessertSpoon', right2: 'knife', right3: 'soupSpoon',
    above2: 'wineGlass', above3: 'waterGlass',
  });
  // No spoon for the cake, so the main course knife moves in, and the glasses with it.
  assert.deepEqual(settingFor(menuOf('Smoked trout', 'Roast beef', 'Chocolate cake')), {
    left3: 'fishFork', left2: 'fork', left1: 'dessertFork',
    right1: 'knife', right2: 'fishKnife',
    above1: 'wineGlass', above2: 'waterGlass',
  });
});

test('every menu can be laid, with everything it needs and no gaps', () => {
  for (const m of everyMenu) {
    const setting = settingFor(m);
    const needs = [...COURSES.flatMap((c) => m[c]?.cutlery ?? []), 'wineGlass', 'waterGlass'];
    assert.deepEqual(Object.values(setting).sort(), needs.sort());
    for (const spot of Object.keys(setting)) assert.ok(spot in SPOTS, spot);
    const t = new Table(def, m);
    for (const p of PIECES) assert.equal(t.tray.filter((q) => q === p).length, 2 * needs.filter((q) => q === p).length);
    setTable(t);
    assert.ok(t.done && t.mistakes === 0);
  }
});

test('no dish is on two menus running', () => {
  let seed = 7;
  const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const seen = new Set<string>();
  let last = planMenu(random);
  for (let i = 0; i < 500; i++) {
    const next = planMenu(random, last);
    for (const c of COURSES) assert.notEqual(next[c], last[c]);
    for (const c of COURSES) seen.add(next[c]!.name);
    last = next;
  }
  assert.equal(seen.size, COURSES.reduce((n, c) => n + DISHES[c].length, 0), 'every dish turns up');
});

test('the first table Jim sets has two courses, and the later ones have three', () => {
  const tables = house.jobs.flatMap((j) => (j.game?.kind === 'table' ? [j.game.table] : []));
  assert.deepEqual(tables.map((t) => Object.keys(planMenu(() => 0, null, t.courses)).length), [2, 3]);
  // The main course is then on the outside.
  assert.deepEqual(settingFor(menuOf(null, 'Roast chicken', 'Lemon ice')), {
    left1: 'fork', right1: 'dessertSpoon', right2: 'knife', above2: 'wineGlass', above3: 'waterGlass',
  });
});

test('when two courses share cutlery, either knife will do', () => {
  const t = new Table(def, menuOf('Ham and pickles', 'Roast chicken', 'Lemon ice'));
  for (const spot of ['right2', 'right3'] as const) {
    t.tray.splice(t.tray.indexOf('knife'), 1);
    t.tray.unshift('knife');
    Object.assign(t.hand, t.spotAt(t.plates[0]!, spot));
    assert.deepEqual(t.step({ ...still, drop: true }, DT).map((e) => e.type), ['placed']);
  }
});

test('the right thing in the right place stays there', () => {
  const t = new Table(def, menu);
  Object.assign(t.hand, t.spotAt(t.plates[0]!, spotFor(t)));
  assert.deepEqual(t.step({ ...still, drop: true }, DT).map((e) => e.type), ['placed']);
  assert.equal(t.laid.length, 1);
  assert.equal(t.tray.length, 13);
});

test('the wrong place wobbles, and the thing comes back', () => {
  const t = new Table(def, menu);
  const piece = t.holding!;
  Object.assign(t.hand, t.spotAt(t.plates[0]!, 'above0'));
  assert.deepEqual(t.step({ ...still, drop: true }, DT).map((e) => e.type), ['wobbled']);
  assert.deepEqual([t.laid.length, t.tray.length, t.mistakes], [0, 14, 1]);
  assert.equal(t.tray.at(-1), piece);
});

test('nothing happens to something put down in the middle of nowhere', () => {
  const t = new Table(def, menu);
  Object.assign(t.hand, { x: 0, y: 0 });
  assert.deepEqual(t.step({ ...still, drop: true }, DT).map((e) => e.type), ['missed']);
  assert.equal(t.tray.length, 14);
});

test('there is room for everything at every place', () => {
  for (let places = 1; places <= 4; places++) {
    const t = new Table({ places }, menu);
    for (const plate of t.plates) {
      for (const spot of Object.keys(SPOTS) as Spot[]) {
        const at = t.spotAt(plate, spot);
        assert.ok(at.x >= 0 && at.x <= TABLE.width && at.y >= 0 && at.y <= TABLE.height, `${places} places: ${spot}`);
      }
    }
  }
});

test('every table in the house can be set without hurrying, even while famished', (t) => {
  for (const job of house.jobs) {
    if (job.game?.kind !== 'table') continue;
    const table = new Table(job.game.table, menuOf(job.game.table.courses === 2 ? null : 'Smoked trout', 'Roast chicken', 'Apple pie'), pace(0));
    const seconds = setTable(table);
    t.diagnostic(`${job.id}: ${seconds.toFixed(0)}s`);
    assert.ok(table.done && table.mistakes === 0 && seconds < 60);
  }
});

test('a robbed table has a few gaps at one place, whatever the menu, and can be put right', () => {
  let seed = 7;
  const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const m of everyMenu) for (const places of [2, 4]) {
    const t = new Table({ places, robbed: true }, m, 1, random);
    const size = Object.keys(t.setting).length;
    const gone = t.tray.length;
    assert.ok(gone >= 2 && gone < size / 2, `${gone} of ${size}`);
    assert.equal(t.laid.length, places * size - gone);
    assert.equal(t.gaps.length, gone);
    assert.equal(new Set(t.laid.map((l) => `${l.at.x},${l.at.y}`)).size, t.laid.length, 'nothing laid twice');
    assert.equal(t.plates.filter((_, i) => t.laid.filter((l) => l.plate === i).length < size).length, 1);
    setTable(t);
    assert.ok(t.done && t.mistakes === 0 && t.gaps.length === 0);
    assert.equal(t.laid.length, places * size);
  }
});

test('what was taken goes back from the outside in, and the glass last', () => {
  const setting = settingFor(menu);
  let seed = 7;
  const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const seen = new Set<Spot>();
  for (let i = 0; i < 200; i++) {
    const taken = pilfer(setting, random);
    taken.forEach((s) => seen.add(s));
    assert.ok(taken.at(-1)!.startsWith('above'));
    const out = taken.slice(0, -1).map((s) => Math.abs(SPOTS[s].x));
    assert.deepEqual(out, [...out].sort((a, b) => b - a));
  }
  assert.equal(seen.size, Object.keys(setting).length, 'anything might go');
});

test('even somebody who only guesses gets there in the end', () => {
  const table = new Table(def, menu);
  const { spots } = table;
  let seed = 7;
  const random = (n: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  for (let guesses = 0; guesses < 2000 && !table.done; guesses++) {
    Object.assign(table.hand, table.spotAt(table.plates[random(2)]!, spots[random(spots.length)]!));
    table.step({ ...still, drop: true }, DT);
    for (let t = 0; t < TABLE.wobble + 0.1; t += DT) table.step(still, DT);
  }
  assert.ok(table.done && table.mistakes > 0, `${table.tray.length} left`);
});
