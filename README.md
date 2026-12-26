# oliver

A cheeky 2D sneaking game set in Victorian England. You are ten years old and you are leaving the workhouse tonight.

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
| Hold Space | Do a chore |
| E | Eat what is on top of your pocket |
| Q | Throw food to lure a grown-up |
| F | Blow a raspberry, which also lures them |
| P or Esc | Pause |
| M | Sound on or off |

Pinch the key from the Master's office, cross the yard, unlock the gate and slip past the constable to the end of the street. You can hide under any empty bed, and in cupboards, washing baskets, barrels and bushes; a small pointer shows what Space will use.

Hunger makes you slow, so eat. Chores pay in food, and nobody bothers a child who is hard at work, unless they are already chasing you. If the staff catch you they take back the key, give you the cane (which tires you out) and lock away a supper.

Talk to the other children: most are friends and will help. Snitchley tells the staff on you, unless you give him something to eat.

## Work on it

`npm run typecheck`, `npm test` and `npm run build`. The design is in [docs/DESIGN.md](docs/DESIGN.md).
