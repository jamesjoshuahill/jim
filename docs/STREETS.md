# Level 2: the streets of London

**Both stages are built.** What changed while building them is at the end.

## Context

The workhouse escape is built. The next level is the first part of "Getting on in the world" in `docs/DESIGN.md`: Oliver walks the streets, asks people for work, and finishes when every job is done. He can earn coins and buy food, or steal and risk the police. When this was written the code knew only one level, so some of the work was making room for a second.

## What the user decided

| Topic | Decision |
| --- | --- |
| Finding work | Ask anyone. Some have jobs, others refuse. Some who are hiring give clues in how they look |
| Jobs | Six, one of each: find something lost, sell things, fetch and deliver, beat carpets, polish boots, sweep a chimney. All six finish the level |
| Selling | Find willing buyers. Nobody can be asked twice |
| Chimney | Climb inside, in its own small scene. A slip slides you down a bit; you cannot fail |
| Money | Small coins, spent only on food at market stalls |
| Stealing | Food from stalls, and pockets: creep up behind and hold Space while a bar fills |
| Witnesses | Only the victim and the police. Other passers-by do not care |
| Police | They only want you if you steal. After losing you they stay suspicious for a while |
| Caught | A smack that leaves you weaker, some food lost, and stolen coins taken. Earned coins are safe |
| Street kids | Distract the police, give tips about jobs, hide you in their den |
| Time of day | Foggy daytime throughout. No evening |
| Ending | A feast in the den, then a letter offering a place as servant in a posh house |
| Starting | Escaping leads straight on. The browser remembers, and the title then offers either level |

## How it plays

These details are the agent's choices, not the user's; change any of them.

- **Space does everything, and where you stand decides what.** In front of a person or stall you ask or buy; behind them you pinch. The prompt always says which, so nobody steals by accident.
- **One job at a time.** Each pays 2 or 3 coins, and food costs 1 to 3. A coin counter joins the pockets, and the chore list becomes a list of jobs, showing "?" until each is found.
- **The arrow helps only when Oliver knows where to go.** For the lost dog, the parcel and the buyers you use descriptions and the street kids' tips.

| Job | Who asks | What you do |
| --- | --- | --- |
| Lost dog | A lady holding an empty lead | Find the dog in an alley; it follows you back |
| Newspapers | A newspaper seller | Sell five. Some people buy, some refuse |
| Parcel | A shopkeeper | Take it to someone known only by description |
| Carpets | A housekeeper | Hold Space at three carpets on a line |
| Boots | A gentleman with muddy boots | Hold Space at the boot box |
| Chimney | A sweep with a brush | Climb the flue |

**Police.** Two constables walk routes: Constable Plumley, who knows Oliver, and one new one. Without a theft they ignore him. If a constable sees a theft he chases. If a victim notices, they shout: constables in earshot come, and know whom to look for. Hiding and outrunning work as before. A constable who loses you remembers for about 45 seconds, shown by an orange cone, and it passes four times faster in the den.

**Victims.** The hold takes about 1.5 seconds. Bumping into them, running up, or being in view when they turn makes them shout. A pocket holds 1 or 2 coins, once per person.

**Caught.** Portrait and one cheeky line, with the smack told in text and never shown, as with the cane. You lose energy (never below 20), one food and all stolen coins, and wake at the start of the street. Jobs are kept, and the police forget you. Stolen coins are spent before earned ones.

**Never stuck.** Every job can be done while famished, only slowly, and a street kid shares a crust once when you are very hungry.

**Chimney.** A tall narrow flue seen from the side. Left, right and up to climb, hold Space to brush off sooty patches. A trickle of dust warns before soot falls; a hit slides you down a little. Brush every patch and pop out at the top. About a minute.

## How to build it

Work on a new branch, not `main`. Two stages, each playable, so you can try the streets before the chimney exists.

### Stage 1: streets, police and five jobs

1. **Make room for a second level, with the workhouse unchanged.**
   - `src/sim/level.ts`: add a goal per level and an optional `street` part (townsfolk, stalls, street jobs, den). Key, gate and `exit` become optional.
   - `src/sim/story.ts`: `objective()` works by level and may have no arrow target.
   - `BootScene`, `PlayScene`, `TitleScene`, `HudScene`: take the level as data. They currently name `workhouse` or assume a keyhook, a gate and an exit.
   - `src/art/ground.ts`: move the fixed positions (road rows, yard, candles, windows, notices) into per-level data.
2. **Street rules** in a new `src/sim/street.ts`, owned by `World` when the level has a `street` part: townsfolk, asking, jobs, coins, buying, pinching, shouting and police memory. `world.ts` is already 970 lines, so only small hooks go there: `sees()`, `cryThief()`, `interaction()`, `catchPlayer()` and `respawn()`.
   - Reuse as they are: `Place`, `followPath`, sight cones, `chase()`, hiding, hunger, throwing, and the `racket` favour in `KidDef`.
   - Add a `tips` favour that depends on which jobs are left. New numbers go in `TUNING`.
3. **The map** in a new `src/sim/levels/streets.ts`: a market square with three stalls, two streets, alleys with hiding places, doorsteps, and the den. Keep it to 40 by 36 tiles: the ground is one picture, already 3840 pixels wide, and many graphics cards stop at 4096.
4. **Art and sound**, all in code: about ten townsfolk, a second constable, three street kids and a dog (`people.ts`); stall, carpet line, boot box, doorstep and den entrance (`props.ts`); coin, newspapers and parcel (`items.ts`); foggy daylight instead of lamplight; a jaunty street tune in `music.ts`, with `peril` kept for chases.
5. **Saving** in a new `src/save.ts`: only which levels are open, in `localStorage`, and the game still works if storage is blocked. Oliver starts the streets fresh, with no food carried over.

In stage 1 the sweep says to come back later, and five jobs are enough to reach the den.

### Stage 2: the chimney and the ending

6. Rules in `src/sim/chimney.ts` (no Phaser), drawn by `src/scenes/ChimneyScene.ts`. `PlayScene` pauses while it runs and marks the job done afterwards.
7. The sixth job becomes required. Then the goal is "Back to the den for supper", followed by the feast, the letter and the end screen, with street titles beside `rankFor()`.

Record these decisions in `docs/DESIGN.md` in the same commit as the work, and update its later phases.

## Checking it

- `npm test` and `npm run build` after each step. The existing workhouse tests must pass without being loosened.
- New `test/street.test.ts`: an honest player is never chased; seen thefts cause chases; other passers-by do nothing; memory fades, and faster in the den; being caught takes stolen coins but not earned ones; nobody buys a paper twice; the front asks and the back pinches.
- New `test/streets.test.ts`, like `test/workhouse.test.ts`: every person, stall, hiding place and job can be reached; enough buyers exist; an automatic honest player always finishes; a reckless thief is usually caught.
- New `test/chimney.test.ts`: it can always be finished, and a slip never drops you below the bottom.
- In the browser with `npm run dev`: escape the workhouse, continue into the streets, do every job, steal and be caught, lie low in the den, then reload and pick a level.
- You play it at the end of each stage. Nothing is merged into `main` until you say you are happy.

## What changed while building stage 1

| Plan | Built | Why |
| --- | --- | --- |
| A goal field on each level | A level with a `street` part gets the street goals | A separate field would only repeat it |
| Fixed positions in `ground.ts` move into the level | They are in `src/art/scenery.ts`, one entry per level | Levels belong to the rules, which know nothing about drawing |
| You ask from in front | Tapping Space behind someone makes them turn round, and only holding it pinches | It is hard to get in front of someone who is walking, and a tap can never steal by accident |
| Food is pinched from a stall | It is pinched from behind the keeper, like a pocket, twice per stall | One rule to learn. The keeper looks round now and then |
| Ten townsfolk | Thirteen, and three stall keepers | Seven people buy a newspaper, so a missed one does not matter |
| – | A suspicious constable leaves a child doing carpets or boots alone | The user decided that being caught while doing a chore is unfair |
| – | Constables ignore running feet unless they are after you | Otherwise an honest child who runs is followed about |
| – | Faint pale cones show what people near you can see | You cannot creep up on someone without knowing where they look |
| The end is in the den | Stage 1 ends there with a short "A good day's work!" screen | It is replaced by the feast in stage 2. `Street.required` already leaves out a job of kind `later`, so making the chimney real makes it count |

## What changed while building stage 2

| Plan | Built | Why |
| --- | --- | --- |
| – | You go in at the red door over the road from Mr Flue, with the arrow pointing to it | A chimney needs a house, and there was already a door there |
| Soot falls | It falls where you are, and from nearly halfway up a second lump falls beside it | Standing still is never safe, and there is a wrong way to dodge |
| – | Brick ledges stick out of the walls | They make a route to find, and somewhere to shelter |
| – | You cannot go up the chimney while a constable is chasing you | The street stands still meanwhile, so it would freeze the chase and drop you back into it |
| Hunger was not mentioned | It slows climbing and brushing, as it does every other job | One rule everywhere |
| `PlayScene` marks the job done | It tells `Street.chimneySwept()`, and the street pays at its next step | Events are only heard from inside a step |
| A `later` kind of job and `Street.required` | Removed | Every job is real now |
| The feast, the letter and the end screen | The first two are `src/scenes/SupperScene.ts`. The words of the letter are in `src/sim/story.ts`, and its last line depends on whether you stole | The end screen stays in the HUD with the workhouse one |
