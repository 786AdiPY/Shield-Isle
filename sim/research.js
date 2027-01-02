/* Sword Isles. Research: everyone starts with swords and spears, the rest is bought once and works at once. */
const TECH = {
  bow: { n: 'Bowmaking', cost: 35, unit: 2, d: 'Unlocks Bows' },
  drill: { n: 'Drill yard', cost: 30, unit: 9, d: 'Unlocks the Squad of five' },
  trade: { n: 'Trade roads', cost: 60, p: { gold: 1.2 }, d: 'Villages earn 20% more' },
  mage: { n: 'Fire craft', cost: 80, unit: 6, need: 'bow', d: 'Unlocks Mages' },
  cat: { n: 'Siege works', cost: 75, unit: 4, need: 'drill', d: 'Unlocks Catapults' },
  giant: { n: 'Giant pact', cost: 100, unit: 5, need: 'cat', d: 'Unlocks Giants' },
  ship: { n: 'Shipwrights', cost: 40, sea: 1, d: 'Unlocks Transports and Warships' },
  flag: { n: 'Admiralty', cost: 60, sea: 1, need: 'ship', d: 'Unlocks the Flagship' },
  pots: { n: 'Fire pots', cost: 75, sea: 1, need: 'flag', d: 'Unlocks Bombard ships' },
  medic: { n: 'Field medicine', cost: 50, need: 'bow', p: { heal: 1.8 }, d: 'Troops heal 80% faster' },
  horse: { n: 'Horse breeding', cost: 65, unit: 7, need: 'drill', d: 'Unlocks Cavalry' },
  heavy: { n: 'Heavy cavalry', cost: 70, need: 'horse', p: { bard: 1.25, lance: 1.25 }, d: 'Riders are a quarter tougher and hit harder' },
  roads: { n: 'Forced march', cost: 55, need: 'horse', p: { speed: 1.1 }, d: 'Your army moves 10% faster' }
};
const unlocks = {}; for (const k in TECH) if (TECH[k].unit != null) unlocks[TECH[k].unit] = k;
const knows = (tm, unit) => !!tm.wild || unlocks[unit] == null || !!tm.tech[unlocks[unit]];
export { TECH, knows, unlocks };
