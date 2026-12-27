import type { GuardDef, HouseDef, JobDef, KidDef, LevelDef } from '../level.ts';
import type { PropDef } from '../props.ts';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const LEFT = Math.PI;
const UP = -Math.PI / 2;

// Each floor of the house is a band, and the servants' stairs join them up.
const map = [
  '########################################', // 0
  '#................#...#cccccccc#cccccccc#', // 1  attic, bedroom, study
  '#................#...#cccccccc#cccccccc#', // 2
  '#.....................cccccccc.cccccccc#', // 3
  '#.....................cccccccc.cccccccc#', // 4
  '#................#sss#cccccccc#cccccccc#', // 5
  '#................#sss#cccccccc#cccccccc#', // 6
  '##################sss###################', // 7
  '#cccccccccccccccc#sss#ccccccccccccccccc#', // 8  library, drawing room
  '#cccccccccccccccc#sss#ccccccccccccccccc#', // 9
  '#cccccccccccccccc#...#ccccccccccccccccc#', // 10
  '#cccccccccccccccc.....ccccccccccccccccc#', // 11
  '#cccccccccccccccc.....ccccccccccccccccc#', // 12
  '#cccccccccccccccc#sss#ccccccccccccccccc#', // 13
  '##################sss###################', // 14
  '#cccccccccccccccc#sss#mmmmmmmmmmmmmmmmm#', // 15 dining room, front hall
  '#cccccccccccccccc#sss#mmmmmmmmmmmmmmmmm#', // 16
  '#cccccccccccccccc#...#mmmmmmmmmmmmmmmmm#', // 17
  '#cccccccccccccccc.....mmmmmmmmmmmmmmmmm#', // 18
  '#cccccccccccccccc.....mmmmmmmmmmmmmmmmm#', // 19
  '#cccccccccccccccc#sss#mmmmmmmmmmmmmmmmm#', // 20
  '##################sss###################', // 21
  '#:::::::::::::::#...........#::::::::::#', // 22 kitchen, servants' hall, scullery
  '#:::::::::::::::#...........#::::::::::#', // 23
  '#:::::::::::::::............:::::::::::#', // 24
  '#:::::::::::::::............:::::::::::#', // 25
  '#:::::::::::::::#...........#::::::::::#', // 26
  '#:::::::::::::::#...........#::::::::::#', // 27
  '######################.##########:######', // 28
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 29 yard
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 30
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 31
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 32
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 33
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 34
  '########################################', // 35
];

const props: PropDef[] = [
  // Attic, mostly full of things nobody has the heart to throw away
  { kind: 'cot', x: 2.1, y: 2.1, angle: 0.02 },
  { kind: 'cupboard', x: 5.4, y: 1.4 },
  { kind: 'crate', x: 8.2, y: 1.5, angle: 0.12 },
  { kind: 'crate', x: 9.3, y: 1.6, angle: -0.2 },
  { kind: 'barrel', x: 10.5, y: 1.6 },
  { kind: 'sheet', x: 12.8, y: 4.9, w: 3, angle: 0.05 },
  { kind: 'crate', x: 15.8, y: 1.5, angle: 0.3 },
  { kind: 'basket', x: 15.9, y: 6.3 },
  { kind: 'bucket', x: 7.2, y: 5.6 },
  { kind: 'crate', x: 1.7, y: 6.3, angle: -0.1 },

  // Bedroom
  { kind: 'fireplace', x: 23.1, y: 1.3 },
  { kind: 'fourposter', x: 26, y: 2.3 },
  { kind: 'cupboard', x: 28.9, y: 1.4 },
  { kind: 'rug', x: 25.6, y: 5.2, w: 3, h: 1.6 },
  { kind: 'plant', x: 22.6, y: 6.4 },

  // Study
  { kind: 'shelf', x: 32.1, y: 1.35 },
  { kind: 'fireplace', x: 34.7, y: 1.3 },
  { kind: 'curtain', x: 37.8, y: 1.25 },
  { kind: 'desk', x: 35, y: 3.9, angle: 0.03 },
  { kind: 'armchair', x: 37.7, y: 5.6 },
  { kind: 'clock', x: 31.6, y: 6.5 },

  // Library
  { kind: 'shelf', x: 2, y: 8.35, w: 1.7 },
  { kind: 'shelf', x: 4, y: 8.35, w: 1.7 },
  { kind: 'shelf', x: 6, y: 8.35, w: 1.7 },
  { kind: 'fireplace', x: 8.6, y: 8.3 },
  { kind: 'shelf', x: 11.2, y: 8.35, w: 1.7 },
  { kind: 'shelf', x: 13.2, y: 8.35, w: 1.7 },
  { kind: 'curtain', x: 15.6, y: 8.25 },
  { kind: 'rug', x: 8.6, y: 10.4, w: 3.8, h: 1.8 },
  { kind: 'armchair', x: 6.4, y: 10.3 },
  { kind: 'sofa', x: 3, y: 12.4, angle: -0.03 },
  { kind: 'table', x: 12.7, y: 12.7, w: 1.6, h: 0.75, angle: 0.04 },
  { kind: 'plant', x: 1.6, y: 9.8 },

  // Drawing room
  { kind: 'curtain', x: 24.4, y: 8.25 },
  { kind: 'fireplace', x: 30, y: 8.3 },
  { kind: 'curtain', x: 35.4, y: 8.25 },
  { kind: 'rug', x: 30, y: 10.2, w: 4, h: 1.8 },
  { kind: 'sofa', x: 30, y: 12.1 },
  { kind: 'piano', x: 36.4, y: 11.9, angle: -0.06 },
  { kind: 'table', x: 26, y: 12.7, w: 1.5, h: 0.75, angle: -0.05 },
  { kind: 'plant', x: 22.6, y: 8.6 },
  { kind: 'plant', x: 38.3, y: 8.7 },

  // Dining room
  { kind: 'dresser', x: 3, y: 15.35, w: 2.2 },
  { kind: 'fireplace', x: 8.5, y: 15.3 },
  { kind: 'brass', x: 11.4, y: 15.5 },
  { kind: 'curtain', x: 14.6, y: 15.25 },
  { kind: 'banquet', x: 8.5, y: 17.9 },
  { kind: 'table', x: 2.2, y: 20.3, w: 1.6, h: 0.75 },
  { kind: 'plant', x: 16.3, y: 20.4 },

  // Front hall
  { kind: 'brass', x: 22.7, y: 15.6 },
  { kind: 'fireplace', x: 25.4, y: 15.3 },
  { kind: 'clock', x: 27.8, y: 15.3 },
  { kind: 'rug', x: 30.6, y: 17.9, w: 6, h: 1.8 },
  { kind: 'bench', x: 34, y: 15.4, w: 1.7 },
  { kind: 'cupboard', x: 37.6, y: 15.4 },
  { kind: 'brass', x: 38.3, y: 18.6 },
  { kind: 'plant', x: 32.4, y: 15.6 },
  { kind: 'basket', x: 23, y: 20.4 },

  // Kitchen
  { kind: 'range', x: 4.4, y: 22.5, w: 4 },
  { kind: 'dresser', x: 8.6, y: 22.35, w: 2.4 },
  { kind: 'crock', x: 11.6, y: 22.6 },
  { kind: 'crock', x: 13.4, y: 22.6 },
  { kind: 'table', x: 5.4, y: 25.2, w: 3.6, h: 1.1, angle: 0.02 },
  { kind: 'table', x: 11.4, y: 26.6, w: 2.2, h: 0.8, angle: -0.04 },
  { kind: 'sacks', x: 1.7, y: 27.2 },
  { kind: 'barrel', x: 14.7, y: 27.3 },

  // Servants' hall
  { kind: 'fireplace', x: 23.4, y: 22.3 },
  { kind: 'bootbox', x: 25.6, y: 22.6 },
  { kind: 'bootbox', x: 26.9, y: 22.6 },
  { kind: 'table', x: 24.8, y: 25.3, w: 3.4, h: 0.85, angle: 0.01 },
  { kind: 'bench', x: 24.8, y: 26.1, w: 3 },
  { kind: 'cupboard', x: 17.7, y: 27.5 },
  { kind: 'basket', x: 27.4, y: 27.4 },

  // Scullery
  { kind: 'sink', x: 31.4, y: 22.4 },
  { kind: 'bucket', x: 34.6, y: 22.5 },
  { kind: 'stain', x: 31, y: 26.4, angle: 0.3 },
  { kind: 'stain', x: 35.6, y: 24.3, angle: -0.2 },
  { kind: 'stain', x: 37, y: 26.8, angle: 0.1 },
  { kind: 'basket', x: 38.3, y: 22.7 },
  { kind: 'barrel', x: 29.7, y: 22.7 },

  // Yard
  { kind: 'cart', x: 15.4, y: 31.3, angle: 0.06 },
  { kind: 'churn', x: 17.4, y: 31.2 },
  { kind: 'coalheap', x: 27, y: 30.1 },
  { kind: 'woodpile', x: 37, y: 29.6 },
  { kind: 'well', x: 7.6, y: 31.9 },
  { kind: 'tree', x: 3, y: 31.4 },
  { kind: 'tree', x: 35.4, y: 32.6 },
  { kind: 'bush', x: 11.6, y: 33.8 },
  { kind: 'bush', x: 30.2, y: 33.8 },
  { kind: 'barrel', x: 19.4, y: 29.6 },
  { kind: 'crate', x: 11.2, y: 29.6, angle: 0.15 },
  { kind: 'crate', x: 12.3, y: 29.7, angle: -0.2 },
];

const guards: GuardDef[] = [
  {
    id: 'butler',
    name: 'Mr Starch',
    look: 'butler',
    cone: { range: 6, halfAngle: 0.5 },
    staff: true,
    route: [
      { x: 21.6, y: 24.2, wait: 3, face: RIGHT },
      { x: 19.5, y: 18.6 },
      { x: 24.6, y: 18.4, wait: 1.5, face: RIGHT },
      { x: 36.6, y: 17.6, wait: 2.5, face: LEFT },
      { x: 19.5, y: 18.6 },
      { x: 14.6, y: 18.6, wait: 1.5, face: LEFT },
      { x: 3.4, y: 18.6, wait: 2.5, face: RIGHT },
      { x: 13.6, y: 16.6, wait: 1.5, face: LEFT },
      { x: 19.5, y: 18.6 },
    ],
    caughtLines: [
      'In my thirty years as a butler, I have never been so mildly annoyed.',
      'I shall write this down. In ink.',
      'One does not run in this house. One certainly does not run off with things.',
    ],
  },
  {
    id: 'housekeeper',
    name: 'Mrs Bundle',
    look: 'housekeeper',
    cone: { range: 6, halfAngle: 0.5 },
    staff: true,
    route: [
      { x: 14.6, y: 11.6, wait: 1.5, face: LEFT },
      { x: 5.4, y: 11.4, wait: 3, face: UP },
      { x: 19.5, y: 11.6 },
      { x: 24, y: 10.6, wait: 2, face: RIGHT },
      { x: 33.6, y: 10.6, wait: 2.5, face: LEFT },
      { x: 19.5, y: 11.6 },
      { x: 19.5, y: 3.6 },
      { x: 25, y: 4.4, wait: 2, face: UP },
      { x: 32.6, y: 4.6, wait: 2, face: RIGHT },
      { x: 19.5, y: 3.6 },
    ],
    caughtLines: [
      'I have just dusted there! And there! And you, by the look of it.',
      'Those boots! On my carpet!',
      'Up to no good, and with crumbs. Crumbs!',
    ],
  },
  {
    id: 'cook',
    name: 'Mrs Suet',
    look: 'housecook',
    cone: { range: 5, halfAngle: 0.55 },
    staff: true,
    route: [
      { x: 4.4, y: 23.6, wait: 4.5, face: UP },
      { x: 9, y: 24, wait: 2, face: DOWN },
      { x: 12.6, y: 24.4, wait: 2, face: DOWN },
      { x: 8.4, y: 26.6, wait: 2, face: LEFT },
    ],
    caughtLines: [
      'That was for upstairs! You are very much downstairs!',
      'I count my cakes, and then I count my kitchen boys.',
      'Ask, and you might get. Pinch, and you get the butler!',
    ],
  },
];

const kids: KidDef[] = [
  {
    id: 'dilly',
    name: 'Dilly',
    look: 'dilly',
    route: [{ x: 32, y: 23.4, face: UP }],
    pose: 'wash',
    role: { friend: true, favour: { kind: 'food', food: 'bowl of porridge' } },
    lines: [
      'New, are you? I saved you some porridge. It is only a bit burnt.',
      'Three black marks and it is straight to bed. Mr Starch writes them in his book.',
      'Nobody minds where you go on the back stairs. It is the rooms you have to watch.',
      'Finish every job, then go up to the attic to bed. That is how you get promoted.',
      'I have never been past the dining room. They say the master hardly sleeps.',
    ],
  },
  {
    id: 'bert',
    name: 'Bert',
    look: 'bert',
    route: [
      { x: 21, y: 32.4, wait: 5, face: RIGHT },
      { x: 24.6, y: 32.8, wait: 5, face: LEFT },
    ],
    pose: 'sweep',
    role: { friend: true, favour: { kind: 'racket', shout: 'Whoa! The horse is in the cabbages!' } },
    lines: ['Need them all out of the way? Watch this. We have not even got a horse!'],
  },
  {
    id: 'sneed',
    name: 'Crispin Sneed',
    look: 'sneed',
    route: [
      { x: 27, y: 18.6, wait: 3, face: LEFT },
      { x: 19.5, y: 18.6, wait: 1, face: DOWN },
      { x: 19.5, y: 11.6, wait: 2, face: LEFT },
      { x: 12.4, y: 10.6, wait: 3, face: LEFT },
      { x: 19.5, y: 11.6, wait: 1, face: RIGHT },
      { x: 25, y: 10.4, wait: 3, face: RIGHT },
      { x: 19.5, y: 11.6 },
      { x: 19.5, y: 18.6 },
      { x: 14.4, y: 19.4, wait: 3, face: LEFT },
      { x: 19.5, y: 18.6 },
    ],
    role: { friend: false, cone: { range: 4.5, halfAngle: 0.45 } },
    tells: 'butler',
    tales: {
      saw: ['Mr Starch! Oh, Mr Staaarch!', 'You are not allowed in there. How delicious.', 'Ooh, I am telling. I am telling ever so nicely.'],
      told: ['In there, Mr Starch. With its boots on.', 'I hate to be the one to say. I do not hate it at all.'],
      bribed: ['Mmf. I see nothing. I see only cake.', 'For me? Well. One might look the other way.'],
    },
    lines: [
      'I am Crispin Sneed, First Footman. You may look at my buttons. Briefly.',
      'A workhouse child? Here? I shall need to sit down.',
      'I was promoted for my calves, you know. Look at them. Magnificent.',
    ],
    sneers: ['Mind the paint, small person.', 'Is that a servant or a smudge?', 'Do drop it. I should so enjoy that.', 'I never carry things. I have a face for not carrying things.'],
  },
];

const jobs: JobDef[] = [
  {
    id: 'milk', title: 'Carry in the milk', verb: 'pour out the milk', at: 'crock', seconds: 2, pose: 'wash',
    fetch: { from: 'churn', what: 'jug of milk', hint: 'This goes in a crock in the kitchen.' },
    afterwards: { guard: 'cook', lines: ['In the crock, not on the floor. Good.', 'That is the milk done. Now eyes off my cakes!'] },
  },
  { id: 'scullery', title: 'Scrub the scullery', verb: 'scrub the floor', at: 'stain', seconds: 3.5, pose: 'scrub' },
  { id: 'boots', title: 'Polish the boots', verb: 'polish the boots', at: 'bootbox', seconds: 5, pose: 'wash' },
  {
    id: 'fires', title: 'Light the fires', verb: 'light the fire', at: 'fireplace', seconds: 3.5, pose: 'mend',
    fetch: { from: 'coalheap', what: 'scuttle of coal', hint: 'This goes in a cold fireplace. Mind the carpet!' },
  },
  { id: 'brass', title: 'Polish the brass', verb: 'polish the brass', at: 'brass', seconds: 4, pose: 'wash' },
  {
    id: 'table', title: 'Set the table', verb: 'set the table', at: 'banquet', seconds: 1, pose: 'wash',
    game: { places: 2, drawing: { fork: 'left', knife: 'farRight', spoon: 'right', glass: 'corner' } },
  },
];

const BELOW_STAIRS = ['attic', 'kitchen', 'servants', 'scullery', 'yard'];

const service: HouseDef = {
  ranks: ['Milk boy', 'Hall boy', 'Footman', 'Gentleman’s helper'],
  days: [
    { jobs: ['milk', 'scullery', 'boots'], rooms: BELOW_STAIRS, pay: 2, hello: 'Larkspur House! Wipe your boots, Oliver.' },
    { jobs: ['fires', 'brass', 'table'], rooms: [...BELOW_STAIRS, 'dining', 'hall'], pay: 3, hello: 'Hall boy! I am allowed in the hall. It is in the name.' },
  ],
  rooms: [
    { id: 'attic', name: 'the attic', x: 1, y: 1, w: 16, h: 6 },
    { id: 'bedroom', name: 'the master’s bedroom', x: 22, y: 1, w: 8, h: 6 },
    { id: 'study', name: 'the study', x: 31, y: 1, w: 8, h: 6 },
    { id: 'library', name: 'the library', x: 1, y: 8, w: 16, h: 6 },
    { id: 'drawing', name: 'the drawing room', x: 22, y: 8, w: 17, h: 6 },
    { id: 'dining', name: 'the dining room', x: 1, y: 15, w: 16, h: 6 },
    { id: 'hall', name: 'the front hall', x: 22, y: 15, w: 17, h: 6 },
    { id: 'kitchen', name: 'the kitchen', x: 1, y: 22, w: 15, h: 6 },
    { id: 'servants', name: 'the servants’ hall', x: 17, y: 22, w: 11, h: 6 },
    { id: 'scullery', name: 'the scullery', x: 29, y: 22, w: 10, h: 6 },
    { id: 'yard', name: 'the yard', x: 1, y: 29, w: 38, h: 6 },
  ],
  wakeAt: { x: 3.4, y: 2.6 },
  sentTo: { x: 22.5, y: 27 },
};

/** Larkspur House. In service the jobs pay in coins, at bedtime. */
export const house: LevelDef & { house: HouseDef } = {
  id: 'house',
  map,
  props,
  start: { x: 22.5, y: 30.6 },
  guards,
  kids,
  jobs,
  offLimits: [],
  food: [
    { x: 4.6, y: 25.15, name: 'pork pie' },
    { x: 6.4, y: 25.25, name: 'currant bun' },
    { x: 11.6, y: 26.55, name: 'jam tart' },
    { x: 2.2, y: 20.25, name: 'iced cake' },
    { x: 12.7, y: 12.65, name: 'jam tart' },
    { x: 26, y: 12.65, name: 'iced cake' },
  ],
  signs: [
    { x: 17.5, y: 2.5, text: 'Attic' },
    { x: 21.5, y: 2.5, text: 'Bedroom' },
    { x: 30.5, y: 2.5, text: 'Study' },
    { x: 17.5, y: 10.5, text: 'Library' },
    { x: 21.5, y: 10.5, text: 'Drawing Room' },
    { x: 17.5, y: 17.5, text: 'Dining Room' },
    { x: 21.5, y: 17.5, text: 'Front Hall' },
    { x: 16.5, y: 23.5, text: 'Kitchen' },
    { x: 28.5, y: 23.5, text: 'Scullery' },
    { x: 22.5, y: 28, text: 'Back Door' },
    { x: 33.5, y: 28, text: 'Scullery' },
  ],
  house: service,
};
