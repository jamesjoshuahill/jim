# Level 3: Larkspur House

The rules every level shares are in [DESIGN.md](../DESIGN.md).

## Decisions the user made

These came from the user, mostly after playing. Ask before changing one.

- The next level is the posh house. Jim starts as milk boy at the back door and works four days, with a verdict from the butler each bedtime.
- A good day means promotion, with better jobs and more pay.
- After a bad day, with jobs not done or three black marks, Jim gets no wages and tries that day's work again. He used to go down a rank, which the user found too harsh after playing.
- Setting the table is different each time. The clue is a menu: for example carrot soup (soup spoon), roast chicken (knife and fork), sticky toffee pudding (dessert fork and dessert spoon).
- A menu alone, in words, was too hard to learn from. So the game starts by showing one place properly laid, and after that there is only the menu to look at. The menu shows small pictures of each course's cutlery, not its names.
- The first table Jim sets has two courses, so that it is easier.
- Cutlery is laid working inwards towards the plate, course by course, so the pudding's is nearest the plate. Forks go on the left, knives and spoons on the right.
- When Sneed spoils a table Jim has set, some of the pieces are gone and Jim puts them back. He does not start over, and the menu stays the same, as changing it made no sense.
- There is always wine and water. The wine glass goes above the main course knife, and the water glass to the right of it.
- Setting the table, carrying the tea tray and dressing the gentleman are small games. Other jobs, such as making the fire, are hold Space.
- On one trip with the tray there is never more than one footman trying to trip Jim, or more than one cat: two of either looked odd. The user asked for another kind of trip hazard as well.
- The front door is in the outside wall, at the right-hand end of the front hall, not in the middle of the house.
- The attic is cut up into bedrooms, one for each servant, and Jim's is the smallest. At bedtime the others are seen asleep in theirs, and the bedtime picture shows Jim in his bed.
- Jim's clothes go with his job: decent clothes as a hall boy, a footman's uniform as a footman, and a smart suit as the gentleman's helper. As a footman he also wears a wig, with the curls that people wore in those days.
- The gentleman's things are all what a Victorian gentleman would wear: nothing modern, and nothing that looks like a woman's. The first outfit for the duchess, in plum with fluffy trimmings, did.
- Some rooms are forbidden until he is promoted. Only some jobs are timed, by a bell.
- Every day has a bedtime deadline, with a clock on screen. Work left undone when it strikes makes a bad day. Days used to have no limit, and the user always had time to finish and could not tell how long was left.
- The bedtime clock stops while Jim looks at the laid place or the menu, as fitting everything else in was really hard. It runs while he sets the table: the user thought of stopping it for the whole game, then chose this, and asked for longer days when there is a table to set.
- Being caught in a forbidden room or pinching means a black mark and losing what he pinched. Three make a bad day.
- Being seen running, eating or blowing a raspberry is a black mark too. The gentleman tells Jim off for them as well, and the user suggested a worse punishment there. How many marks he has must be easy to see at a glance.
- Running is loud: nobody in the same room, the butler above all, can fail to notice it.
- A snooty footman is his rival: he hides things, blames Jim and is never sorry. He gets his comeuppance with a trifle.
- The gentleman is mysterious. His secret is that he was a workhouse boy too.
- Jim meets the pedlar outside on his first morning as milk boy, as nothing else would lead him past her after work.
- Wages buy things that help, things for Jim's attic room (above all a pet mouse), and food from the cook.
- If he has the mouse, there is a sort of game before bed where he trains her.
- On the bedtime screen, his room has a candle only if he has bought one from the pedlar.
- The quilt on Jim's bed is patchwork, and must look like cloth on a bed: flat patches looked like blocks of colour.
- The warm blanket from the pedlar is laid out over Jim at bedtime, not folded up on the end of the bed.
- It ends with the secret, then a grand dinner party that uses every job and cannot demote him. A guest who talks of the circus sends him to a carriage for a present, and kidnaps him.
- When Jim climbs into the carriage it is plain dark grey, and the front door of the house is shut, so the street is dark. When the gentleman comes out, the open door lights up the scene, and shows Victorian decorative paintwork on the carriage, with "Circus" written across its door. It used to turn into a striped circus tent, which was too extreme.

## How it works

Jim starts in the yard, does the jobs for his rank in any order, and climbs to the attic to bed. The floors are bands of one map, joined by the back stairs.

| Rank | Jobs | Newly allowed |
| --- | --- | --- |
| Milk boy | Carry in the milk, scrub the scullery, polish the boots | Kitchen, scullery, servants' hall, attic |
| Hall boy | Carry coal and light the fires, polish the brass, set the table | Front hall, dining room |
| Footman | Set the table for four, tea in the drawing room (bell), answer the front door (bell) | Drawing room, library |
| Gentleman’s helper | Dress the gentleman, tea in the study (bell), find his spectacles, wind the clocks | Bedroom, study |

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

| Clue, one for each rank | Where |
| --- | --- |
| A bent tin spoon from Grimstone Workhouse | A drawer in the kitchen |
| A scratchy blanket, number 27 | Under the bench in the front hall |
| A drawing of Grimstone's gate, from the inside | A thin book in the library |
| A portrait of a boy, with the name covered | Facing the wall in the study |

The rules are in `src/sim/house.ts`, owned by `World` when a level has a `house`. The map, days, pay, bells, prices and clues are in `src/sim/levels/house.ts`.

- **The jobs go with the rank, not the number of the day.** So keeping his rank brings the same work back. The days keep counting even then: he has slept and wakes in the attic, the pedlar does not introduce herself twice, and the spectacles, the gentleman's wish and the whispers are new, so trying again is not done from memory.
- **His clothes** (`DayDef.wears`) change in the morning with the rank. A milk boy still wears his own old clothes. The footman's uniform is Sneed's livery, wig and all, and his eyebrows stay brown under it. In bed he always wears a nightcap.
- **Staff ignore him where he is allowed.** In a forbidden room, or when they see him pinch, they chase. Stairs and doorways are always allowed, so nobody is caught for passing by. A tag beside him says when he is not allowed in a room.
- **Caught** means a black mark, losing what he pinched, and being marched back to the servants' hall. There is no cane and no loss of strength here.
- **Seen running** by the staff, for more than a moment, is a black mark on the spot, with no chase (`watchForRunning`). Stopping when told off costs nothing. Sneed does not count as staff.
- **Bad manners** (`House.misbehave`) are running, eating and blowing a raspberry. They count if somebody is looking, or is right beside him, even behind their back. Eating what he bought or was given counts too, so he has to find a quiet corner. They do not count during a chase, or with the staff in a forbidden room, where being caught already costs a mark.
- **In front of the gentleman** they cost two marks (`KidDef.minds`), as the agent's answer to "maybe the punishment should be worse". He minds them even in a room Jim may not enter, and his cone is drawn like the staff's.
- **Running is heard** by everybody in the same room, however big, and some way off elsewhere. Whoever hears it tells him off and looks round, so if he runs on they see him. In soft slippers only the distance counts, and it is halved. The workhouse and the streets keep their quieter running, as their difficulty is measured with it.
- **The attic** is made by `bedrooms()` from thin `partition` props, as walls a whole square thick would leave no room. Nothing can be reached through one (`Place.walledOff`). A `bed` whose `id` is a person's is theirs. Servants work all day, so nobody is in bed until Jim is.
- **Bedtime** starts with the mouse's lesson, if he has her (below). Then comes `PlayScene.lightsOut()`, a look along the dark attic with everybody asleep, which Space cuts short. Then come the picture of Jim's room and the butler's book (`BedtimeScene`).
- **A bad day** pays nothing, but never touches coins he already has. He keeps his rank, whatever made it bad.
- **Three marks** send him straight to bed, and make a bad day even if every job was done.
- **Going to bed with jobs undone** gets one warning first, which says what it will cost.
- **The clock** (`DayDef.length`, `House.timeLeft`) stops once all the work is done, so there is time for the pedlar and the clues. Small games use it up and show it too, but the shop does not. While the menu is up at the table, no time passes and the clock says that bedtime can wait. If bedtime passes during a small game, that job still counts. The lengths come from the measured players: a dutiful one who first wastes a quarter of the day must finish, as must a famished one, and one who wastes three quarters must not (`test/larkspur-dawdling.test.ts`).
- **Each day is a fresh `World`,** built from the level and the saved state (`HouseState`). It is saved at bedtime, so reloading in the middle starts that day again. Nonsense in storage is ignored, and blocked storage only means it lasts for the visit.
- **Bells** (`DayDef.bells`) ring one at a time, and early if there is nothing else to do. The job cannot be started before. Late means one black mark, and the job still has to be done. A small game uses up time only on its own bell.
- **Sneed** sneaks off once a day, soon after a job is finished, to undo the part of it furthest from Jim. Being near him with a clear view stops him for the day. He never touches timed jobs, and never spoils anything once all the work is done, so nobody is dragged back from bed. From a table he takes some of the things at one place, and the rest stays laid (below).
- **Things to pinch** are food to eat and silver spoons to sell. When the butler passes where a spoon was, he misses it, and then he chases Jim anywhere until it is sold or taken back. So it is safest to pinch them last.
- **The pedlar and the cook** sell in `src/scenes/ShopScene.ts`. She has things that help and things for the attic; the cook has food. Today's wages arrive at bedtime, so they are spent from the next day. The mouse must be affordable on wages alone by the end of the third day.
- **Meeting the pedlar** (`House.meetPedlar`): on day 1 she waits in the yard, speaks once Jim has had his first words and is near, and goes when he is indoors and too far off to see it. She comes back when the jobs are done, as on every day.
- **The deep pocket** keeps one pinched thing when he is caught, a spoon first.
- **Clues** twinkle, each in a room its rank has just been allowed into. The one found today is what he thinks about at bedtime. Missing them never blocks the ending.
- **The spectacles** are in one of three places, a different one each day, with a hint and no arrow.
- **Difficulty is measured** in `test/larkspur-*.test.ts`: a dutiful player must always be promoted, even while famished, and a reckless one usually has a bad day. By the last day no room is forbidden, so there a reckless player fails mostly by leaving the work undone.

### The small games

`PlayScene.playSmallGame()` launches them, and the chimney in the streets. The house stands still meanwhile, none of them can be failed, and Jim cannot start one while being chased.

**Setting the table** (`src/sim/table.ts`, `src/scenes/TableScene.ts`): `planMenu()` picks three dishes, never one from the last day's menu, and `settingFor()` works out the one right setting. Some puddings need only a fork or a spoon, and a starter may use the same cutlery as the main course, so the menu has to be read. The hall boy's table leaves out the starter (`TableDef.courses`): the agent chose that course because a main and a pudding never share cutlery, and the wine glass needs the main course's knife. The picture of a laid place is for that very menu, and goes for good once he starts. Mr Starch's three rules stay on the menu. The sides of a plate offer only as many spots as they need, so there is never a gap to puzzle over. Wrong pieces wobble and come back.

A table Sneed has been at (`TableDef.robbed`) has one place to put right, with the others still laid. `pilfer()` picks what he took: a glass and some cutlery, always less than half the place. The menu is kept on the job (`JobSpot.menu`), so only a new day brings a new one. The agent chose the rest. It opens on the table instead of the laid place, so that Jim sees at once what has gone, with dents in the cloth where things were. The other places show how it should look, and E still brings up the menu. The pieces come back from the outside in, like the courses, and the glass last.

**Carrying the tea** (`src/sim/tray.ts`, `src/scenes/TrayScene.ts`) starts at the tray in the kitchen and ends with Jim upstairs. He walks by himself and the player leans to keep the tray level, past a rug and a cat. On the last day, and with the trifle, a soapy puddle sends him skidding. Holding Space stands still and steadies it. A spill only costs time.

**Dressing the gentleman** (`src/sim/wardrobe.ts`, `src/scenes/WardrobeScene.ts`): he hints, and the player offers a hat, a coat and boots. Each thing has traits, each wish wants some and not others, and exactly one thing on each rack suits. The wish changes each day. Refusals are the only penalty.

**Training the mouse** (`src/sim/mouse.ts`, `src/scenes/MouseScene.ts`) comes at bedtime, not in the working day, so `HudScene.goToBed()` launches it. It was the agent's choice of game: Duchess trots towards some cheese, and the player gives the right signal just before each thing in her way, to hop a cotton reel, go through a boot or twirl on a button. A muddle only means another go. She learns one new trick a night, and after that does a mixed show without the keys being shown, unless she is muddled. The nights are counted in `HouseState.lessons`, saved when a lesson is finished. It happens after bad days too, as a comfort, and changes neither the verdict nor the wages. Enter skips it, so it never becomes a chore. The room is lit by the candle only if he has bought it, as on the bedtime screen. The bed is the same one too, with the warm blanket on it if he has that (`src/art/bedding.ts` draws both).

### The finale

Keep it quick and absurd, not frightening.

- **It starts** after the first good day at the top rank. `HouseState.party` becomes `invited` at bedtime, so a reload does not lose it, and `over` at the end screen. `enterLevel()` (`src/scenes/enter.ts`) goes to the finale while he is invited. Afterwards he can go on working at the house as before, and only R on the end screen plays the party again.
- **The order and the words** are data in `src/sim/finale.ts`: a list of beats, each a line of talk, the fire, or a small game. It only goes forwards, so nothing can be failed, and it never touches rank or wages. `src/scenes/FinaleScene.ts` plays it over four pictures from `src/art/finale.ts`.
- **By the study fire** Jim brings up each clue he found, and then the secret is told whatever he found. Mr Larkspur was number 27 at Grimstone, named after the flowers he was found under, and he left in a basket of washing.
- **The party** has the fire (hold Space), then dressing him, two places at the grand table, and the Great Trifle. They are the same small games, with no clock.
- **The trifle** is the tray game with `TrayDef.load`, and Sneed's foot as a hazard that trips like the rug, once, just before the dining room. At the table he falls over the cat and wears it. Mrs Suet made two.
- **The kidnap** is Signor Bombazine's, in a dark carriage. Its paintwork is a picture of its own over the plain carriage, so the light can only add to it and the carriage stays the same one. Signor Bombazine is up on the seat before the door opens, and says a line between the light and the leaving, so that there is time to read the door. The mouse goes too, in Jim's pocket, if he has her. Mr Larkspur's last words are that Jim can get out of anything, so that it ends hopefully.
- **To see it at once** with `npm run dev`, type `jim.scene.stop('title').start('finale')` in the browser console on the title screen.
