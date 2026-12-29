/* Shield Isles. Empires and the commanders who led them. p holds multipliers used by the rules; wild villages have none. */
const EMPIRES = [
  { id: 'rome', n: 'Rome', who: 'Romans', city: 'Roma', c: '#c8352f', d: 'Shield walls stop more', p: { block: .72 }, scale: [0, 2, 3, 5, 7, 8, 10], root: 196 },
  { id: 'byz', n: 'Byzantium', who: 'Byzantines', city: 'Constantinople', c: '#7c43c8', d: 'Greek fire: mages burn 25% hotter', p: { fire: 1.25 }, scale: [0, 1, 4, 5, 7, 8, 11], root: 175 },
  { id: 'ott', n: 'Ottomans', who: 'Ottomans', city: 'Bursa', c: '#1f9068', d: 'Catapults cost 25% less', p: { cost4: .75 }, scale: [0, 1, 4, 5, 7, 8, 10], root: 185 },
  { id: 'mon', n: 'Mongols', who: 'Mongols', city: 'Karakorum', c: '#2f7be4', d: 'Bows and cavalry cost 25% less', p: { cost2: .75, cost7: .75 }, scale: [0, 2, 4, 7, 9], root: 165 },
  { id: 'mau', n: 'Mauryas', who: 'Mauryas', city: 'Pataliputra', c: '#ee8420', d: 'Giants are 25% tougher', p: { giant: 1.25 }, scale: [0, 1, 4, 5, 7, 9, 10], root: 208 },
  { id: 'spa', n: 'Greece', who: 'Spartans', city: 'Sparta', c: '#8c1c2e', d: 'Spears hit 25% harder', p: { spear: 1.25 }, scale: [0, 1, 3, 5, 7, 8, 10], root: 190, like: 0 },
  { id: 'chi', n: 'China', who: 'Chinese', city: 'Xianyang', c: '#e8b820', d: 'Crossbows shoot 15% farther', p: { range: 1.15 }, scale: [0, 2, 5, 7, 9], root: 220 },
  { id: 'jap', n: 'Japan', who: 'Japanese', city: 'Kyoto', c: '#e67f9c', d: 'Samurai swords hit 15% harder', p: { sword: 1.15 }, scale: [0, 1, 5, 7, 8], root: 200 }];
/* Free villages use the number after the last empire. like: too close in colour to meet as strangers in one war. */
const WILD = EMPIRES.length;
const COMMANDERS = [
  { e: 0, n: 'Julius Caesar', s: 'Caesar', y: '100 to 44 BC', d: 'Ringed Alesia with siege works in 52 BC. Catapults reload 25% faster.', p: { reload: .75 } },
  { e: 0, n: 'Scipio Africanus', s: 'Scipio', y: '236 to 183 BC', d: 'Beat Hannibal at Zama in 202 BC. Charges hit 25% harder.', p: { charge: 1.25 } },
  { e: 1, n: 'Belisarius', s: 'Belisarius', y: 'about 500 to 565', d: 'Retook Carthage and Rome with small armies. Troops take 12% less damage.', p: { armor: .88 } },
  { e: 1, n: 'Basil II', s: 'Basil II', y: '958 to 1025', d: 'Left the empire a full treasury. Villages earn 20% more coins.', p: { gold: 1.2 } },
  { e: 2, n: 'Mehmed II', s: 'Mehmed II', y: '1432 to 1481', d: 'Broke the walls of Constantinople in 1453. Walls fall after 3 boulders, not 4.', p: { breach: .75 } },
  { e: 2, n: 'Suleiman I', s: 'Suleiman', y: '1494 to 1566', d: 'Ruled the empire at its height. Troops train 25% faster.', p: { train: 1.25 } },
  { e: 3, n: 'Genghis Khan', s: 'Genghis', y: 'about 1162 to 1227', d: 'United the steppe tribes in 1206. The army marches 12% faster.', p: { speed: 1.12 } },
  { e: 3, n: 'Subutai', s: 'Subutai', y: 'about 1175 to 1248', d: 'Won at Mohi in 1241 with fire and flanking. Bows shoot 20% faster.', p: { draw: .8 } },
  { e: 4, n: 'Chandragupta Maurya', s: 'Chandragupta', y: 'ruled about 321 to 297 BC', d: 'Built the first empire across northern India. Leads 30 troops, not 24.', p: { lead: 1.25 } },
  { e: 4, n: 'Ashoka', s: 'Ashoka', y: 'ruled about 268 to 232 BC', d: 'Turned from conquest to care after Kalinga. Troops heal twice as fast.', p: { heal: 2 } },
  { e: 5, n: 'Leonidas', s: 'Leonidas', y: 'died 480 BC', d: 'Held the pass at Thermopylae in 480 BC. Troops that hold their ground take 20% less damage.', p: { stand: .8 } },
  { e: 5, n: 'Lysander', s: 'Lysander', y: 'died 395 BC', d: 'Caught the Athenian fleet on the beach in 405 BC. The army marches 12% faster.', p: { speed: 1.12 } },
  { e: 6, n: 'Qin Shi Huang', s: 'Qin Shi Huang', y: '259 to 210 BC', d: 'United China in 221 BC under one law and one coin. Villages earn 20% more coins.', p: { gold: 1.2 } },
  { e: 6, n: 'Meng Tian', s: 'Meng Tian', y: 'died 210 BC', d: 'Joined up the walls of the north. Troops train 25% faster.', p: { train: 1.25 } },
  { e: 7, n: 'Oda Nobunaga', s: 'Nobunaga', y: '1534 to 1582', d: 'Broke the Takeda cavalry at Nagashino in 1575. Bows shoot 20% faster.', p: { draw: .8 } },
  { e: 7, n: 'Tokugawa Ieyasu', s: 'Ieyasu', y: '1543 to 1616', d: 'Won Japan at Sekigahara in 1600. Troops take 12% less damage.', p: { armor: .88 } }];
import { TECH } from './research.js';
const learned = (tm, k) => { let m = 1; for (const t in tm.tech) m *= TECH[t]?.p?.[k] || 1; return m; };
const perk = (tm, k) => tm.wild ? 1 : (EMPIRES[tm.emp]?.p[k] || 1) * (COMMANDERS[tm.cmd]?.p[k] || 1) * learned(tm, k) * (tm.boon?.[k] || 1);
export { EMPIRES, COMMANDERS, WILD, perk };
