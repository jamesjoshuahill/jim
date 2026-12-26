import type { FolkDef, GuardDef, KidDef, LevelDef, StreetDef, StreetJobDef } from '../level.ts';
import type { PropDef } from '../props.ts';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const LEFT = Math.PI;
const UP = -Math.PI / 2;

const map = [
  '########################################', // 0
  '##########;;##################;;;#######', // 1  two short alleys off Tanner Street
  '##########;;##################;;;#######', // 2
  '##########;;##################;;;#######', // 3
  'f--------------------------------------f', // 4  Tanner Street
  'f======================================f', // 5
  'f======================================f', // 6
  'f======================================f', // 7
  'f--------------------------------------f', // 8
  '########;;###oooooooooooooooooooo###;;##', // 9  Candlewick Market, with an alley each side
  '########;;###oooooooooooooooooooo###;;##', // 10
  '########;;###oooooooooooooooooooo###;;##', // 11
  '#;;;;;;#;;###oooooooooooooooooooo###;;##', // 12 the den's yard
  '#;;;;;;;;;###oooooooooooooooooooo###;;##', // 13
  '#;;;;;;;;;###oooooooooooooooooooo###;;##', // 14
  '#;;;;;;#;;###oooooooooooooooooooo###;;##', // 15
  '########;;###oooooooooooooooooooo###;;##', // 16
  '########;;###oooooooooooooooooooo###;;##', // 17
  '#;;;;;;#;;###oooooooooooooooooooo###;;##', // 18 the washing yard
  '#;;;;;;;;;###oooooooooooooooooooo###;;##', // 19
  '#;;;;;;;;;###oooooooooooooooooooo###;;##', // 20
  '########;;###oooooooooooooooooooo###;;##', // 21
  'f--------------------------------------f', // 22 Grimstone Road, where Oliver comes in
  'f======================================f', // 23
  'f======================================f', // 24
  'f======================================f', // 25
  'f--------------------------------------f', // 26
  '#####;;#########gggggggggggggg####;;####', // 27 the Green, with a blind alley each side
  '#####;;#########gggggggggggggg####;;####', // 28
  '#####;;#########gggggggggggggg####;;####', // 29
  '#####;;#########gggggggggggggg####;;####', // 30
  '#####;;#########gggggggggggggg#;;;;;####', // 31
  '#####;;#########gggggggggggggg#;;;;;####', // 32
  '################gggggggggggggg##########', // 33
  '########################################', // 34
  '########################################', // 35
];

const props: PropDef[] = [
  // Tanner Street
  { kind: 'barrel', x: 10.5, y: 1.6 },
  { kind: 'crate', x: 11.5, y: 1.4, angle: 0.15 },
  { kind: 'basket', x: 32.3, y: 1.6 },
  { kind: 'crate', x: 30.5, y: 1.5, angle: -0.2 },
  { kind: 'lamp', x: 6.8, y: 4.7 },
  { kind: 'lamp', x: 24.6, y: 4.7 },
  { kind: 'lamp', x: 16.2, y: 8.7 },
  { kind: 'lamp', x: 35, y: 8.7 },
  { kind: 'doorstep', x: 3.5, y: 4.2 },
  { kind: 'doorstep', x: 19.5, y: 4.2 },
  { kind: 'doorstep', x: 27.5, y: 4.2 },
  { kind: 'doorstep', x: 36.5, y: 4.2, id: 'red-door' },
  { kind: 'cart', x: 14.8, y: 5.7, angle: -0.04 },
  { kind: 'barrel', x: 22.7, y: 4.5 },
  { kind: 'cart', x: 30, y: 7.3, angle: 0.05 },
  { kind: 'crate', x: 5.4, y: 8.5, angle: 0.2 },
  { kind: 'barrel', x: 6.4, y: 8.5 },

  // Candlewick Market
  { kind: 'well', x: 23, y: 16 },
  { kind: 'stall', x: 17, y: 12.4, id: 'apples', goods: 'rosy apple' },
  { kind: 'stall', x: 23.4, y: 11.6, id: 'potatoes', goods: 'hot potato' },
  { kind: 'stall', x: 29, y: 13, id: 'pies', goods: 'pork pie' },
  { kind: 'sacks', x: 14.1, y: 10 },
  { kind: 'basket', x: 14, y: 15.6 },
  { kind: 'crate', x: 20.2, y: 9.8, angle: 0.3 },
  { kind: 'barrel', x: 26.4, y: 10 },
  { kind: 'crate', x: 31.9, y: 10, angle: -0.1 },
  { kind: 'barrel', x: 32.3, y: 16.3 },
  { kind: 'cart', x: 17.4, y: 18.6, angle: 0.1 },
  { kind: 'basket', x: 26.3, y: 20.4 },
  { kind: 'organ', x: 30.6, y: 18.9 },
  { kind: 'lamp', x: 20, y: 21.3 },

  // The alley on the left, the den and the washing yard
  { kind: 'barrel', x: 8.5, y: 11.2 },
  { kind: 'crate', x: 9.45, y: 16.7, angle: 0.1 },
  { kind: 'den', x: 2.6, y: 12.7 },
  { kind: 'crate', x: 4.6, y: 12.5, angle: -0.15 },
  { kind: 'sacks', x: 6.2, y: 12.6 },
  { kind: 'basket', x: 1.6, y: 15.4 },
  { kind: 'carpet', x: 2.1, y: 18.9 },
  { kind: 'carpet', x: 4.1, y: 18.8 },
  { kind: 'carpet', x: 5.95, y: 18.9 },
  { kind: 'basket', x: 1.5, y: 20.5 },
  { kind: 'bucket', x: 3.2, y: 20.6 },

  // The alley on the right
  { kind: 'barrel', x: 37.5, y: 13.4 },
  { kind: 'crate', x: 36.5, y: 17, angle: -0.12 },
  { kind: 'barrel', x: 37.5, y: 19.6 },

  // Grimstone Road
  { kind: 'signpost', x: 2.6, y: 22.8 },
  { kind: 'lamp', x: 11.4, y: 22.7 },
  { kind: 'lamp', x: 34.6, y: 22.7 },
  { kind: 'lamp', x: 8.6, y: 26.2 },
  { kind: 'lamp', x: 30.8, y: 26.2 },
  { kind: 'cart', x: 6.6, y: 25.2, angle: 0.04 },
  { kind: 'barrel', x: 12.4, y: 22.5 },
  { kind: 'cart', x: 27.6, y: 23.7, angle: -0.06 },
  { kind: 'barrel', x: 36.9, y: 26.6 },
  { kind: 'crate', x: 2.2, y: 26.6, angle: 0.2 },
  { kind: 'barrel', x: 12.2, y: 26.6 },

  // The Green and its alleys
  { kind: 'tree', x: 17.6, y: 29.4 },
  { kind: 'tree', x: 28.3, y: 28.6 },
  { kind: 'tree', x: 25.4, y: 32.2 },
  { kind: 'bush', x: 17.1, y: 32.6 },
  { kind: 'bush', x: 20.7, y: 32.9 },
  { kind: 'bush', x: 28.9, y: 32.3 },
  { kind: 'bush', x: 24.6, y: 28.2 },
  { kind: 'bench', x: 21.4, y: 28.9, w: 1.8 },
  { kind: 'bootbox', x: 22.9, y: 29.6 },
  { kind: 'barrel', x: 5.5, y: 29.4 },
  { kind: 'crate', x: 6.5, y: 32.3, angle: 0.1 },
  { kind: 'crate', x: 34.5, y: 28.6, angle: 0.15 },
  { kind: 'basket', x: 35.4, y: 32.4 },
];

const folk: FolkDef[] = [
  // The ones with jobs.
  {
    id: 'loveday', name: 'Mrs Loveday', look: 'loveday', pocket: 2,
    route: [{ x: 7.6, y: 22.5, wait: 4, face: DOWN }, { x: 10, y: 23.4, wait: 4, face: LEFT }],
    lines: [], paper: { buys: true, line: 'Is there a page of lost dogs? I shall take one.' },
  },
  {
    id: 'inkpen', name: 'Mr Inkpen', look: 'inkpen', pocket: 1,
    route: [{ x: 15.2, y: 21.3, face: DOWN }],
    lines: [], paper: { buys: false, line: 'I have read it. I wrote it!' },
  },
  {
    id: 'buttons', name: 'Miss Buttons', look: 'buttons', pocket: 1,
    route: [{ x: 19.5, y: 4.6, wait: 6, face: DOWN }, { x: 20.9, y: 4.6, wait: 3, face: UP }],
    lines: [], paper: { buys: false, line: 'No time to read, dear. The shop is upside down!' },
  },
  {
    id: 'brisket', name: 'Mrs Brisket', look: 'brisket', pocket: 1,
    route: [{ x: 6.6, y: 20.2, face: RIGHT }],
    lines: [], paper: { buys: false, line: 'Newspaper? It only makes more dust.' },
  },
  {
    id: 'puddleby', name: 'Sir Percy Puddleby', look: 'puddleby', pocket: 2,
    route: [{ x: 22, y: 29.9, face: DOWN }],
    lines: [], paper: { buys: true, line: 'Splendid! I shall stand on it. For the mud, you know.' },
  },
  {
    id: 'flue', name: 'Mr Flue', look: 'flue', pocket: 1,
    route: [{ x: 33.4, y: 8.4, wait: 5, face: UP }, { x: 31.6, y: 8.5, wait: 4, face: UP }],
    lines: [], paper: { buys: false, line: 'I would only turn it black, look.' },
  },

  // Just out for a walk, or waiting for a parcel.
  {
    id: 'barnacle', name: 'Captain Barnacle', look: 'barnacle', pocket: 2,
    route: [{ x: 33.6, y: 26.5, wait: 6, face: UP }, { x: 38, y: 25.4, wait: 5, face: LEFT }],
    lines: ['Work? I have a parrot for that. Had. He got a better job.', 'Can you steer a ship? No? Then no.'],
    paper: { buys: true, line: 'Any news of the sea? I will have one, shipmate.' },
  },
  {
    id: 'quill', name: 'Professor Quill', look: 'quill', pocket: 2,
    route: [{ x: 19.8, y: 16.6, wait: 3, face: RIGHT }, { x: 26.4, y: 17.4, wait: 4, face: UP }, { x: 22.8, y: 19.4, wait: 3, face: DOWN }],
    lines: ['Can you spell “rhinoceros”? No? Then I have no work for you.', 'Hush, child, I am thinking. It is going badly.'],
    paper: { buys: true, line: 'Words! Lots of them! Yes, please.' },
  },
  {
    id: 'tansy', name: 'Nurse Tansy', look: 'tansy', pocket: 1,
    route: [{ x: 16.5, y: 26.5, wait: 3, face: DOWN }, { x: 29, y: 26.5, wait: 4, face: DOWN }],
    lines: ['No work, poppet. But do wash your neck.', 'I could give you some cough syrup? No? Suit yourself.'],
    paper: { buys: true, line: 'I will read it to my patients. It sends them right to sleep.' },
  },
  {
    id: 'fipps', name: 'Mr Fipps', look: 'fipps', pocket: 2,
    route: [{ x: 12.5, y: 8.4, wait: 2, face: UP }, { x: 28, y: 8.4, wait: 3, face: UP }, { x: 28.4, y: 4.6, wait: 3, face: UP }, { x: 9, y: 4.6, wait: 2, face: RIGHT }],
    lines: ['Late! Late! Ask me next Tuesday!', 'I count beans for a bank. We have enough children.'],
    paper: { buys: true, line: 'Quick! Give it here! I read as I run!' },
  },
  {
    id: 'plume', name: 'Lady Plume', look: 'plume', pocket: 2,
    route: [{ x: 36.4, y: 22.5, wait: 5, face: UP }, { x: 24, y: 22.5, wait: 4, face: UP }],
    lines: ['Work? I do not know the word.', 'Do not breathe on the feather.'],
    paper: { buys: false, line: 'A newspaper? It would clash with my gloves.' },
  },
  {
    id: 'posy', name: 'Rosie Posy', look: 'posy', pocket: 1,
    route: [{ x: 25.3, y: 14.6, face: DOWN }],
    lines: ['I can hardly sell my own flowers, lovey. Nobody can see them in this fog.', 'Try the ones with their hands full. They always want help.'],
    paper: { buys: false, line: 'Sorry, lovey. I spent my penny on daisies.' },
  },
  {
    id: 'wheeze', name: 'Mr Wheeze', look: 'wheeze', pocket: 1,
    route: [{ x: 30.6, y: 18.25, face: DOWN }],
    lines: ['I had a monkey for that. He has gone into politics.', 'I only know the one tune. Sorry.'],
    paper: { buys: true, line: 'Go on, then. The tune gets boring, even for me.' },
  },

  // The market. Keepers watch the front, and now and then look behind them.
  {
    id: 'pippin', name: 'Old Nan Pippin', look: 'pippin', pocket: 0, stall: 'apples',
    route: [{ x: 17, y: 11.5, wait: 7, face: DOWN }, { x: 17.6, y: 11.5, wait: 1.5, face: UP }],
    lines: ['Customers round the front, ducky!'], paper: { buys: false, line: '' },
  },
  {
    id: 'spud', name: 'Mr Spud', look: 'spud', pocket: 0, stall: 'potatoes',
    route: [{ x: 23.2, y: 10.7, wait: 6, face: DOWN }, { x: 23.9, y: 10.7, wait: 1.5, face: UP }],
    lines: ['Round the front, nipper. Mind, they are hot!'], paper: { buys: false, line: '' },
  },
  {
    id: 'crumb', name: 'Mrs Crumb', look: 'crumb', pocket: 0, stall: 'pies',
    route: [{ x: 29, y: 12.1, wait: 5, face: DOWN }, { x: 28.3, y: 12.1, wait: 1.5, face: UP }],
    lines: ['What are you doing back here? Front of the stall!'], paper: { buys: false, line: '' },
  },
];

const jobs: StreetJobDef[] = [
  {
    kind: 'find', id: 'dog', title: 'Find the lost dog', giver: 'loveday', pay: 3, at: { x: 32, y: 31.9 },
    offer: 'My little Biscuit has run off! He loves a quiet alley. Find him, please!',
    reminder: 'Have you found Biscuit? He is small and brown, and he hides in alleys.',
    thanks: 'Biscuit! You naughty, lovely boy! Here are three coins, dear.',
    goal: 'Find Biscuit, a little brown dog who likes quiet alleys', back: 'Take Biscuit back to Mrs Loveday',
  },
  {
    kind: 'sell', id: 'papers', title: 'Sell the newspapers', giver: 'inkpen', pay: 3, what: 'newspapers', count: 5,
    offer: 'Sell five of these for me! Ask nicely, and only ask once.',
    reminder: 'Not sold them yet? Try anyone. Some like to read, and some do not.',
    thanks: 'All five? You are a natural! Three coins for you.',
    goal: 'Sell five newspapers', back: 'Tell Mr Inkpen they are all sold',
  },
  {
    kind: 'deliver', id: 'parcel', title: 'Deliver the parcel', giver: 'buttons', pay: 2, what: 'parcel', to: 'barnacle',
    offer: 'Take this to a sailor with a wooden leg. I forget his name. And where he is.',
    reminder: 'A sailor, dear. Big beard, wooden leg. You cannot miss him!',
    thanks: 'My new sock! Just the one, see? Two coins for you, shipmate.',
    goal: 'Take the parcel to a sailor with a wooden leg',
  },
  {
    kind: 'work', id: 'carpets', title: 'Beat the carpets', giver: 'brisket', pay: 3,
    offer: 'Beat those three carpets for me. Pretend they are somebody you dislike.',
    reminder: 'Hold Space beside a carpet, and give it a good wallop!',
    thanks: 'Not a speck left! Three coins, and well earned.',
    goal: 'Beat the three carpets in the washing yard',
  },
  {
    kind: 'work', id: 'boots', title: 'Polish the boots', giver: 'puddleby', pay: 2,
    offer: 'I seem to have stepped in the park. All of it. Would you polish my boots?',
    reminder: 'The boot box is just beside me. Hold Space and rub!',
    thanks: 'I can see my own moustache in them! Two coins, my good child.',
    goal: 'Polish the boots at the boot box',
  },
  {
    kind: 'climb', id: 'chimney', title: 'Sweep a chimney', giver: 'flue', pay: 3, door: 'red-door',
    offer: 'That chimney is far too thin for me, and just right for you. In at the red door, and up!',
    reminder: 'The red door, over the road. Brush every patch, and mind what falls on you!',
    thanks: 'I saw you pop out of the top! Three coins. Do not touch anything white.',
    goal: 'Go in at the red door and sweep the chimney',
  },
];

const street: StreetDef = {
  folk,
  jobs,
  stalls: [
    { id: 'apples', sells: 'rosy apple', price: 1, spare: 2 },
    { id: 'potatoes', sells: 'hot potato', price: 2, spare: 2 },
    { id: 'pies', sells: 'pork pie', price: 3, spare: 2 },
  ],
  crust: 'heel of bread',
};

const guards: GuardDef[] = [
  {
    id: 'plumley',
    name: 'Constable Plumley',
    look: 'constable',
    cone: { range: 6.5, halfAngle: 0.5 },
    staff: false,
    route: [
      { x: 14, y: 24.6, wait: 1.5, face: UP },
      { x: 21.6, y: 21, wait: 2, face: UP },
      { x: 28.4, y: 17.2, wait: 2, face: UP },
      { x: 31, y: 21.4, wait: 1, face: DOWN },
      { x: 36.6, y: 24.3, wait: 2, face: LEFT },
      { x: 22, y: 25.8, wait: 2, face: DOWN },
      { x: 9, y: 24.2, wait: 1.5, face: RIGHT },
    ],
    caughtLines: [
      "'Ello again, Oliver! I never forget a cheeky face.",
      'Those are not your coins, are they? I can hear them blushing.',
      'I chased you all this way in these boots. The cheek!',
    ],
  },
  {
    id: 'nettle',
    name: 'Constable Nettle',
    look: 'beanpole',
    cone: { range: 6.5, halfAngle: 0.5 },
    staff: false,
    route: [
      { x: 18, y: 6.2, wait: 1.5, face: DOWN },
      { x: 20.4, y: 10.9, wait: 2, face: DOWN },
      { x: 19.8, y: 14.8, wait: 2, face: RIGHT },
      { x: 26.4, y: 12.6, wait: 2, face: UP },
      { x: 27.4, y: 6.4, wait: 1, face: RIGHT },
      { x: 36.4, y: 6.2, wait: 2, face: LEFT },
      { x: 4, y: 6.4, wait: 2, face: RIGHT },
    ],
    caughtLines: [
      'Long legs, you see. I hardly had to run.',
      'Pinching is against the law. I have it written on my cuff.',
      'Got you! My first one this week. Do not tell the sergeant.',
    ],
  },
];

const kids: KidDef[] = [
  {
    id: 'mags',
    name: 'Mags',
    look: 'mags',
    route: [{ x: 12.6, y: 24.4, wait: 6, face: DOWN }, { x: 14.6, y: 22.5, wait: 6, face: LEFT }],
    role: {
      friend: true,
      favour: {
        kind: 'tips',
        find: {
          dog: 'See the lady with a lead and no dog? Ask her. Something is missing.',
          papers: 'Old Inkpen sells newspapers on the corner of the market. He has sore feet.',
          parcel: 'Miss Buttons has a shop on Tanner Street, up at the top. She is always losing things.',
          carpets: 'Mrs Brisket is in the washing yard, up the alley on the left. Mind her beater!',
          boots: 'There is a gentleman on the Green with the muddiest boots in London.',
          chimney: 'Mr Flue is a sweep, up on Tanner Street. He is as black as his brush, so look twice.',
        },
        help: {
          dog: 'A little brown dog? I heard yapping in the blind alley, past the Green. Go right.',
          papers: 'Try folk with spectacles, or folk standing about. Do not bother with the feather lady.',
          parcel: 'A wooden leg? You hear him before you see him. Tap, tap, over on the right of our road.',
          carpets: 'Stand right beside a carpet and hold Space. Shut your mouth, or you will eat dust!',
          boots: 'The boot box is right next to him. Hold Space, and do not breathe in.',
          chimney: 'If dust trickles down, move! Soot comes next. Or keep under a ledge.',
        },
        otherwise: ['You did every job? Get back to the den. There is going to be supper!'],
      },
    },
    lines: ['Welcome to London! It is mostly fog.'],
  },
  {
    id: 'jem',
    name: 'Jem',
    look: 'jem',
    route: [{ x: 20.8, y: 19, wait: 5, face: RIGHT }, { x: 25.2, y: 20.8, wait: 6, face: UP }],
    role: { friend: true, favour: { kind: 'racket', shout: 'Help! A pig is loose! A huge pig!' } },
    lines: ['Coppers after you? Watch this. Then run!'],
  },
  {
    id: 'sprat',
    name: 'Sprat',
    look: 'sprat',
    route: [{ x: 3.8, y: 14.2, face: RIGHT }],
    role: { friend: true, favour: { kind: 'tip' } },
    lines: [
      'This is our den. Slip in whenever you like, but not with a copper watching!',
      'If a copper is after you, lie low in the den. They forget much quicker.',
      'Do every job you can find, then come back and tell us about it!',
      'Folk only mind if you pinch things. So creep up behind them. Or do not!',
    ],
  },
];

export const streets: LevelDef = {
  id: 'streets',
  map,
  props,
  start: { x: 1.9, y: 24 },
  guards,
  kids,
  jobs: [
    { id: 'carpets', title: 'Beat the carpets', verb: 'beat the carpet', at: 'carpet', seconds: 4, pose: 'beat' },
    { id: 'boots', title: 'Polish the boots', verb: 'polish the boots', at: 'bootbox', seconds: 6, pose: 'scrub' },
  ],
  offLimits: [],
  food: [],
  signs: [
    { x: 4.5, y: 21, text: 'Grimstone Road' },
    { x: 34.5, y: 21, text: 'Grimstone Road' },
    { x: 7.2, y: 3, text: 'Tanner Street' },
    { x: 37.6, y: 3, text: 'Tanner Street' },
  ],
  street,
};
