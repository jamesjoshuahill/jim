# oliver: design

## What the user asked for

- A 2D browser game like Sneaky Sasquatch, set in Victorian England in the spirit of Oliver Twist.
- You play a 10-year-old child, the cheekiest one in the workhouse.
- It starts with escaping from the workhouse without being caught by the staff or the police.
- After that you do tasks to get better off in the world. Jobs unlock more tasks, and more people who trust you. An example job is servant in a posh house.
- In a later phase circus criminals might kidnap you, and you have to escape from the circus.

## Decisions

- **Keyboard, 2D, browser.** Phaser, TypeScript and Vite.
- **The player's character is Oliver.** The user uses the name.
- **Everything is original.** Characters, names, art and story are inspired by Sneaky Sasquatch and Oliver Twist, never copied from them.
- **Cheeky and suitable for children.** Being caught is funny or tense, never violent. Grown-ups are pompous rather than cruel.
- **Being caught hurts, but never traps you.** The user asked for real punishments after playing the first versions, which had none. The staff put you back to bed, take the key (and lock the gate), cane you, which costs energy, and lock away one supper. The constable only marches you back to the gate, and shares his sandwich if you are hungry, because there is no food in the street. You keep your pockets and finished chores.
- **The cane is heard about, never shown.** It is one line of text and its cost is tiredness.
- **Rules are separate from drawing.** `src/sim` has all the game rules and never imports Phaser, so they are tested with `node --test`. Scenes draw the `World` and turn its events into sounds and speech bubbles.
- **No asset files.** Art is drawn in code (`src/art`) and sounds come from oscillators (`src/sound.ts`), so there is nothing to license.
- **Levels are data.** A `LevelDef` is a text map of walls and ground, plus props, people, food and signs. The legend is in `src/sim/place.ts`.
- **Objects are not on a grid.** The user found the first version toy-like and its grid of objects restrictive. Props (`src/sim/props.ts`) are circles and boxes with real sizes, standing anywhere at any angle, and walking, seeing and path-finding all use those shapes.
- **The look is hand-painted, not cartoon.** The user wants it real, like Sneaky Sasquatch: natural proportions, muted colours, shading instead of outlines, lamplight at night. Every prop is painted as a solid thing seen from above and in front.
- **Space is the use key**, held down to work. E eats.
- **No headings or speech in all capitals.**
- **Music is composed in code** (`src/music.ts`): a slow, creepy music box while you sneak, and a fast chase tune the moment anyone gives chase.

## Phase 1: the workhouse escape (built)

The route: dormitory, pinch the key from the Master's office, dining hall or mill, yard, gate, street. The whole far end of the street is the way out.

| Who | Where | Habit |
| --- | --- | --- |
| Matron Thistlewick | Corridor | Paces up and down, and peeks into the dormitory |
| Mrs Dripping | Kitchen | Mostly watches her stove |
| Mr Grubbins | Office | Asleep beside the key until a noise wakes him. Once the key is gone he wakes, blinks for a moment, then paces his office |
| Mr Threadgold | Mill | The overseer: walks among the looms |
| Old Clankett | Yard | Does the rounds with a lantern |
| Constable Plumley | Street | Walks the beat along the street |

The other children:

| Who | Where | What they do |
| --- | --- | --- |
| Pip | Dormitory | Whistles a warning when Matron comes near |
| Dot | Dormitory | Gives tips |
| Tuck | Dining hall | Saved you some bread |
| Florrie | Dining hall | Scrubs the floor, gives tips |
| Nell | Mill | Makes a racket to draw the staff to her |
| Wick | Yard | Makes a racket to draw Old Clankett to him |
| Snitchley | Dining hall and corridor | The bully: if he sees you he runs to tell the nearest grown-up, who comes to where you were |

Friends never tell. Snitchley can be bought off with food for a while, even on his way to tell, and you can outrun him.

How sneaking works:

- Grown-ups see in the cone drawn in front of them. Walls, cupboards, crates, trees and hanging sheets block it; beds and tables do not.
- Being seen fills a meter, faster when you are near. When it is full they chase. They are faster than walking and slower than running.
- Hiding places (any empty bed, cupboards, washing baskets, barrels, bushes) make you invisible, unless a chaser is watching you climb in.
- Running is noisy. So are the raspberry (free) and thrown food, and whoever comes for the food stops to eat it and notices nothing but you bumping into them.
- The dinner bell brings all the staff to the dining hall, but not the constable.
- Staff never go through the gate, even when it is open.

Hunger: a tummy bar drains slowly, and faster when running. It sets how fast you walk, run and work (`src/sim/hunger.ts`).

Chores are optional and pay in food, with a plum pudding for finishing them all: mend three looms, crouching beside them (the user did not want hiding under them), scrub three floors, stir the gruel, and carry firewood and a pail of water from the yard to the kitchen. Grown-ups who see you at it tell you to hurry up. The user found it unfair to be caught doing a chore, so staff and Snitchley ignore you the whole time you are beside an unfinished one, for a few seconds after finishing it, and while you carry firewood, and a "Hard at work" tag at Oliver's feet shows it, fading as the last few seconds run out. Running about your chores gets you told off, not followed: it used to draw people who then ignored you, which made no sense. Firewood is no excuse in the Master's office or at the gate end of the yard (`offLimits`), or it would be a free pass to the key and the gate. A chore does not save you once a chase is on, and never excuses stealing: any of the staff who sees you pinch food or the key gives chase at once.

All the numbers are in `TUNING` in `src/sim/world.ts`. `test/workhouse.test.ts` plays the whole level with a careful and a careless player: the first must always get out, the second must usually be caught. It also checks that everything can be reached, so props can be moved about safely. Run it after changing the map, the patrols or the numbers.

## Later phases (not built)

1. **Getting on in the world.** Odd jobs in the streets, then better ones such as servant in a posh house. Jobs unlock more tasks and win people's trust, and trust opens new places and jobs.
2. **The circus.** Circus criminals may kidnap you, and you escape from the circus. This can reuse the sneaking rules with a new `LevelDef`.

What they will need that is not there yet:

- Progress that lasts between levels (money, trust, jobs) and saving it. `World` covers one visit to one level, so this belongs beside it, not in it.
- Goals per level. `objective()` in `src/sim/story.ts` knows only the workhouse's key, gate and exit.
- A choice of level. `BootScene` and `PlayScene` name `workhouse` directly.
