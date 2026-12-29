/* Shield Isles. Research: everyone starts with swords and spears, the rest is bought once and works at once. */
const TECH = {
  bow: { n: 'Bowmaking', cost: 35, unit: 2, d: 'Unlocks Bows' },
  drill: { n: 'Drill yard', cost: 30, unit: 9, d: 'Unlocks the Squad of five' },
  trade: { n: 'Trade roads', cost: 60, p: { gold: 1.2 }, d: 'Villages earn 20% more' },
  mage: { n: 'Fire craft', cost: 80, unit: 6, need: 'bow', d: 'Unlocks Mages' },
  cat: { n: 'Siege works', cost: 75, unit: 4, need: 'drill', d: 'Unlocks Catapults' },
  giant: { n: 'Giant pact', cost: 100, unit: 5, need: 'cat', d: 'Unlocks Giants' },
  medic: { n: 'Field medicine', cost: 50, need: 'bow', p: { heal: 1.8 }, d: 'Troops heal 80% faster' },
  roads: { n: 'Forced march', cost: 55, need: 'drill', p: { speed: 1.1 }, d: 'Your army moves 10% faster' }
};
const unlocks = {}; for (const k in TECH) if (TECH[k].unit != null) unlocks[TECH[k].unit] = k;
const knows = (tm, unit) => !!tm.wild || unlocks[unit] == null || !!tm.tech[unlocks[unit]];
export { TECH, knows, unlocks };
