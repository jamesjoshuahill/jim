# Jim: design

This file covers the whole game. Each level has its own file, with what the user decided about it and how it works:

1. [The workhouse](levels/workhouse.md) (built)
2. [The streets of London](levels/streets.md) (built)
3. [Larkspur House](levels/house.md) (built)

## What the user asked for

- A 2D browser game like Sneaky Sasquatch, set in Victorian England in the spirit of Oliver Twist.
- You play a 10-year-old child, the cheekiest one in the workhouse.
- It starts with escaping from the workhouse without being caught by the staff or the police.
- After that you do tasks to get better off in the world. Jobs unlock more tasks, and more people who trust you. An example job is servant in a posh house.
- In a later phase circus criminals might kidnap you, and you have to escape from the circus.

## Decisions the user made

These came from the user, mostly after playing. Ask before changing one.

**The game**

- It is called Jim, with a capital J, and so is the character you play. (The npm package and the folder stay lowercase.) Both were called Oliver until the user renamed them.
- 2D, in the browser, played with the keyboard.
- Characters, names, art and story are original: inspired by Sneaky Sasquatch and Oliver Twist, never copied from them.

**Look and sound**

- Real, not toy-like, in the way of Sneaky Sasquatch. The first version had thick outlines, big heads and objects on a grid, and the user disliked it.
- Objects are not placed on a grid. Beds are full length and the well is round.
- Hiding places are not marked by an odd colour: purple beds confused the user. Any empty bed will do.
- No headings or speech in all capitals. The ending says "You've escaped!".

**Controls and hunger**

- Space is the use key in every hint.
- You eat to fill up. Being full makes you move and work faster, and being hungry makes you slow.
- The progress bar and the "Hard at work" tag sit beside Jim, not in a corner, and the tag fades after a chore.

**Publishing**

- The game is published on GitHub Pages, at https://jamesjoshuahill.github.io/jim/, the same way as the user's game tumble. Every push to `main` tests, builds and publishes it (`.github/workflows/pages.yml`), so merging into `main` puts it live.

## Decisions made while building

These are the agents' own choices. Change them if you have a good reason.

- **Rules are separate from drawing.** `src/sim` has all the game rules and never imports Phaser, so they are tested with `node --test`. Scenes draw the `World` and turn its events into sounds and speech bubbles.
- **No asset files.** Art is drawn in code (`src/art`), and sounds (`src/sound.ts`) and music (`src/music.ts`) come from oscillators, so there is nothing to license.
- **It must look right without WebGL too.** A browser can stop providing it, as Safari did for the user until it was restarted, and Phaser then draws with a plain canvas. Phaser wrongly thinks that cannot multiply colours, which hid every level behind its own light, so `BootScene` puts that right. Check any new blend mode both ways.
- **Levels are data.** A `LevelDef` is a text map of walls and ground, plus props, people, jobs, food and signs. The legend is in `src/sim/place.ts`. Walls still follow the map's squares. All the levels are listed in `src/sim/levels/index.ts`. Keep a map within 40 by 36 tiles: the ground is one picture, already 3840 pixels wide, and many graphics cards stop at 4096.
- **Painted-on things are data too.** Windows, candles, notices, shops, roofs and roads are in `src/art/scenery.ts`, one entry per level. Each level's pictures are drawn the first time it is played (`src/scenes/pictures.ts`).
- **Props are shapes.** Each one in `src/sim/props.ts` is a circle or a box with a real size. Walking, seeing and path-finding all use those shapes.
- **Cheeky and suitable for children.** Grown-ups are pompous rather than cruel. The cane is one line of text and is never shown.
- **E eats, Q throws**, both from the top of the pocket.
- **Difficulty is measured, not guessed.** `test/workhouse.test.ts` plays the whole level with a careful and a careless player. The careful one must always get out, and the careless one must be caught in more than half the runs. If a change breaks that, adjust the level before loosening the test.

## Rules the levels share

A level's own file says where it differs.

- Grown-ups see in the cone drawn in front of them. Walls, cupboards, crates, trees and hanging sheets block it; beds and tables do not.
- Being seen fills a meter, faster when you are near. When it is full they chase. They are faster than walking and slower than running.
- Hiding places (any empty bed, cupboards, baskets, barrels, bushes) make you invisible, unless a chaser is watching you climb in.
- Running is noisy. So are the raspberry (free) and thrown food, and whoever comes for the food stops to eat it and notices nothing but you bumping into them.

Hunger: a tummy bar drains slowly, and faster when running. It sets how fast you walk, run and work (`src/sim/hunger.ts`).

The numbers are in `TUNING` in `src/sim/world.ts`. The tests also check that everything can be reached, so props can be moved about safely.

`src/save.ts` remembers which levels are open, and the title offers them. It still reads progress saved under the old names, `oliver.open` and `oliver.house`, when there is none under `jim.open` and `jim.house`.

## Later phases (not built)

1. **The circus.** Signor Bombazine has carried Jim off at the end of the house, and he escapes from the circus. This can reuse the sneaking rules with a new `LevelDef`.

What they will need that is not there yet:

- Progress carried from one level to another, such as money and trust. The house saves its own; anything shared belongs in `src/save.ts` too, not in `World`, which covers one visit to one level.
