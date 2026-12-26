# oliver: design

## What the user asked for

- A 2D browser game like Sneaky Sasquatch, set in Victorian England in the spirit of Oliver Twist.
- You play a 10-year-old child, the cheekiest one in the workhouse.
- It starts with escaping from the workhouse without being caught by the staff or the police.
- After that you do tasks to get better off in the world. Jobs unlock more tasks, and more people who trust you. An example job is servant in a posh house.
- In a later phase circus criminals might kidnap you, and you have to escape from the circus.

## Decisions

- **Keyboard, 2D, browser.** Phaser, TypeScript and Vite.
- **Everything is original.** Characters, names, art and story are inspired by Sneaky Sasquatch and Oliver Twist, never copied from them.
- **Cheeky and suitable for children.** Being caught is funny or tense, never violent. Grown-ups are pompous rather than cruel.
- **Being caught costs time, not progress.** You go back to bed, or back to the gate once you have reached the street. You keep the key, the open gate and your food.
- **Rules are separate from drawing.** `src/sim` has all the game rules and never imports Phaser, so they are tested with `node --test`. Scenes draw the `World` and turn its events into sounds and speech bubbles.
- **No asset files.** Art is drawn in code (`src/art`) and sounds come from oscillators (`src/sound.ts`), so there is nothing to license.
- **Levels are data.** A `LevelDef` is a text map plus people, food and signs. `src/sim/tiles.ts` is the map legend.

## Phase 1: the workhouse escape (built)

The route: dormitory, pinch the key from the Master's office, dining hall or laundry, yard, gate, street, alley.

| Who | Where | Habit |
| --- | --- | --- |
| Matron Thistlewick | Corridor | Paces up and down, and peeks into the dormitory |
| Mrs Dripping | Kitchen | Mostly watches her stove |
| Mr Grubbins | Office | Asleep beside the key until a noise wakes him |
| Old Clankett | Yard | Does the rounds with a lantern |
| Constable Plumley | Street | Walks the beat between the gate and the alley |

How sneaking works:

- Grown-ups see in the cone drawn in front of them. Walls, cupboards, crates and hanging sheets block it; beds and tables do not.
- Being seen fills a meter, faster when you are near. When it is full they chase. They are faster than walking and slower than running.
- Hiding places make you invisible, unless a chaser is watching you climb in.
- Running is noisy. So are the raspberry (free) and thrown food, and whoever comes for the food stops to eat it and notices nothing but you bumping into them.
- The dinner bell brings all the staff to the dining hall, but not the constable.
- Staff never go through the gate, even when it is open.

All the numbers are in `TUNING` in `src/sim/world.ts`. `test/workhouse.test.ts` plays the whole level with a careful and a careless player: the first must always get out, the second must usually be caught. Run it after changing the map, the patrols or the numbers.

## Later phases (not built)

1. **Getting on in the world.** Odd jobs in the streets, then better ones such as servant in a posh house. Jobs unlock more tasks and win people's trust, and trust opens new places and jobs.
2. **The circus.** Circus criminals may kidnap you, and you escape from the circus. This can reuse the sneaking rules with a new `LevelDef`.

What they will need that is not there yet:

- Progress that lasts between levels (money, trust, jobs) and saving it. `World` covers one visit to one level, so this belongs beside it, not in it.
- Goals per level. `objective()` in `src/sim/story.ts` knows only the workhouse's key, gate and exit.
- A choice of level. `BootScene` and `PlayScene` name `workhouse` directly.
