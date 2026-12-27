# Oliver

A cheeky 2D sneaking game set in Victorian England. You are ten years old and you are leaving the workhouse tonight. After that, there is all of London, and then a place in a very posh house.

## Run it

Needs Node 24.

```sh
npm install
npm run dev
```

Then open http://localhost:5173.

## Play

| Key | What it does |
| --- | --- |
| Arrows or WASD | Tiptoe about |
| Shift | Run: fast, but noisy |
| Space | Hide, pinch, talk, ring the bell, open the gate |
| Hold Space | Do a chore, or pick a pocket from behind |
| E | Eat what is on top of your pocket |
| Q | Throw food to lure a grown-up |
| F | Blow a raspberry, which also lures them |
| P or Esc | Pause |
| M | Sound on or off |

### The workhouse

Pinch the key from the Master's office, cross the yard, unlock the gate and slip past the constable to the end of the street. You can hide under any empty bed, and in cupboards, baskets, barrels and bushes; a small pointer shows what Space will use.

Hunger makes you slow, so eat. Chores pay in food, and nobody bothers a child who is hard at work, unless they are already chasing you. If the staff catch you they take back the key, give you the cane (which tires you out) and lock away a supper.

Talk to the other children: most are friends and will help. Snitchley tells the staff on you, unless you give him something to eat.

### The streets of London

Escaping leads straight on to the streets. The browser remembers, so the title then offers every level you have reached: choose with the left and right arrows.

Ask people for work, from in front. Six jobs pay in coins, one job at a time, and coins buy food at the market stalls. Look for people who seem to need a hand, and ask Mags for tips. When all six are done, go back to the den, up the alley on the left, for supper.

One job is up a chimney. Climb with the arrows and hold Space to brush off every sooty patch, then climb out at the top. When dust trickles down, soot is about to follow: move aside, or shelter under a ledge. A hit only slides you down a bit.

Or creep up behind someone and hold Space to pinch what they have. If they notice they shout, and if a constable sees he gives chase. Then hide, or lie low in the den until his cone is no longer orange. If he catches you he takes the stolen coins and some food, but never what you earned.

### Larkspur House

Finishing the streets leads on to the house. You start as milk boy. Do the jobs on your list, then climb the back stairs to the attic and go to bed, where the butler gives his verdict. A good day pays wages and gets you promoted, with new rooms and new jobs. A bad day sends you down a rank. The browser remembers your rank and wages each bedtime.

Keep out of rooms you are not allowed in yet, and don't be seen pinching cakes: being caught means a black mark, and three make a bad day. Hide behind curtains, under beds and behind sofas. Crispin Sneed, the footman, tells the butler if he sees you where you should not be, unless you give him something to eat.

To set the table, look at the butler's drawing, move with the arrows and press Space to put each thing down. E shows the drawing again.

## Work on it

`npm run typecheck`, `npm test` and `npm run build`. The design is in [docs/DESIGN.md](docs/DESIGN.md).
