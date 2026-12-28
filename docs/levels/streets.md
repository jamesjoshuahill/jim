# Level 2: the streets of London

The rules every level shares are in [DESIGN.md](../DESIGN.md).

## Decisions the user made

These came from the user, mostly after playing. Ask before changing one.

- The next level is the streets. Jim asks people for jobs that pay small coins, and finishing all six ends the level: find something lost, sell things, deliver, beat carpets, polish boots, sweep a chimney.
- Anyone can be asked. Some who are hiring give clues in how they look.
- Selling means finding willing buyers. Nobody can be asked twice.
- Money buys only food, at market stalls. Jim can also steal food and pick pockets, by creeping up behind and holding Space.
- The police want him only if he steals, and stay suspicious for a while after losing him. Only they and the victim care, not other passers-by.
- Being caught means a smack, less strength, some food lost and stolen coins taken. Earned coins are safe.
- Friendly street kids distract the police, give tips about jobs and hide him in their den.
- The chimney is climbed inside, in its own scene. A slip slides him down a bit, and he cannot fail.
- It is foggy daytime throughout, with no evening, to keep it simple.
- It ends with a feast in the den, then a letter offering a place as servant in a posh house.
- Escaping the workhouse leads straight on. The browser remembers, and the title then offers either level.

## How it works

Jim starts at the foggy end of Grimstone Road. He asks people for work, does six jobs in any order, and goes back to the den for supper and a letter.

| Job | Who asks, and where | Pay |
| --- | --- | --- |
| Find the lost dog | Mrs Loveday, Grimstone Road | 3 |
| Sell five newspapers | Mr Inkpen, corner of the market | 3 |
| Deliver the parcel | Miss Buttons, Tanner Street, for Captain Barnacle | 2 |
| Beat the carpets | Mrs Brisket, the washing yard | 3 |
| Polish the boots | Sir Percy Puddleby, the Green | 2 |
| Sweep a chimney | Mr Flue, Tanner Street, for the house with the red door | 3 |

| Who else | What they do |
| --- | --- |
| Constables Plumley and Nettle | Walk rounds, one low and one high. They ignore Jim until he steals |
| Mags, Grimstone Road | Tips: whom to ask, and how to do the job in hand |
| Jem, the market | Makes a racket to draw the constables to him |
| Sprat, the den | Explains the den |
| Nan Pippin, Mr Spud, Mrs Crumb | Sell an apple for 1, a hot potato for 2 and a pork pie for 3 |
| Seven passers-by | No work, but they may buy a newspaper, and most have a pocket |

How it works (`src/sim/street.ts`, owned by `World` when a level has a `street`):

- **Where you stand decides what Space does.** In front of someone you ask, sell or buy. Behind them you pinch, by holding Space for a second and a half. The prompt says which. Only tapping Space behind someone makes them turn round, so nobody steals by accident.
- **A victim shouts** if you bump into them, run, or are in view when they turn. Constables in earshot come, and know whom to look for. A pale cone shows what someone near you can see.
- **A constable who sees a theft** gives chase. One who loses you stays suspicious for 45 seconds, with an orange cone, and forgets four times faster while you hide in the den. As in the workhouse, hiding does not work while he is watching you climb in.
- **Caught** means a smack told in one line, 30 strength (never below 20), one food and all stolen coins. The job in hand and earned coins are kept. Stolen coins are spent first.
- **A suspicious constable leaves a child who is beating or polishing alone**, as the staff do in the workhouse. Carrying a parcel is no excuse.
- **Running is not suspicious here**, unless a constable is already after you.
- **The arrow helps only when Jim knows the way.** Otherwise you use the descriptions and the kids' tips.
- **Nobody gets stuck.** Every job can be done while famished, and a street kid shares one crust with someone very hungry.

The chimney (`src/sim/chimney.ts`, drawn by `src/scenes/ChimneyScene.ts`) runs on its own while the street stands still:

- Climb, and hold Space to brush eight sooty patches. You cannot get out until all are done. A gauge at the side shows which are left.
- Dust trickles for about a second before soot falls. A hit slides you down a little, never below the hearth, so it cannot be failed.
- Ledges block the way up, and keep soot off anyone under them.
- Jim cannot go up while a constable is chasing him. The street stands still meanwhile, so it would freeze the chase and drop him back into it.
- It takes a careful player about a minute. The numbers are in `FLUE`, and `test/chimney.test.ts` sweeps it with careful and careless climbers.

The ending (`src/scenes/SupperScene.ts`) is supper with Jem, Mags, Sprat and Biscuit the dog, then a letter from Mr Starch, the butler of Larkspur House, offering a place as a servant. Those names, and the letter, are the agent's choices. Its last line depends on whether Jim stole anything.
