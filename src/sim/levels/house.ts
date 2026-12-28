import type { GuardDef, HouseDef, JobDef, KidDef, LevelDef, ShopDef } from '../level.ts';
import type { PropDef } from '../props.ts';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const LEFT = Math.PI;
const UP = -Math.PI / 2;

// Each floor of the house is a band, and the servants' stairs join them up.
const map = [
  '########################################', // 0
  '#................#...#cccccccc#cccccccc#', // 1  servants' bedrooms in the attic, bedroom, study
  '#................#...#cccccccc#cccccccc#', // 2
  '#................#....cccccccc.cccccccc#', // 3
  '#................#....cccccccc.cccccccc#', // 4
  '#....................#cccccccc#cccccccc#', // 5
  '#....................#cccccccc#cccccccc#', // 6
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

interface Bedroom {
  name: string;
  from: number;
  to: number;
  /** Where its front wall stands. */
  front?: number;
}

/** Thin walls round a row of rooms along the top of the map. Each has its doorway at the right of its front wall. */
function bedrooms(rooms: readonly Bedroom[]): PropDef[] {
  const [back, front, doorway, thin, thick] = [1, 4.65, 1, 0.16, 0.5];
  return rooms.flatMap((room, i) => {
    const left = i === 0 ? room.from : room.from - thin;
    const right = room.to - doorway;
    const face: PropDef = { kind: 'partition', x: (left + right) / 2, y: room.front ?? front, w: right - left, h: thick, name: room.name };
    if (i === rooms.length - 1) return [face];
    const end = front + thick / 2;
    return [face, { kind: 'partition', x: room.to + thin / 2, y: (back + end) / 2, w: thin, h: end - back }];
  });
}

const props: PropDef[] = [
  // Attic: a bedroom for each of the servants, side by side, with a passage along the front
  { kind: 'bed', id: 'butler', x: 1.6, y: 2.15 },
  { kind: 'cupboard', x: 2.95, y: 1.4 },
  { kind: 'bed', id: 'housekeeper', x: 4.32, y: 2.15 },
  { kind: 'shelf', x: 5.5, y: 1.35, w: 1.1 },
  { kind: 'bed', id: 'cook', x: 6.88, y: 2.15 },
  { kind: 'sacks', x: 8.1, y: 1.65 },
  { kind: 'cot', x: 9.28, y: 1.93, w: 0.72, h: 1.55 },
  { kind: 'bed', id: 'sneed', x: 11.18, y: 2.15 },
  { kind: 'cupboard', x: 12.2, y: 1.4 },
  { kind: 'bed', id: 'dilly', x: 13.5, y: 2.15 },
  { kind: 'plant', x: 14.5, y: 1.5 },
  { kind: 'bed', id: 'bert', x: 15.6, y: 2.15 },
  { kind: 'crate', x: 16.5, y: 1.5, angle: 0.08 },
  { kind: 'bucket', x: 1.6, y: 5.5 },
  { kind: 'basket', x: 13.4, y: 5.5 },
  ...bedrooms([
    { name: 'Mr Starch', from: 1, to: 3.6 },
    { name: 'Mrs Bundle', from: 3.76, to: 6.16 },
    { name: 'Mrs Suet', from: 6.32, to: 8.72 },
    { name: 'Jim', from: 8.88, to: 10.5, front: 3.8 },
    { name: 'C. Sneed', from: 10.66, to: 12.79 },
    { name: 'Dilly', from: 12.95, to: 14.9 },
    { name: 'Bert', from: 15.06, to: 17 },
  ]),

  // Bedroom
  { kind: 'fireplace', x: 23.1, y: 1.3 },
  { kind: 'fourposter', x: 26, y: 2.3 },
  { kind: 'cupboard', x: 28.9, y: 1.4 },
  { kind: 'rug', x: 25.6, y: 5.2, w: 3, h: 1.6 },
  { kind: 'plant', x: 22.6, y: 6.4 },
  { kind: 'mirror', x: 28.7, y: 6.4, angle: -0.04 },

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
  { kind: 'spectacles', id: 'library', x: 10.9, y: 11.7, angle: 0.4 },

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
  { kind: 'spectacles', id: 'piano', x: 34.6, y: 12.9, angle: -0.3 },

  // Dining room
  { kind: 'dresser', x: 3, y: 15.35, w: 2.2 },
  { kind: 'fireplace', x: 8.5, y: 15.3 },
  { kind: 'brass', x: 11.4, y: 15.5 },
  { kind: 'curtain', x: 14.6, y: 15.25 },
  { kind: 'banquet', x: 8.5, y: 17.9 },
  { kind: 'table', x: 2.2, y: 20.3, w: 1.6, h: 0.75 },
  { kind: 'plant', x: 16.3, y: 20.4 },
  { kind: 'spectacles', id: 'dinner', x: 12.6, y: 19.9, angle: 0.2 },

  // Front hall
  { kind: 'doormat', x: 38.6, y: 17.9, angle: UP },
  { kind: 'brass', x: 22.7, y: 15.6 },
  { kind: 'fireplace', x: 25.4, y: 15.3 },
  { kind: 'clock', x: 27.8, y: 15.3 },
  { kind: 'rug', x: 30.6, y: 17.9, w: 6, h: 1.8 },
  { kind: 'bench', x: 34, y: 15.4, w: 1.7 },
  { kind: 'cupboard', x: 37.6, y: 15.4 },
  { kind: 'brass', x: 38.4, y: 19.6 },
  { kind: 'plant', x: 31, y: 15.6 },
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
  { kind: 'teatray', x: 14.9, y: 22.7 },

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
      'Never let them see you run, or eat, or blow a raspberry. That is a black mark! I do all three in the coal hole.',
      'Mind your manners near the master. In front of him it is two black marks!',
      'Nobody minds where you go on the back stairs. It is the rooms you have to watch.',
      'Finish every job, then go up to bed. Yours is the smallest room in the attic. That is how you get promoted.',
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
  {
    // Nobody has told Jim his name.
    id: 'gentleman',
    name: 'the gentleman',
    look: 'gentleman',
    route: [
      { x: 27.2, y: 5.6, wait: 20, face: DOWN },
      { x: 34.4, y: 5.4, wait: 30, face: UP },
      { x: 37.4, y: 3.6, wait: 12, face: RIGHT },
    ],
    waitsFor: 'dress',
    role: { friend: true, favour: { kind: 'tip' } },
    minds: {
      cone: { range: 6, halfAngle: 0.6 },
      marks: 2,
      heard: { running: 'Is that a horse? In my house? Walk!', raspberry: 'What was that? I do hope it was the plumbing.' },
      saw: {
        running: ['Running? In front of ME? Outrageous! Two black marks!', 'This is a house, not a horse race! Two black marks!'],
        raspberry: ['A raspberry? At ME? Outrageous! Two black marks!', 'How dare you! And how did you make it so loud? Two black marks!'],
        eating: ['Eating? In front of ME? With your mouth open? Two black marks!', 'Crumbs! On my carpet! Outrageous! Two black marks!'],
      },
    },
    lines: [
      'Hm? Ah. You are the one from Grimstone Road. No, no. Nobody told me.',
      'Do they feed you enough? They must feed you enough. I shall ask twice.',
      'I sleep badly. I always think that somebody is about to ring a bell.',
      'You hold your spoon in your fist. So did somebody I used to know.',
    ],
  },
];

const jobs: JobDef[] = [
  {
    id: 'milk', title: 'Carry in the milk', verb: 'pour out the milk', at: 'crock', seconds: 2, pose: 'wash',
    fetch: { from: 'churn', what: 'jug of milk', hint: 'This goes in a crock in the kitchen.' },
    afterwards: { guard: 'cook', lines: ['In the crock, not on the floor. Good.', 'That is the milk done. Now eyes off my cakes!'] },
  },
  { id: 'scullery', title: 'Scrub the scullery', verb: 'scrub the floor', at: 'stain', seconds: 3.5, pose: 'scrub', spoilt: 'Footprints on my clean floor! Large, pointy ones. Sneed!' },
  { id: 'boots', title: 'Polish the boots', verb: 'polish the boots', at: 'bootbox', seconds: 5, pose: 'wash', spoilt: 'Somebody has put jam on the boots! Sneed!' },
  {
    id: 'fires', title: 'Light the fires', verb: 'light the fire', at: 'fireplace', seconds: 3.5, pose: 'mend',
    fetch: { from: 'coalheap', what: 'scuttle of coal', hint: 'This goes in a cold fireplace. Mind the carpet!' },
    spoilt: 'One of my fires has gone out. Fires do not blow themselves out, Sneed!',
  },
  { id: 'brass', title: 'Polish the brass', verb: 'polish the brass', at: 'brass', seconds: 4, pose: 'wash', spoilt: 'Fingermarks, all over my shiny brass! Sneed!' },
  {
    id: 'table', title: 'Set the table', verb: 'set the table', at: 'banquet', seconds: 1, pose: 'wash',
    game: { kind: 'table', table: { places: 2, courses: 2 } }, spoilt: 'Somebody has muddled a place at the table! Sneed!',
  },
  {
    id: 'guests', title: 'Set the table for four', verb: 'set the table', at: 'banquet', seconds: 1, pose: 'wash',
    game: { kind: 'table', table: { places: 4 } }, spoilt: 'Somebody has muddled a place at the table! Sneed!',
  },
  { id: 'door', title: 'Answer the front door', verb: 'open the door', at: 'doormat', seconds: 1.5, pose: 'wash', done: 'A man selling doorbells. He said he was only testing it.' },
  {
    id: 'tea', title: 'Tea in the drawing room', verb: 'carry up the tea', at: 'teatray', seconds: 1, pose: 'wash', done: 'Tea is served! Most of it.',
    game: {
      kind: 'tray', to: { x: 24.6, y: 11.6 },
      tray: {
        way: [{ kind: 'passage', length: 9 }, { kind: 'stairs', length: 8 }, { kind: 'passage', length: 7 }, { kind: 'stairs', length: 8 }, { kind: 'passage', length: 5 }],
        hazards: [{ kind: 'rug', at: 6, push: 1 }, { kind: 'cat', at: 19, push: -1 }, { kind: 'rug', at: 34, push: -1 }],
      },
    },
  },
  {
    id: 'dress', title: 'Dress the gentleman', verb: 'help him dress', at: 'mirror', seconds: 1, pose: 'wash', done: 'He looks splendid. He looks almost cheerful.',
    game: {
      kind: 'wardrobe',
      wishes: [
        { hint: 'Something for rain. But not gloomy. I am gloomy enough by myself.', wants: ['rain'], not: ['gloomy'] },
        { hint: 'I must call on a duchess. Something smart. But her house is an icebox, so do keep me warm.', wants: ['smart', 'warm'], not: [] },
        { hint: 'A quiet walk in the sunshine. Quiet, mind. I do not wish to be noticed.', wants: ['sun'], not: ['noisy'] },
      ],
    },
  },
  {
    id: 'studytea', title: 'Tea in the study', verb: 'carry up the tea', at: 'teatray', seconds: 1, pose: 'wash', done: 'He said thank you! To me!',
    game: {
      kind: 'tray', to: { x: 33.2, y: 5 },
      tray: {
        way: [{ kind: 'passage', length: 8 }, { kind: 'stairs', length: 8 }, { kind: 'passage', length: 5 }, { kind: 'stairs', length: 8 }, { kind: 'passage', length: 5 }, { kind: 'stairs', length: 8 }, { kind: 'passage', length: 5 }],
        hazards: [{ kind: 'cat', at: 4, push: 1 }, { kind: 'rug', at: 19, push: -1 }, { kind: 'soap', at: 30, push: -1 }, { kind: 'rug', at: 44, push: 1 }],
      },
    },
  },
  { id: 'clocks', title: 'Wind the clocks', verb: 'wind the clock', at: 'clock', seconds: 3.5, pose: 'wash', spoilt: 'This clock says midnight. It is not midnight. Sneed!' },
  {
    id: 'spectacles', title: 'Find his spectacles', verb: 'put them on his desk', at: 'desk', seconds: 1.5, pose: 'wash', done: 'He says he can see me now. He looked for quite a long time.',
    fetch: {
      from: 'spectacles', what: 'spectacles', hint: 'Found them! These go on the desk in the study.',
      lost: {
        library: 'His spectacles: he was reading by the library fire',
        piano: 'His spectacles: he was playing the piano, badly',
        dinner: 'His spectacles: he laughed at his own joke at dinner',
      },
    },
  },
];

const pedlar: ShopDef = {
  id: 'pedlar',
  name: 'Peg Tuppence, pedlar',
  hello: 'Ribbons, buttons, and one mouse, slightly used. What will it be, my duck?',
  sold: 'A bargain! For me, I mean.',
  poor: 'Come back when your sock is heavier, my duck.',
  spoons: { price: 3, thanks: 'A spoon? What spoon? I never saw a spoon.' },
  goods: [
    { id: 'mouse', name: 'A pet mouse', price: 5, note: 'Her name is Duchess. She lives in the attic, with you.', place: { x: 9.93, y: 3.1 } },
    { id: 'slippers', name: 'Soft slippers', price: 3, note: 'Running makes half the noise.' },
    { id: 'pocket', name: 'Deep apron pocket', price: 4, note: 'Hides one pinched thing if you are caught.' },
    { id: 'blanket', name: 'A warm blanket', price: 2, note: 'For your bed. Hardly any holes.', place: { x: 9.3, y: 2.45 } },
    { id: 'candle', name: 'A fat candle', price: 1, note: 'For the attic. Keeps off the dark.', place: { x: 10.1, y: 1.4 } },
    { id: 'picture', name: 'A picture of a ship', price: 3, note: 'For the attic wall. It might be a cow.', place: { x: 9.3, y: 0.6 } },
  ],
};

const cook: ShopDef = {
  id: 'cook',
  name: 'Mrs Suet, cook',
  hello: 'Paying, are you? Well! There is a first time for everything.',
  sold: 'Now eat it where nobody can see you. That includes me.',
  poor: 'No coins, no crumbs.',
  goods: [
    { id: 'currant bun', name: 'Currant bun', price: 1, note: 'Small, but honest.', food: true },
    { id: 'pork pie', name: 'Pork pie', price: 2, note: 'Fills a very large hole.', food: true },
    { id: 'plum pudding', name: 'Plum pudding', price: 3, note: 'You will need to sit down.', food: true },
  ],
};

const BELOW_STAIRS = ['attic', 'kitchen', 'servants', 'scullery', 'yard'];

const service: HouseDef = {
  ranks: ['Milk boy', 'Hall boy', 'Footman', 'Gentleman’s helper'],
  days: [
    { jobs: ['milk', 'scullery', 'boots'], rooms: BELOW_STAIRS, pay: 2, length: 150, hello: 'Larkspur House! Wipe your boots, Jim.' },
    { jobs: ['fires', 'brass', 'table'], rooms: [...BELOW_STAIRS, 'dining', 'hall'], pay: 3, length: 240, wears: 'hallboy', hello: 'Hall boy! Decent clothes, and every button matches. I am allowed in the hall now.' },
    {
      jobs: ['guests', 'tea', 'door'], rooms: [...BELOW_STAIRS, 'dining', 'hall', 'drawing', 'library'], pay: 5, length: 180, wears: 'livery',
      hello: 'Footman! Look at this uniform! When a bell rings, I hurry. But not so that anybody notices.',
      bells: [
        { job: 'tea', at: 25, limit: 100, ring: 'The drawing room bell! They want their tea, and they want it hot. The tray is in the kitchen.' },
        { job: 'door', at: 80, limit: 45, ring: 'The front door bell! I had better answer it.' },
      ],
    },
    {
      jobs: ['dress', 'studytea', 'spectacles', 'clocks'], rooms: [...BELOW_STAIRS, 'dining', 'hall', 'drawing', 'library', 'bedroom', 'study'], pay: 8, length: 240, wears: 'suit',
      hello: 'Gentleman’s helper! In a suit this smart I can go anywhere. Even the study.',
      bells: [{ job: 'studytea', at: 60, limit: 115, ring: 'The study bell! He wants his tea. The tray is in the kitchen.' }],
    },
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
  wakeAt: { x: 10, y: 3.05 },
  sentTo: { x: 22.5, y: 27 },
  spoons: { counter: 'butler', at: [{ x: 2.4, y: 15.45 }, { x: 3.6, y: 15.45 }, { x: 26.5, y: 12.7 }] },
  clues: [
    {
      id: 'spoon', x: 9.2, y: 22.4, look: 'Look in the drawer',
      words: 'One tin spoon, all bent. It says “Grimstone Workhouse”. What is that doing here?',
      musing: 'A workhouse spoon, in a house full of silver ones. Somebody kept it.',
    },
    {
      id: 'blanket', x: 34, y: 15.5, look: 'Look under the bench',
      words: 'A scratchy grey blanket, with a number sewn on: 27. We all had numbers.',
      musing: 'Number 27. Mine was 112. Whose was 27?',
    },
    {
      id: 'drawing', x: 4, y: 8.5, look: 'Look inside the thin book',
      words: 'A drawing of a gate. I know that gate. That is Grimstone’s gate, from the inside!',
      musing: 'Nobody draws that gate from the inside unless they have been inside.',
    },
    {
      id: 'portrait', x: 38.5, y: 3.2, look: 'Look at the picture facing the wall',
      words: 'A small boy in a big cap. Somebody has stuck paper over the name.',
      musing: 'The boy in the picture had the master’s eyebrows. Only smaller.',
    },
  ],
  rival: { kid: 'sneed', after: 12, sets: 'Nothing to see here. I am merely tiptoeing.', foiled: 'I was only looking at it! With my hands!' },
  pedlar: {
    x: 25, y: 30.6, cry: 'Pretty things! Useful things! Things!', shop: pedlar,
    meets: 'New milk boy, are you? I am Peg Tuppence, pedlar. When your jobs are done, find me here in the yard. I sell mice, I buy silver spoons, and I never ask questions.',
  },
  cook: { guard: 'cook', shop: cook },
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
    { x: 17.5, y: 4.5, text: 'Attic' },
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
