import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEW_SERVANT, readState } from '../src/sim/house.ts';
import { house } from '../src/sim/levels/house.ts';
import { TRAINING, TRICKS, Training, type TrainingEvent, type Trick, planLesson } from '../src/sim/mouse.ts';
import { DT } from './helpers.ts';

/** Plays a lesson with whatever signal `player` gives at each step. */
function teach(t: Training, player: (t: Training) => Trick | null): { events: TrainingEvent[]; seconds: number } {
  const events: TrainingEvent[] = [];
  let seconds = 0;
  for (; !t.done && seconds < 300; seconds += DT) events.push(...t.step(player(t), DT));
  return { events, seconds };
}
const right = (t: Training): Trick | null => (t.heeding ? t.things[t.next]!.trick : null);

test('each of the first nights teaches a new trick, and later ones mix them all', () => {
  for (const random of [Math.random, () => 0, () => 0.999]) {
    TRICKS.forEach((trick, night) => {
      const lesson = planLesson(night, random);
      assert.equal(lesson.length, TRAINING.things);
      assert.equal(lesson[0], trick);
      assert.ok(lesson.every((other) => TRICKS.indexOf(other) <= night), 'nothing she has not been taught');
    });
    for (const night of [3, 40]) {
      const lesson = planLesson(night, random);
      assert.equal(lesson.length, TRAINING.things);
      for (const trick of TRICKS) assert.ok(lesson.includes(trick), trick);
    }
  }
});

test('the right signals take her to the cheese without a muddle, and quickly', (c) => {
  const t = new Training(planLesson(3, Math.random));
  const { events, seconds } = teach(t, right);
  c.diagnostic(`${seconds.toFixed(0)}s`);
  assert.equal(t.neat, TRAINING.things);
  assert.equal(events.filter((e) => e.type === 'did').length, TRAINING.things);
  assert.equal(events.at(-1)?.type, 'finished');
  assert.ok(seconds < 20, 'it is late');
});

test('there is time to see the thing coming and press the key', () => {
  assert.ok((TRAINING.near - 0.5) / TRAINING.speed > 0.75);
  assert.ok(TRAINING.back > TRAINING.near, 'another go starts before she heeds');
});

test('a wrong signal or none is a muddle, and then she has another go', () => {
  for (const first of ['twirl', null] as const) {
    const t = new Training(['hop', 'hop']);
    const { events } = teach(t, (now) => (now.next === 0 && !now.muddled ? (now.heeding ? first : null) : right(now)));
    assert.deepEqual(events.map((e) => e.type), ['muddled', 'did', 'did', 'finished']);
    assert.equal(t.neat, 1);
    assert.deepEqual(events[0], { type: 'muddled', why: first ? 'wrong' : 'missed' });
  }
});

test('a signal much too soon only puzzles her', () => {
  const t = new Training(['hop']);
  assert.deepEqual(t.step('hop', DT), [{ type: 'puzzled' }]);
  const { events } = teach(t, right);
  assert.deepEqual(events.map((e) => e.type), ['did', 'finished']);
  assert.equal(t.neat, 1);
});

test('lessons are remembered, and saves from before there were any still work', () => {
  const read = (state: object) => readState(JSON.parse(JSON.stringify(state)), house.house);
  assert.deepEqual(read(NEW_SERVANT), NEW_SERVANT);
  assert.equal(read({ ...NEW_SERVANT, lessons: 2 })?.lessons, 2);
  for (const lessons of [-1, 'two', 1.5]) assert.deepEqual(read({ ...NEW_SERVANT, lessons }), NEW_SERVANT, 'nonsense is no reason to lose the rest');
});
