# Level 3: Larkspur House

**All three stages are built:** the four days, the wages, the clues and the finale. The user has not played the finale yet. How it works is in [DESIGN.md](DESIGN.md), under Phase 3.

## Context

The streets end with a letter offering Jim a place as a servant at Larkspur House. This level is that place: he starts as milk boy, works four days, is promoted for good work, and finds out why the mysterious gentleman of the house takes an interest in him. It ends with a kidnap that sets up the circus. It also adds the first progress that lasts beyond one visit (rank, wages, belongings).

## What the user decided

| Topic | Decision |
| --- | --- |
| Start | Milk boy at the back door |
| Shape | Four working days. Each has a list of jobs, and at bedtime the butler gives his verdict |
| Promotion | A good day moves you up a rank, with better pay and jobs. A bad day moves you down one |
| Jobs | A mixture. Setting the table, carrying the tea tray and dressing the gentleman are small games. The rest, including making the fire, are hold Space |
| Trouble | Rooms you may not enter yet, some jobs against the clock, a rival servant, things to pinch |
| Clock | Every day has a bedtime deadline, shown on a clock, and some jobs are also timed by a bell. Once the work is done, explore, and go to bed when ready |
| Caught | A black mark in the butler's book, and you lose what you pinched. Three make a bad day |
| Rival | A snooty footman who hides your things and blames you. Never sorry; he gets his comeuppance with a trifle at the party |
| Gentleman | Mysterious. His secret is that he was a workhouse boy too. Clues turn up as rooms open |
| Wages | Things that help, things for Jim's attic room (above all a pet mouse), and food from the cook |
| Ending | After day four he tells his secret and arranges a grand dinner party that uses every job. The party is a finale and cannot demote you. A guest talks of the circus, asks Jim to fetch a present from the carriage, and kidnaps him |

## How it plays

The names, numbers and details from here on are the agent's choices, not the user's; change any of them.

| Day and rank | Pay | Jobs | Newly allowed |
| --- | --- | --- | --- |
| 1 Milk boy | 2 | Carry in the milk, scrub the scullery, polish the boots | Yard, kitchen, scullery, servants' hall, attic |
| 2 Hall boy | 3 | Carry coal and light the fires, polish the brass, **set the table** | Front hall, dining room |
| 3 Footman | 5 | **Tea tray** (timed), answer the front door (timed), set the table for more guests | Drawing room, library |
| 4 Gentleman's helper | 8 | **Dress the gentleman**, tea in the study (timed), find his lost spectacles, wind the clocks | Bedroom, study |

- **Good day:** every job done and fewer than three black marks. The third mark sends you straight to bed. The butler warns you before you go to bed with jobs undone. A milk boy cannot go lower. Wages already earned and belongings are always kept.
- **Black marks** come from being caught in a forbidden room, being caught pinching, being seen running, eating or blowing a raspberry (two marks in front of the gentleman), or being late with a timed job (one mark at most per job). They are cleared each morning and always on screen.
- **Staff ignore Jim where he is allowed.** In a forbidden room, or if they see him pinch, they chase as in the workhouse, and hiding works the same way.
- **The rival, Crispin Sneed,** tells the butler if he sees you somewhere forbidden. Once a day he sneaks off to undo a finished job. Catch him in the act and he stops; otherwise you do that bit again. He can never give you a black mark by spoiling work.
- **Pinching:** cakes to eat, silver spoons to sell. The spoons fetch good money, and the butler counts them.
- **The pedlar** comes to the yard once the day's jobs are done. She sells soft slippers (quieter running), a deep apron pocket (keeps one pinched thing if caught), and for the attic a blanket, candle, picture and mouse. The cook sells food all day.
- **Clues,** one per rank: a workhouse spoon in a drawer, a numbered blanket, a drawing of Grimstone's gate, and a portrait with its name covered. They change what is said by the fire, but missing them never blocks the ending.

**Small games.** None can be failed for good.

- **Table:** read the menu, then put out the cutlery for each course, working in towards the plate, and the glasses. A different menu every time. More places on later days. Wrong ones wobble and come back.
- **Tea tray:** seen from the side. Walk along the passage and up the stairs, leaning left and right to keep the tray level, past the cat and the rucked-up rug. Spills slow you down, and the tea cools as you go.
- **Dressing:** the gentleman hints at what he wants ("something for rain, but not gloomy"), and you choose hat, coat and boots. Wrong choices get a funny refusal.

**Finale.** The secret by the fire, then the party: a short run of light the fire, dress him, set the grand table and carry the trifle. Sneed tries to trip you and wears the trifle. A guest, Signor Bombazine, raves about the circus and asks Jim to fetch the host's present from his carriage. The door shuts, the paint is striped, and off it trots: "To be continued". Keep it quick and absurd, not frightening. If he owns the mouse, it is in his pocket.

## How to build it

Work on a new branch, `house-level`, not `main`. Three stages, each playable.

### Stage 1: the house, days 1 and 2, promotion (built)

1. **Progress.** Extend `src/save.ts` with the house's saved state: rank, coins, belongings, clues, and times pinched. Save at bedtime, and keep working if storage is blocked. Each day is a fresh `World`, built from the level and that state.
2. **Level data.** Add an optional `house` part to `LevelDef` in `src/sim/level.ts`: a list of days (jobs, rooms allowed, pay, timed bells), rooms as rectangles, things to pinch, clues, and goods for sale.
3. **Rules** in a new `src/sim/house.ts`, owned by `World` in the way `Street` is. Only small hooks go in `src/sim/world.ts`: `sees()`, `cryThief()`, `interaction()`, `looksBusy()`, `catchPlayer()`, `respawn()` and the win check.
   - Reuse as they are: `JobDef` with `fetch`, `chase()`, hiding, noise, hunger and `followPath`. Sneed's telling tales reuses the bully's code (`updateBully`).
4. **Map** in a new `src/sim/levels/house.ts`, no bigger than 40 by 36 tiles because of the texture limit. The floors are bands of one map joined by a staircase, so walking and path-finding need no changes. Register it in `levels/index.ts`.
5. **Table game:** rules in `src/sim/table.ts`, drawn by `src/scenes/TableScene.ts`. Launch it as `PlayScene.goUpChimney()` launches the chimney, made general so all three games share it.
6. **Bedtime** in a new `src/scenes/BedtimeScene.ts`: the attic room, the butler's book, pay, and promotion or demotion.
7. **Art, all in code:** the house's people in `people.ts`, furniture in `props.ts`, items in `items.ts`, carpet and stairs in `ground.ts`, an entry in `scenery.ts`, and a grander indoor tune in `music.ts`.
8. **Title and HUD:** a third level (the title's buttons are 400 apart and need closing up), black marks, coins and the job list. Finishing the streets opens the house and leads straight on.

### Stage 2: days 3 and 4, and the wages (built)

What changed from the plan: day 4 has an extra job, winding the clocks, because Sneed had nothing there he could spoil. The tray game starts at the kitchen and leaves Jim upstairs. For stage 3, `HouseState.clues` says which clues were found, `belongings` includes `mouse` if he has her, and `Verdict.finished` is true after a good day at the top rank: that is where the fireside talk goes. The gentleman is a `KidDef` with no name yet.

9. Bells and timed jobs, `src/sim/tray.ts` with `TrayScene`, and `src/sim/wardrobe.ts` with `WardrobeScene`.
10. Sneed's spoiling, the spoons, the pedlar, and the attic filling up with what you buy.
11. The clues.

### Stage 3: the finale (built)

12. The fireside talk, the party and the kidnap: the order and the words in `src/sim/finale.ts`, played by `src/scenes/FinaleScene.ts`. Then an end screen with a cheeky title.

What changed from the plan: the words have a file of their own, as there are too many for `story.ts`. The party is told in pictures, with the small games in between, and not walked about in. Jim sets only two places at the grand table, to keep it quick. Sneed trips himself up over the cat. The gentleman now has a name, Barnaby Larkspur.

Update this file and `docs/DESIGN.md` as each stage changes things.

## Checking it

- `npm test` and `npm run build` after each step. Existing workhouse and streets tests must pass without being loosened.
- `test/house.test.ts`: allowed rooms are safe and forbidden ones are not; three marks end the day; a good day promotes and a bad one demotes, never below milk boy; a late job marks once; Sneed stops when caught and never causes a mark by spoiling; belongings survive demotion; saved progress loads, and nonsense in storage is ignored.
- `test/larkspur.test.ts`, like `test/streets.test.ts`: every job, room, hiding place and clue can be reached each day, an automatic careful player always gets through all four days, and a reckless one is usually demoted.
- One test file per small game: it can always be finished, and a sensible player beats the clock with time to spare, even while famished.
- In the browser with `npm run dev`: play from the supper into the house, get promoted, get demoted, buy the mouse, reload in the middle, and see the finale.
- You play it at the end of each stage. Nothing is merged into `main` until you say you are happy.
