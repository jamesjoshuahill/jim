# Jim: design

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
- Scary background music in the workhouse, which turns fast when you are spotted.
- No headings or speech in all capitals. The ending says "You've escaped!".

**Being caught**

- It has real punishments: you lose the key, you are caned, which makes you tired, and there is less food to find.
- The dialogue shows a portrait of whoever caught you, and the key on its hook if it was taken off you.

**Hunger and chores**

- You eat to fill up. Being full makes you move and work faster, and being hungry makes you slow.
- The laundry became a mill with looms to mend. Jim crouches beside a loom; he does not hide under it.
- Being caught while doing a chore is unfair, so chores keep you safe, unless you are already being chased. The user chose this over a chore also ending a chase.
- Stealing is never excused: a cook who sees you take food tries to catch you, even if you carry firewood.
- The progress bar and the "Hard at work" tag sit beside Jim, not in a corner, and the tag fades after a chore.
- Grown-ups who see you at a chore tell you to hurry up. The cook tells you to keep your hands off the food after a delivery to her kitchen.

**People**

- The workhouse is full of children. Most are friends. The bully tells the staff on you, and sneers when you pass carrying something. The user thinks he is great, so keep him.
- A grown-up walks through the mill.
- Taking the key wakes the Master, who then walks around his office.

**Controls and map**

- Space is the use key in every hint.
- The whole end of the street is the way out, because a corner was not obvious enough.

**The streets of London**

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

**Larkspur House**

- The next level is the posh house. Jim starts as milk boy at the back door and works four days, with a verdict from the butler each bedtime.
- A good day means promotion, with better jobs and more pay. A bad day means going down a rank.
- Setting the table is different each time. The clue is a menu, not a picture of a place laid out: for example carrot soup (soup spoon), roast chicken (knife and fork), sticky toffee pudding (dessert fork and dessert spoon).
- Cutlery is laid working inwards towards the plate, course by course, so the pudding's is nearest the plate. Forks go on the left, knives and spoons on the right.
- There is always wine and water. The wine glass goes above the main course knife, and the water glass to the right of it.
- Setting the table, carrying the tea tray and dressing the gentleman are small games. Other jobs, such as making the fire, are hold Space.
- On one trip with the tray there is never more than one footman trying to trip Jim, or more than one cat: two of either looked odd. The user asked for another kind of trip hazard as well.
- The front door is in the outside wall, at the right-hand end of the front hall, not in the middle of the house.
- The attic is cut up into bedrooms, one for each servant, and Jim's is the smallest. At bedtime the others are seen asleep in theirs, and the bedtime picture shows Jim in his bed.
- Jim's clothes go with his job: decent clothes as a hall boy, a footman's uniform as a footman, and a smart suit as the gentleman's helper.
- The gentleman's things are all what a Victorian gentleman would wear: nothing modern, and nothing that looks like a woman's. The first outfit for the duchess, in plum with fluffy trimmings, did.
- Some rooms are forbidden until he is promoted. Only some jobs are timed, by a bell.
- Every day has a bedtime deadline, with a clock on screen. Work left undone when it strikes makes a bad day, and he goes down a rank. Days used to have no limit, and the user always had time to finish and could not tell how long was left.
- Being caught in a forbidden room or pinching means a black mark and losing what he pinched. Three make a bad day.
- Being seen running, eating or blowing a raspberry is a black mark too. The gentleman tells Jim off for them as well, and the user suggested a worse punishment there. How many marks he has must be easy to see at a glance.
- Running is loud: nobody in the same room, the butler above all, can fail to notice it.
- A snooty footman is his rival: he hides things, blames Jim and is never sorry. He gets his comeuppance with a trifle.
- The gentleman is mysterious. His secret is that he was a workhouse boy too.
- Jim meets the pedlar outside on his first morning as milk boy, as nothing else would lead him past her after work.
- Wages buy things that help, things for Jim's attic room (above all a pet mouse), and food from the cook.
- It ends with the secret, then a grand dinner party that uses every job and cannot demote him. A guest who talks of the circus sends him to a carriage for a present, and kidnaps him.

**Publishing**

- The game is published on GitHub Pages, at https://jamesjoshuahill.github.io/jim/, the same way as the user's game tumble. Every push to `main` tests, builds and publishes it (`.github/workflows/pages.yml`), so merging into `main` puts it live.

## Decisions made while building

These are the agents' own choices. Change them if you have a good reason.

- **Rules are separate from drawing.** `src/sim` has all the game rules and never imports Phaser, so they are tested with `node --test`. Scenes draw the `World` and turn its events into sounds and speech bubbles.
- **No asset files.** Art is drawn in code (`src/art`), and sounds (`src/sound.ts`) and music (`src/music.ts`) come from oscillators, so there is nothing to license.
- **Levels are data.** A `LevelDef` is a text map of walls and ground, plus props, people, jobs, food and signs. The legend is in `src/sim/place.ts`. Walls still follow the map's squares. All the levels are listed in `src/sim/levels/index.ts`. Keep a map within 40 by 36 tiles: the ground is one picture, already 3840 pixels wide, and many graphics cards stop at 4096.
- **Painted-on things are data too.** Windows, candles, notices, shops, roofs and roads are in `src/art/scenery.ts`, one entry per level. Each level's pictures are drawn the first time it is played (`src/scenes/pictures.ts`).
- **Props are shapes.** Each one in `src/sim/props.ts` is a circle or a box with a real size. Walking, seeing and path-finding all use those shapes.
- **Cheeky and suitable for children.** Grown-ups are pompous rather than cruel. The cane is one line of text and is never shown.
- **Punishment never traps you.** You keep your pockets and finished chores, and the cane leaves you some energy. The constable only takes you back to the gate, and shares his sandwich: without it, tired players were caught in the street for ever.
- **All the staff chase a thief**, not only the cook, and for the key as well as food.
- **Carrying something is no excuse** in the Master's office or at the gate end of the yard (`offLimits`), or it would be a free pass to the key and the gate.
- **Running about your chores gets you told off, not followed.** It used to draw people who then ignored you, which looked like a chase that never ended.
- **E eats, Q throws**, both from the top of the pocket.
- **Difficulty is measured, not guessed.** `test/workhouse.test.ts` plays the whole level with a careful and a careless player. The careful one must always get out, and the careless one must be caught in more than half the runs. If a change breaks that, adjust the level before loosening the test.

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
- Hiding places (any empty bed, cupboards, baskets, barrels, bushes) make you invisible, unless a chaser is watching you climb in.
- Running is noisy. So are the raspberry (free) and thrown food, and whoever comes for the food stops to eat it and notices nothing but you bumping into them.
- The dinner bell brings all the staff to the dining hall, but not the constable.
- Staff never go through the gate, even when it is open.

Hunger: a tummy bar drains slowly, and faster when running. It sets how fast you walk, run and work (`src/sim/hunger.ts`).

Chores are optional and pay in food, with a plum pudding for finishing them all:

| Chore | Where |
| --- | --- |
| Mend three looms | Mill |
| Scrub three floors | Dining hall and corridor |
| Stir the gruel | Dining hall |
| Carry firewood | From the yard to the kitchen range |
| Carry a pail of water | From the well to the kitchen sink |

Staff and Snitchley ignore you while you are beside an unfinished chore, while you carry something for one, and for a few seconds after finishing. Any of the staff who sees you pinch food or the key gives chase at once.

All the numbers are in `TUNING` in `src/sim/world.ts`. The tests also check that everything can be reached, so props can be moved about safely.

## Phase 2: the streets of London (built)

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

`src/save.ts` remembers which levels are open, and the title offers them. It still reads progress saved under the old names, `oliver.open` and `oliver.house`, when there is none under `jim.open` and `jim.house`.

## Phase 3: Larkspur House (built)

The whole plan is in [HOUSE.md](HOUSE.md). Jim starts in the yard, does the jobs for his rank in any order, and climbs to the attic to bed. The floors are bands of one map, joined by the back stairs.

| Rank | Pay | Jobs | Newly allowed |
| --- | --- | --- | --- |
| Milk boy | 2 | Carry in the milk, scrub the scullery, polish the boots | Kitchen, scullery, servants' hall, attic |
| Hall boy | 3 | Carry coal and light the fires, polish the brass, set the table | Front hall, dining room |
| Footman | 5 | Set the table for four, tea in the drawing room (bell), answer the front door (bell) | Drawing room, library |
| Gentleman’s helper | 8 | Dress the gentleman, tea in the study (bell), find his spectacles, wind the clocks | Bedroom, study |

| Who | Where | Habit |
| --- | --- | --- |
| Mr Starch, butler | Servants' hall and hall | Keeps the book of black marks |
| Mrs Bundle, housekeeper | Upstairs rooms | Does the rounds, dusting |
| Mrs Suet, cook | Kitchen | Mostly watches her stove |
| Crispin Sneed, footman | Hall, stairs, library and drawing room | The rival. Tells the butler if he sees Jim somewhere forbidden. Food keeps him quiet for a while |
| Dilly, scullery maid | Scullery | A friend: porridge and tips |
| Bert | Yard | A friend: makes a racket |
| The gentleman | Bedroom and study | Minds bad manners but not trespassing, and says odd things. Stays by his mirror until he is dressed. Jim is not told his name, Barnaby Larkspur, until the finale |
| Peg Tuppence, pedlar | Yard | Comes when the day's jobs are done. On the first morning she is there already, to say who she is |

How it works (`src/sim/house.ts`, owned by `World` when a level has a `house`):

- **The jobs go with the rank, not the number of the day.** A demoted Jim does the lower rank's jobs again, and the days keep counting.
- **His clothes** are `DayDef.wears`, so they change in the morning with the rank, and a demotion takes them away. A milk boy still wears his own old clothes. The footman's uniform is the same livery as Sneed's, without the wig. Each outfit is a style in `src/art/people.ts`, used in the house, the tea tray game and on the title screen. In bed he always wears a nightcap.
- **Staff ignore him where he is allowed.** In a forbidden room, or when they see him pinch, they chase. Stairs and doorways are always allowed, so nobody is caught for passing by. A tag beside him says when he is not allowed in a room.
- **Caught** means a black mark, losing what he pinched, and being marched back to the servants' hall. There is no cane and no loss of strength here.
- **Seen running** by the staff, for a third of a second or more, is a black mark on the spot, with no chase (`watchForRunning`). At most one every 6 seconds. Stopping when told off costs nothing. Bad manners do not count during a chase, or with the staff in a forbidden room, where being caught already costs a mark, and Sneed does not count as staff.
- **Bad manners** (`House.misbehave`) are running, eating and blowing a raspberry. They count if somebody is looking, or is within 2 tiles, even behind their back. Eating what he bought or was given counts too, so he has to find a quiet corner. Two raspberries are two marks.
- **In front of the gentleman** they cost two marks (`KidDef.minds`), as the agent's answer to "maybe the punishment should be worse". He minds them even in a room Jim may not enter, and his cone is drawn like the staff's.
- **Running is heard** by everybody in the same room, however big, and 7 tiles off elsewhere in the house. Whoever hears it tells him off and looks round, so if he runs on they see him. In soft slippers only the distance counts, and it is halved. The workhouse and the streets keep their quieter running, as their difficulty is measured with it.
- **The attic** is seven bedrooms along a passage, made by `bedrooms()` in `src/sim/levels/house.ts` from thin `partition` props, as walls a whole square thick would leave no room. Nothing can be reached through one (`Place.walledOff`). A `bed` whose `id` is a person's is theirs. All the attic is allowed, and servants work all day, so nobody is in bed until Jim is.
- **Bedtime** starts with `PlayScene.lightsOut()`: a few seconds looking along the dark attic with everybody asleep, which Space cuts short. Then come the picture of Jim's room and the butler's book (`BedtimeScene`).
- **Three marks** send him straight to bed. A bad day pays nothing and takes him down a rank, but never below milk boy, and never touches coins he already has.
- **Going to bed with jobs undone** gets one warning first.
- **The clock** (`DayDef.length`, `House.timeLeft`) runs from morning to bedtime: 2:30, 4:00, 3:00 and 4:00 for the four ranks. Jim worries aloud with 30 seconds left. It stops once all the work is done, so there is time for the pedlar and the clues. Small games use it up and show it too, but the shop does not. If bedtime passes during a small game, that job still counts. The lengths come from the measured players: a dutiful one who first wastes a quarter of the day must finish, as must a famished one, and one who wastes three quarters must not (`test/larkspur-dawdling.test.ts`).
- **Each day is a fresh `World`,** built from the level and the saved state (`HouseState`). It is saved at bedtime, so reloading in the middle starts that day again. Nonsense in storage is ignored, and blocked storage only means it lasts for the visit.
- **Bells** (`DayDef.bells`) ring one at a time, and early if there is nothing else to do. The job cannot be started before. Late means one black mark, and the job still has to be done. A small game uses up time only on its own bell.
- **Sneed** sneaks off once a day, 12 seconds after a job is finished, to undo the part of it furthest from Jim. Being near him with a clear view stops him for the day. He never touches timed jobs, and never spoils anything once all the work is done, so nobody is dragged back from bed. A table he has muddled needs one place setting, not all of them.
- **Silver spoons** sell for 3. When the butler passes where one was, he misses it, and then he chases Jim anywhere until the spoon is sold or taken back. So it is safest to pinch them last.
- **The pedlar and the cook** sell in `src/scenes/ShopScene.ts`, with prices in `src/sim/levels/house.ts`. Today's wages arrive at bedtime, so they are spent from the next day. The mouse costs 5, which is the first two days' wages.
- **Meeting the pedlar** (`House.meetPedlar`): on day 1 she waits in the yard, speaks once Jim has had his first words and is near, and goes when he is indoors and too far off to see it. She comes back when the jobs are done, as on every day.
- **The soft slippers** halve the noise of running, and the deep pocket keeps one pinched thing when he is caught, a spoon first.
- **Clues** twinkle, one for each rank, in rooms he may enter. The one found today is what he thinks about at bedtime.
- **The spectacles** are in one of three places, a different one each day, with a hint and no arrow.
- **Difficulty is measured** in `test/larkspur-*.test.ts`: a dutiful player must always be promoted, even while famished, and a reckless one usually has a bad day. By the last day no room is forbidden, so there a reckless player fails mostly by leaving the work undone.

Setting the table (`src/sim/table.ts`, drawn by `src/scenes/TableScene.ts`) is a small game. `planMenu()` picks a starter, a main course and a pudding from `DISHES`, never a dish from the menu before, and `settingFor()` works out the one right setting. Some puddings need only a fork or a spoon, and a starter may use the same cutlery as the main course, so the menu has to be read. The sides of a plate offer only as many spots as they need, so there is never a gap to puzzle over. The card also gives Mr Starch's rules. A table that Sneed has muddled gets a new menu too. `PlayScene.playSmallGame()` launches it, the others and the chimney. The house stands still meanwhile. Wrong pieces wobble and come back, so it cannot be failed, and he cannot start it while being chased.

Carrying the tea (`src/sim/tray.ts`, `src/scenes/TrayScene.ts`) starts at the tray in the kitchen and ends with Jim upstairs. He walks by himself and the player leans to keep the tray level, over a rucked-up rug and past a cat. On the last day, and with the trifle, there is a soapy puddle too: he skids across it nearly twice as fast, with a jolt to the tray. Holding Space stands still and steadies it. A spill only costs time. The numbers are in `TRAY`.

Dressing the gentleman (`src/sim/wardrobe.ts`, `src/scenes/WardrobeScene.ts`): he hints, and the player offers a hat, a coat and boots. Each thing has traits, each wish wants some and not others, and exactly one thing on each rack suits. There are three wishes, a different one each day. Refusals are the only penalty.

### The finale

- **It starts** after the first good day at the top rank. `HouseState.party` becomes `invited` at bedtime, so a reload does not lose it, and `over` at the end screen. `enterLevel()` (`src/scenes/enter.ts`) goes to the finale while he is invited. Afterwards he can go on working at the house as before, and only R on the end screen plays the party again.
- **The order and the words** are data in `src/sim/finale.ts`: a list of beats, each a line of talk, the fire, or a small game. It only goes forwards, so nothing can be failed, and it never touches rank or wages. `src/scenes/FinaleScene.ts` plays it over four pictures from `src/art/finale.ts`.
- **By the study fire** Jim brings up each clue he found, and then the secret is told whatever he found. Mr Larkspur was number 27 at Grimstone, named after the flowers he was found under, and he left in a basket of washing.
- **The party** has the fire (hold Space), then dressing him, two places at the grand table, and the Great Trifle. They are the same small games, with no clock.
- **The trifle** is the tray game with `TrayDef.load`, and Sneed's foot as a hazard that trips like the rug, once, just before the dining room. At the table he falls over the cat and wears it. Mrs Suet made two.
- **The kidnap** is Signor Bombazine's, in a black carriage that turns out to be striped. The mouse goes too, in Jim's pocket, if he has her. Mr Larkspur's last words are that Jim can get out of anything, so that it ends hopefully.
- **To see it at once** with `npm run dev`, type `jim.scene.stop('title').start('finale')` in the browser console on the title screen.

## Later phases (not built)

1. **The circus.** Signor Bombazine has carried Jim off at the end of the house, and he escapes from the circus. This can reuse the sneaking rules with a new `LevelDef`.

What they will need that is not there yet:

- Progress carried from one level to another, such as money and trust. The house saves its own; anything shared belongs in `src/save.ts` too, not in `World`, which covers one visit to one level.
