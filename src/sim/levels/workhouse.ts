import type { Vec } from '../geometry.ts';
import type { GuardDef, JobDef, KidDef, LevelDef } from '../level.ts';
import type { PropDef } from '../props.ts';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const LEFT = Math.PI;
const UP = -Math.PI / 2;

const map = [
  '########################################', // 0
  '#...........#..........#:::::::::::::::#', // 1  dormitory, office, kitchen
  '#...........#..........#:::::::::::::::#', // 2
  '#...........#..........#:::::::::::::::#', // 3
  '#...........#..........#:::::::::::::::#', // 4
  '#...........#..........#:::::::::::::::#', // 5
  '#...........#..........#:::::::::::::::#', // 6
  '#...........#..........#:::::::::::::::#', // 7
  '######.##########.##########:###########', // 8
  '#......................................#', // 9  corridor
  '#......................................#', // 10
  '#......................................#', // 11
  '#####.#########.###########:############', // 12
  '#...................#::::::::::::::::::#', // 13 dining hall, laundry
  '#...................#::::::::::::::::::#', // 14
  '#...................#::::::::::::::::::#', // 15
  '#...................#::::::::::::::::::#', // 16
  '#...................#::::::::::::::::::#', // 17
  '#...................#::::::::::::::::::#', // 18
  '#################.################:#####', // 19
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 20 yard
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 21
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 22
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 23
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 24
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 25
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 26
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 27
  '####GG##################################', // 28
  '#-------------------------------------EE', // 29 street
  '#-------------------------------------EE', // 30
  '#=====================================EE', // 31
  '#=====================================EE', // 32
  '#=====================================EE', // 33
  '#-------------------------------------EE', // 34
  '########################################', // 35
];

const props: PropDef[] = [
  // Dormitory. Any empty bed will do to hide under.
  { kind: 'sleeper', x: 1.75, y: 2.05, angle: 0.02 },
  { kind: 'bed', x: 3.5, y: 2.1, angle: -0.03 },
  { kind: 'sleeper', x: 5.3, y: 2.05 },
  { kind: 'bed', x: 7.2, y: 2.12, angle: 0.04 },
  { kind: 'sleeper', x: 9.05, y: 2.05, angle: -0.02 },
  { kind: 'bed', x: 11.05, y: 2.08 },
  { kind: 'bed', x: 1.7, y: 6.85, angle: 0.03 },
  { kind: 'sleeper', x: 3.55, y: 6.9, angle: -0.02 },
  { kind: 'sleeper', x: 9.0, y: 6.9, angle: 0.03 },
  { kind: 'bed', x: 10.95, y: 6.85, angle: -0.03 },
  { kind: 'bucket', x: 8.1, y: 1.5 },

  // Mr Grubbins's office
  { kind: 'rug', x: 18, y: 4.4 },
  { kind: 'shelf', x: 14.1, y: 1.35, w: 1.9 },
  { kind: 'keyhook', x: 16.1, y: 1.1 },
  { kind: 'clock', x: 17.7, y: 1.3 },
  { kind: 'cupboard', x: 22.1, y: 1.4 },
  { kind: 'desk', x: 17.6, y: 3.8, angle: -0.04 },
  { kind: 'armchair', x: 20.6, y: 3.1 },
  { kind: 'cupboard', x: 13.75, y: 6.9 },
  { kind: 'shelf', x: 21.7, y: 7.2, w: 1.8 },

  // Kitchen
  { kind: 'range', x: 26.5, y: 1.5, w: 4 },
  { kind: 'dresser', x: 33.2, y: 1.35, w: 2.6 },
  { kind: 'sink', x: 36.1, y: 1.4 },
  { kind: 'barrel', x: 38.2, y: 1.8 },
  { kind: 'table', x: 28.7, y: 4.3, w: 3.6, h: 1.1, angle: 0.03 },
  { kind: 'table', x: 35.2, y: 5.7, w: 2.4, angle: -0.14 },
  { kind: 'sacks', x: 24.9, y: 6.9 },
  { kind: 'sacks', x: 38.1, y: 7.1 },
  { kind: 'barrel', x: 31.4, y: 7.2 },
  { kind: 'bucket', x: 24.7, y: 3.2 },

  // Corridor
  { kind: 'bench', x: 8.8, y: 9.3, w: 1.7 },
  { kind: 'cupboard', x: 11.7, y: 9.4 },
  { kind: 'bench', x: 22.4, y: 9.3, w: 1.7 },
  { kind: 'cupboard', x: 25.9, y: 9.4 },
  { kind: 'basket', x: 3.2, y: 11.4 },
  { kind: 'basket', x: 19.2, y: 11.4 },
  { kind: 'basket', x: 34.3, y: 11.35 },
  { kind: 'bucket', x: 31.2, y: 11.3 },

  // Dining hall
  { kind: 'bell', x: 1.8, y: 14.1 },
  { kind: 'table', x: 8, y: 14.75, w: 8.6, h: 0.8, angle: 0.006 },
  { kind: 'bench', x: 8.1, y: 15.45, w: 7.8 },
  { kind: 'table', x: 8, y: 17.5, w: 8.6, h: 0.8, angle: -0.008 },
  { kind: 'bench', x: 7.9, y: 16.8, w: 7.8 },
  { kind: 'cauldron', x: 14.2, y: 14.1 },
  { kind: 'stain', x: 2.6, y: 16.3, angle: 0.4 },
  { kind: 'stain', x: 16.4, y: 17.9, angle: -0.3 },
  { kind: 'stain', x: 7, y: 10.9, angle: 0.1 },
  { kind: 'cupboard', x: 19, y: 13.4 },
  { kind: 'barrel', x: 19.3, y: 18.2 },

  // Mill
  { kind: 'loom', x: 23.4, y: 15, angle: 0.03 },
  { kind: 'loom', x: 31.6, y: 15.1, angle: -0.04 },
  { kind: 'loom', x: 30.9, y: 17.5, angle: 0.03 },
  { kind: 'basket', x: 21.7, y: 18.2 },
  { kind: 'basket', x: 25.7, y: 13.8 },
  { kind: 'dresser', x: 30.6, y: 13.35, w: 2 },
  { kind: 'wheel', x: 35.6, y: 14.2 },
  { kind: 'barrel', x: 38.3, y: 13.8 },
  { kind: 'basket', x: 37.3, y: 15.2 },
  { kind: 'sacks', x: 24.3, y: 18.2 },
  { kind: 'table', x: 37.5, y: 17.9, w: 1.6, h: 0.75, angle: 0.08 },

  // Yard
  { kind: 'crate', x: 5.5, y: 21.1, angle: 0.12 },
  { kind: 'crate', x: 6.6, y: 21, angle: -0.18 },
  { kind: 'crate', x: 6.1, y: 21.95, angle: 0.4 },
  { kind: 'barrel', x: 4.4, y: 22 },
  { kind: 'tree', x: 11.8, y: 23.1 },
  { kind: 'woodpile', x: 14.6, y: 20.7 },
  { kind: 'barrel', x: 16.4, y: 23.4 },
  { kind: 'bush', x: 9.3, y: 26.6 },
  { kind: 'crate', x: 20.4, y: 25.4, angle: 0.25 },
  { kind: 'barrel', x: 21.5, y: 25.9 },
  { kind: 'sheet', x: 21.8, y: 22.7, w: 3.4, angle: 0.05 },
  { kind: 'cart', x: 26.6, y: 21.6, angle: -0.12 },
  { kind: 'tree', x: 25.7, y: 25.4 },
  { kind: 'bush', x: 28.4, y: 27 },
  { kind: 'well', x: 33, y: 24.2 },
  { kind: 'bucket', x: 34.5, y: 24.9 },
  { kind: 'tree', x: 37.4, y: 22 },
  { kind: 'barrel', x: 36.6, y: 26.8 },
  { kind: 'barrel', x: 2.1, y: 26.9 },

  // Street
  { kind: 'lamp', x: 8.3, y: 30.8 },
  { kind: 'lamp', x: 20.2, y: 30.8 },
  { kind: 'lamp', x: 33.2, y: 30.8 },
  { kind: 'signpost', x: 37.4, y: 30.8 },
  { kind: 'barrel', x: 3, y: 30.3 },
  { kind: 'cart', x: 10.6, y: 31.9, angle: 0.05 },
  { kind: 'barrel', x: 17.6, y: 29.6 },
  { kind: 'cart', x: 24, y: 31.8, angle: -0.04 },
  { kind: 'crate', x: 28.9, y: 29.6, angle: 0.1 },
  { kind: 'crate', x: 30, y: 29.7, angle: -0.25 },
  { kind: 'barrel', x: 11.2, y: 34.4 },
  { kind: 'crate', x: 20.6, y: 34.4, angle: 0.15 },
  { kind: 'barrel', x: 21.8, y: 34.5 },
  { kind: 'barrel', x: 31, y: 34.4 },
];

/** Mrs Dripping, to anyone who has just been useful near her pies. */
const HANDS_OFF = {
  guard: 'cook',
  lines: ['Now keep your hands off the food until meal time!', 'Ta. And no nibbling before meal time!', 'I have counted those pies. Hands off until meal time!'],
};

const guards: GuardDef[] = [
  {
    id: 'matron',
    name: 'Matron Thistlewick',
    look: 'matron',
    cone: { range: 5.5, halfAngle: 0.5 },
    staff: true,
    route: [
      { x: 23, y: 10.6 },
      { x: 6.5, y: 10.6, wait: 1.2, face: UP },
      { x: 2.5, y: 10.4, wait: 1.5, face: RIGHT },
      { x: 17.5, y: 10.6, wait: 1.5, face: RIGHT },
      { x: 31.5, y: 10.4, wait: 2, face: LEFT },
    ],
    caughtLines: [
      'Back to bed! And wash behind those ears!',
      'I have eyes in the back of my bonnet, you know.',
      'Out of bed? I shall write a very stern note!',
    ],
  },
  {
    id: 'cook',
    name: 'Mrs Dripping',
    look: 'cook',
    cone: { range: 5, halfAngle: 0.5 },
    staff: true,
    route: [
      { x: 27.2, y: 2.5, wait: 4, face: UP },
      { x: 36.6, y: 3.4, wait: 2, face: LEFT },
      { x: 32.4, y: 4.8, wait: 2.5, face: DOWN },
    ],
    caughtLines: [
      'Those fingers are stickier than my treacle!',
      'Nobody pinches from my kitchen. Except me.',
      'Out! Before I put you on turnip-peeling!',
    ],
  },
  {
    id: 'master',
    name: 'Mr Grubbins',
    look: 'master',
    cone: { range: 5, halfAngle: 0.55 },
    staff: true,
    sleeper: true,
    route: [{ x: 20.6, y: 3.25, face: DOWN }],
    worriedRoute: [
      { x: 20.4, y: 5.6, wait: 1, face: LEFT },
      { x: 15.2, y: 5.8, wait: 1.2, face: UP },
      { x: 14.8, y: 2.6, wait: 1.5, face: RIGHT },
      { x: 19.4, y: 2.4, wait: 1, face: LEFT },
    ],
    caughtLines: [
      'I was not asleep! I was resting my moustache!',
      'Harrumph! To bed, you little rascal!',
      'You woke me from a dream about pudding!',
    ],
  },
  {
    id: 'overseer',
    name: 'Mr Threadgold',
    look: 'overseer',
    cone: { range: 5, halfAngle: 0.5 },
    staff: true,
    route: [
      { x: 34.2, y: 16.4, wait: 1.5, face: UP },
      { x: 28, y: 16.3 },
      { x: 27.6, y: 14, wait: 1.5, face: DOWN },
      { x: 27.4, y: 16.4 },
      { x: 22.2, y: 16.6, wait: 2, face: UP },
      { x: 27.3, y: 18.2, wait: 1, face: RIGHT },
    ],
    caughtLines: [
      'Time is thread, child, and you are wasting both!',
      'Caught you! Neat as a stitch!',
      'Not on my mill floor, you little bobbin!',
    ],
  },
  {
    id: 'porter',
    name: 'Old Clankett',
    look: 'porter',
    cone: { range: 6, halfAngle: 0.45 },
    staff: true,
    route: [
      { x: 18.4, y: 24, wait: 1, face: RIGHT },
      { x: 30.6, y: 23.4, wait: 1.5, face: UP },
      { x: 29.8, y: 20.7 },
      { x: 18.5, y: 21, wait: 1, face: LEFT },
      { x: 9, y: 21.8, wait: 1.5, face: DOWN },
      { x: 6, y: 26.2, wait: 2, face: RIGHT },
    ],
    caughtLines: [
      'Oi! My yard, my rules, my bunions!',
      "Gotcha! That's the most I've run since 1849!",
      'Back inside, you slippery little eel!',
    ],
  },
  {
    id: 'constable',
    name: 'Constable Plumley',
    look: 'constable',
    cone: { range: 7.5, halfAngle: 0.5 },
    staff: false,
    route: [
      { x: 20.5, y: 30.2, wait: 1, face: DOWN },
      { x: 35.5, y: 30.3, wait: 1.5, face: DOWN },
      { x: 35.2, y: 33.4, wait: 2, face: LEFT },
      { x: 13, y: 33.5, wait: 1.5, face: UP },
      { x: 12.8, y: 30.2, wait: 1.5, face: RIGHT },
    ],
    caughtLines: [
      "'Ello, 'ello! Bit small for a midnight stroll!",
      "I'd chase you further, but my boots pinch.",
      'Back to that gate, young scallywag!',
    ],
  },
];

const kids: KidDef[] = [
  {
    id: 'pip',
    name: 'Pip',
    look: 'pip',
    route: [{ x: 5.4, y: 7, face: RIGHT }],
    role: { friend: true, favour: { kind: 'tip' } },
    warnsAbout: 'matron',
    lines: [
      "I'll keep watch. When Matron comes, I'll whistle!",
      "The key's in the office. Grubbins will miss it, so be quick!",
      'Go when she turns her back. Good luck!',
      "If they catch you, Grubbins takes the key back. So don't!",
    ],
  },
  {
    id: 'dot',
    name: 'Dot',
    look: 'dot',
    route: [
      { x: 8, y: 4.4, wait: 3, face: DOWN },
      { x: 10.4, y: 4.7, wait: 4, face: LEFT },
      { x: 5, y: 4.2, wait: 3, face: UP },
    ],
    role: { friend: true, favour: { kind: 'tip' } },
    lines: [
      'Are you really going? Send me a pineapple!',
      "Any empty bed is good for hiding under. Mind the spiders.",
      "Don't trust Snitchley. He tells the staff everything.",
    ],
  },
  {
    id: 'tuck',
    name: 'Tuck',
    look: 'tuck',
    route: [{ x: 5.4, y: 15.6, face: DOWN }],
    pose: 'sit',
    role: { friend: true, favour: { kind: 'food', food: 'heel of bread' } },
    lines: [
      'I saved you some bread. Only licked it once!',
      "If Snitchley sees you, give him something to eat. He'll shut up.",
      'Grown-ups love a free supper. Chuck one and run!',
      'Eat something! You can hardly run on an empty tummy.',
    ],
  },
  {
    id: 'florrie',
    name: 'Florrie',
    look: 'florrie',
    route: [{ x: 14.8, y: 17.2, face: LEFT }],
    pose: 'scrub',
    role: { friend: true, favour: { kind: 'tip' } },
    lines: [
      'Look busy! Nobody bothers you while you are working.',
      'Ring that dinner bell and they all come running.',
      'The yard is through that door. Clankett has bad ears.',
    ],
  },
  {
    id: 'nell',
    name: 'Nell',
    look: 'nell',
    route: [{ x: 35.4, y: 15.1, face: UP }],
    pose: 'wash',
    role: { friend: true, favour: { kind: 'racket', shout: 'Oops! My bobbins!' } },
    lines: ["I'll make a racket. You scarper!"],
  },
  {
    id: 'wick',
    name: 'Wick',
    look: 'wick',
    route: [
      { x: 13.4, y: 25.6, wait: 5, face: LEFT },
      { x: 16.6, y: 26.4, wait: 6, face: RIGHT },
    ],
    pose: 'sweep',
    role: { friend: true, favour: { kind: 'racket', shout: 'Help! A rat! A huge rat!' } },
    lines: ["I'll keep old Clankett busy. Watch this!"],
  },
  {
    id: 'bully',
    name: 'Snitchley',
    look: 'bully',
    route: [
      { x: 16.6, y: 15.4, wait: 2.5, face: LEFT },
      { x: 15.5, y: 10.8, wait: 1.5, face: LEFT },
      { x: 10, y: 10.5, wait: 1, face: RIGHT },
      { x: 15.5, y: 11, wait: 0 },
      { x: 13.6, y: 16.1, wait: 2, face: DOWN },
    ],
    role: { friend: false, cone: { range: 4, halfAngle: 0.45 } },
    lines: ['Got any grub? No? Then watch your step.', "Matron gives me toffee for telling, you know."],
    sneers: ['Aww, look at the little donkey.', 'Mind you do not trip. Oh, please trip.', 'Missed a bit. Ha!', 'Fetch, fetch, good doggy!', 'I would help, but I do not want to.'],
  },
];

/** Here there is a gate to be put back outside of, and every chore pays in food. */
type Workhouse = Omit<LevelDef, 'jobs'> & { outsideStart: Vec; allJobsPay: string; jobs: readonly (JobDef & { pay: string })[] };

export const workhouse: Workhouse = {
  id: 'workhouse',
  map,
  props,
  start: { x: 3.5, y: 4.3 },
  outsideStart: { x: 1.7, y: 29.7 },
  guards,
  kids,
  jobs: [
    { id: 'looms', title: 'Mend the looms', verb: 'mend the loom', at: 'loom', seconds: 5, pose: 'mend', pay: 'lump of cheese' },
    { id: 'floors', title: 'Scrub the floors', verb: 'scrub the floor', at: 'stain', seconds: 3.5, pose: 'scrub', pay: 'heel of bread' },
    { id: 'gruel', title: 'Stir the gruel', verb: 'stir the gruel', at: 'cauldron', seconds: 6, pose: 'wash', pay: 'bowl of cold gruel' },
    {
      id: 'wood', title: 'Firewood for the kitchen', verb: 'stoke the fire', at: 'range', seconds: 2, pose: 'wash', pay: 'baked potato', afterwards: HANDS_OFF,
      fetch: { from: 'woodpile', what: 'firewood', hint: 'This goes to the kitchen range.' },
    },
    {
      id: 'water', title: 'Water from the well', verb: 'fill the sink', at: 'sink', seconds: 2, pose: 'wash', pay: 'rosy apple', afterwards: HANDS_OFF,
      fetch: { from: 'well', what: 'pail of water', hint: 'This goes to the kitchen sink. Heavy!' },
    },
  ],
  allJobsPay: 'plum pudding',
  offLimits: [
    { x: 13, y: 1, w: 10, h: 8 }, // Mr Grubbins's office, with the key in it
    { x: 1, y: 20, w: 10, h: 9 }, // the gate end of the yard
  ],
  food: [
    { x: 29.6, y: 4.2, name: 'pork pie' },
    { x: 27.7, y: 4.35, name: 'currant bun' },
    { x: 35, y: 5.65, name: 'string of sausages' },
    { x: 10.2, y: 14.75, name: 'bowl of cold gruel' },
    { x: 37.5, y: 17.85, name: 'jam tart' },
  ],
  signs: [
    { x: 6.5, y: 8, text: 'Dormitory' },
    { x: 17.5, y: 8, text: "Master's Office" },
    { x: 28.5, y: 8, text: 'Kitchen' },
    { x: 5.5, y: 12, text: 'Dining Hall' },
    { x: 15.5, y: 12, text: 'Dining Hall' },
    { x: 27.5, y: 12, text: 'Mill' },
    { x: 17.5, y: 19, text: 'Yard' },
    { x: 34.5, y: 19, text: 'Yard' },
    { x: 7.5, y: 28, text: 'Way Out' },
  ],
};
