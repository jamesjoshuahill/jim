/** How much each thing fills you up, out of 100. */
export const FOOD_FILLS: Readonly<Record<string, number>> = {
  'pork pie': 45,
  'string of sausages': 40,
  'plum pudding': 60,
  'baked potato': 35,
  'lump of cheese': 30,
  'jam tart': 25,
  'currant bun': 25,
  'rosy apple': 25,
  'hot potato': 35,
  'heel of bread': 20,
  'bowl of cold gruel': 15,
  'bowl of porridge': 45,
  'iced cake': 35,
};

/** How fast you walk, run and work: 0.7 when famished, 1 at half full, 1.12 when stuffed. */
export function pace(energy: number): number {
  return energy < 50 ? 0.7 + (0.3 * energy) / 50 : 1 + (0.12 * (energy - 50)) / 50;
}

export function hungerWord(energy: number): string {
  if (energy < 10) return 'Famished';
  if (energy < 25) return 'Very hungry';
  if (energy < 50) return 'Hungry';
  if (energy < 80) return 'Not bad';
  return 'Full up';
}
