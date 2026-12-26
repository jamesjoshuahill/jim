import type { LevelDef } from '../level.ts';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const LEFT = Math.PI;
const UP = -Math.PI / 2;

// See tiles.ts for the legend.
const map = [
  '########################################', // 0
  '#b.b.b.b.b.U#SS.k....SC#KKKKKKf.SS....O#', // 1  dormitory, office, kitchen
  '#...........#..........#...............#', // 2
  '#...........#...TTT....#..TTTf.........#', // 3
  '#...........#..........#..TTTT.........#', // 4
  '#U.b.b.b.b.b#C.......SS#O.........fKKK.#', // 5
  '######.##########.##########.###########', // 6
  '#..........C..............C............#', // 7  corridor
  '#......................................#', // 8
  '#..L..............L.................L..#', // 9
  '#####.#########.###########.############', // 10
  '#R.................C#L..L...SS....WW..O#', // 11 dining hall, laundry
  '#...................#..................#', // 12
  '#...TTTTTfTTTTT.....#..HHHHH...HHHHH...#', // 13
  '#...................#..................#', // 14
  '#...TTTTTTTTTTT.....#..HHHHH...HHHHH...#', // 15
  '#..................O#L..............f..#', // 16
  '#################.################.#####', // 17
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 18 yard
  '#,,,OXX,,,,,,,XX,,,,,,,,XXX,,,,,,,YY,,,#', // 19
  '#,,,,XX,,,,,,,XXO,,,,,,,,,,,,,,,,,YY,,,#', // 20
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 21
  '#,,,,,,,,XXX,,,,,,,,O,,,,XXX,,,,,,,,,,,#', // 22
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#', // 23
  '#,O,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,O,,#', // 24
  '####GG##################################', // 25
  '#-----------------O----------XX--------#', // 26 street
  '#--O-----------------------------------#', // 27
  '#=======VV=============VV==============#', // 28
  '#======================================#', // 29
  '#==============VV======================#', // 30
  '#---------O----------XX-------O-------E#', // 31
  '########################################', // 32
] as const;

export const workhouse: LevelDef = {
  id: 'workhouse',
  map,
  start: { tx: 3, ty: 3 },
  outsideStart: { tx: 1, ty: 26 },
  guards: [
    {
      id: 'matron',
      name: 'Matron Thistlewick',
      look: 'matron',
      cone: { range: 5.5, halfAngle: 0.5 },
      hearsBell: true,
      route: [
        { tx: 22, ty: 8 },
        { tx: 6, ty: 8, wait: 1.2, face: UP },
        { tx: 2, ty: 8, wait: 1.5, face: RIGHT },
        { tx: 17, ty: 8, wait: 1.5, face: RIGHT },
        { tx: 31, ty: 8, wait: 2, face: LEFT },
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
      hearsBell: true,
      route: [
        { tx: 27, ty: 2, wait: 4, face: UP },
        { tx: 36, ty: 3, wait: 2, face: LEFT },
        { tx: 32, ty: 4, wait: 2.5, face: DOWN },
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
      hearsBell: true,
      sleeper: true,
      route: [{ tx: 19, ty: 2, face: DOWN }],
      caughtLines: [
        'I was NOT asleep! I was resting my moustache!',
        'Harrumph! To bed, you little rascal!',
        'You woke me from a dream about pudding!',
      ],
    },
    {
      id: 'porter',
      name: 'Old Clankett',
      look: 'porter',
      cone: { range: 6, halfAngle: 0.45 },
      hearsBell: true,
      route: [
        { tx: 18, ty: 21, wait: 1, face: RIGHT },
        { tx: 30, ty: 21, wait: 1.5, face: UP },
        { tx: 30, ty: 18 },
        { tx: 18, ty: 18, wait: 1, face: LEFT },
        { tx: 8, ty: 18, wait: 1.5, face: DOWN },
        { tx: 5, ty: 23, wait: 2, face: RIGHT },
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
      cone: { range: 6.5, halfAngle: 0.45 },
      hearsBell: false,
      route: [
        { tx: 20, ty: 27, wait: 1, face: DOWN },
        { tx: 35, ty: 27, wait: 1.5, face: DOWN },
        { tx: 35, ty: 30, wait: 2, face: LEFT },
        { tx: 12, ty: 30, wait: 1.5, face: UP },
        { tx: 10, ty: 27, wait: 1.5, face: RIGHT },
      ],
      caughtLines: [
        "'Ello, 'ello! Bit small for a midnight stroll!",
        "I'd chase you further, but my boots pinch.",
        'Back to that gate, young scallywag!',
      ],
    },
  ],
  food: [
    { tx: 30, ty: 1, name: 'currant bun' },
    { tx: 29, ty: 3, name: 'pork pie' },
    { tx: 34, ty: 5, name: 'string of sausages' },
    { tx: 9, ty: 13, name: 'bowl of cold gruel' },
    { tx: 36, ty: 16, name: 'jam tart' },
  ],
  signs: [
    { tx: 6, ty: 6, text: 'DORMITORY' },
    { tx: 17, ty: 6, text: "MASTER'S OFFICE" },
    { tx: 28, ty: 6, text: 'KITCHEN' },
    { tx: 5, ty: 10, text: 'DINING HALL' },
    { tx: 15, ty: 10, text: 'DINING HALL' },
    { tx: 27, ty: 10, text: 'LAUNDRY' },
    { tx: 17, ty: 17, text: 'YARD' },
    { tx: 34, ty: 17, text: 'YARD' },
    { tx: 7, ty: 25, text: 'WAY OUT' },
  ],
};
