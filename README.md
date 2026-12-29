# Jim

A cheeky 2D sneaking game set in Victorian England. You are ten years old and you are leaving the workhouse tonight. After that, there is all of London, and then a place in a very posh house.

[Play it online](https://jamesjoshuahill.github.io/jim/). You need a keyboard.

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

Finishing the streets leads on to the house. You start as milk boy. Do the jobs on your list, then climb the back stairs to the attic and go to bed, where the butler gives his verdict. A good day pays wages and gets you promoted, with new rooms, new jobs and smarter clothes. If any jobs are not done you get no wages, and try that day's work again. Three black marks with every job done send you down a rank. The browser remembers your rank and wages each bedtime.

Keep out of rooms you are not allowed in yet, and don't be seen pinching cakes: being caught means a black mark, and three make a bad day. Being seen running is a black mark too, so run only when nobody is looking. Hide behind curtains, under beds and behind sofas. Crispin Sneed, the footman, tells the butler if he sees you where you should not be, unless you give him something to eat.

From the third day some jobs start when a bell rings, and have to be done before the time runs out. Being late is a black mark, but the job still has to be done. If Sneed goes tiptoeing off he is about to undo something you have finished: catch him at it, or do that bit again.

When all your jobs are done a pedlar comes to the yard. Wages buy things that help and things for the attic, including a mouse, and the cook sells food all day. The pedlar also buys silver spoons, but the butler counts them on his rounds. Look at anything that twinkles.

To set the table, first have a good look at the place already laid, as you only see it once. After that you have the menu, which is different every time and shows what each course is eaten with. The first table has two courses, and later ones have three. Start at the outside and work in towards the plate, one course at a time, with forks on the left and knives and spoons on the right. The wine glass goes above the main course knife, and the water glass to the right of it. Move with the arrows and press Space to put each thing down. E shows the menu again.

To carry the tea, lean left and right with the arrows to keep the tray level. Hold Space to stand still and steady it, though the tea goes on cooling. To dress the gentleman, listen to what he wants, choose with the arrows and press Space to offer it to him.

If you have bought the mouse, you can train her each night before bed. Watch what she is coming to and give the signal just before she gets there: up to hop, down to go through the boot and Space to twirl. She learns a new trick each night. Press Enter to go straight to sleep instead.

After your first good day as the gentleman's helper, he sends for you. Press Space to go on to the next line, and hold it to light the fire. Nothing in the finale can be failed, and it does not change your rank or wages.

## Work on it

`npm run typecheck`, `npm test` and `npm run build`. The design is in [docs/DESIGN.md](docs/DESIGN.md).

Pushes to `main` publish the site to GitHub Pages, if the tests and the build pass.
