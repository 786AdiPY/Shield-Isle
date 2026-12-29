/* Shield Isles. Endless story: chapter after chapter with one ruler, until the captain falls. Each empire brings its own commander. */
import { TYPES, rng } from './world.js';
import { EMPIRES, COMMANDERS } from './empires.js';
import { create, spawn, squad, men } from './state.js';

const BOONS = [
  { k: 'gold', n: 'Fuller markets', d: 'Villages earn 15% more from now on', p: { gold: 1.15 } },
  { k: 'armor', n: 'Thicker shields', d: 'Everyone takes 8% less damage', p: { armor: .92 } },
  { k: 'charge', n: 'Fierce charge', d: 'Charges hit 20% harder', p: { charge: 1.2 } },
  { k: 'speed', n: 'Light packs', d: 'The army walks 6% faster', p: { speed: 1.06 } },
  { k: 'train', n: 'Drill masters', d: 'Troops train 15% faster', p: { train: 1.15 } },
  { k: 'heal', n: 'Camp healers', d: 'Troops heal 40% faster', p: { heal: 1.4 } },
  { k: 'fire', n: 'Hotter embers', d: 'Mages burn 20% hotter', p: { fire: 1.2 } },
  { k: 'bow', n: 'Longer bows', d: 'Archers hit 15% harder', p: { bow: 1.15 } },
  { k: 'men', n: 'Volunteers', d: 'Six more soldiers join you right now', men: [0, 0, 0, 1, 1, 0] },
  { k: 'coins', n: 'Spoils of war', d: 'Start the next chapter with 150 more coins', coins: 150 }];
/* Rivals wake up a little faster every chapter, and never stop getting better */
function pace(ch) { const k = ch - 1; return { income: Math.min(1.35, .42 + .055 * k), react: Math.max(.8, 2.9 - .2 * k), first: Math.max(15, 100 - 9 * k), peace: Math.max(90, 420 - 30 * k), home: Math.max(140, 720 - 50 * k), ahead: Math.min(6, Math.floor(k / 2.5)), army: Math.min(2, .8 + .08 * k), soft: Math.min(1.25, .65 + .035 * k), leader: Math.min(1, .22 + .045 * k) }; }
const START = [
  'Rome has given you one village and a handful of men. The roads past it belong to nobody, so far.',
  'The court in Constantinople sends you out with a small guard and an old map. Win back what the empire let slip.',
  'From Bursa the road runs in every direction. Pick one, and let the drums follow.',
  'The steppe is wide and the herds are thin. Your riders look to you for a better home.',
  'Pataliputra lies behind you. Ahead are quiet villages that have never seen a wheel on a banner.'];
const LINES = [
  r => `The far hills belong to ${r}. Scouts have already seen your smoke.`, r => `Traders warn you about ${r}. They say the army there trains at night.`,
  r => `A gift arrives from ${r}: an empty helmet. Everyone in camp knows what it means.`, r => `The villages here pay tax to ${r}. Most of them would rather not.`,
  r => `Rain on the road, and then the banners of ${r} on the ridge.`, r => `Old soldiers remember ${r}. None of them want to talk about it.`];
const PLACE = { dry: 'the golden plains', wild: 'the autumn forest', high: 'the cold highlands', cross: 'the green crossroads' };
/* c carries over: tech, blades, armor, coins, veterans, boons, and the last lands and rivals so they don't repeat */
function chapter(c, emp) {
  const ch = c.ch, order = ['cross', 'dry', 'wild', 'high'], type = order[(ch - 1 + (c.off || 0)) % 4], rivals = ch < 3 ? 1 : ch < 6 ? 2 : 3;
  const S = create({ emp, cmd: emp * 2, type, rivals, diff: 1, heirs: ch > 4, tough: ch > 9 ? 2 : ch > 4 ? 1 : 0, seed: 1 + Math.random() * 99999 | 0 }), tm = S.teams[0]; S.story = c; S.bot = pace(ch);
  Object.assign(tm, { tech: { ...c.tech }, atk: c.atk || 0, arm: c.arm || 0, boon: { ...c.boon }, gold: Math.max(70, Math.min(260, c.gold || 0)) + (c.coins || 0) }); c.coins = 0;
  const v = S.vil[0]; (c.vets || []).forEach((k, i) => spawn(S, 0, k, v.x + Math.cos(i * 1.3) * 3, v.y + Math.sin(i * 1.3) * 3));
  const names = S.teams.slice(1).filter(t => !t.wild).map(t => COMMANDERS[t.cmd].n), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  c.title = `Chapter ${ch}`; c.text = (ch === 1 ? START[emp] + ' ' : `Your banner reaches ${PLACE[type]}. `) + LINES[(ch * 7 + (c.off || 0)) % LINES.length](list); c.goal = `Defeat ${list}`; return S;
}
function begin(emp) { return chapter({ ch: 1, off: Math.random() * 4 | 0, tech: {}, boon: {}, kills: 0, taken: 0, time: 0 }, emp); }
function close(S) { // chapter won: what the ruler takes along
  const c = S.story, tm = S.teams[0], rank = [2, 3, 3, 0, 5, 6, 4]; Object.assign(c, { tech: { ...tm.tech }, atk: tm.atk, arm: tm.arm, gold: Math.floor(tm.gold * .5), kills: c.kills + tm.kills, taken: c.taken + tm.taken, time: c.time + S.time });
  c.vets = men(S, 0).sort((a, b) => rank[b.k] - rank[a.k]).slice(0, 12).map(u => u.k); const pool = BOONS.filter(b => b.k !== 'fire' || c.tech.mage).filter(b => b.k !== 'bow' || c.tech.bow); c.offer = []; while (c.offer.length < 3) { const b = pool.splice(Math.random() * pool.length | 0, 1)[0]; c.offer.push(b.k); } return c.offer.map(k => BOONS.find(b => b.k === k));
}
function next(S, pick) { const c = S.story, b = BOONS.find(b => b.k === pick); c.ch++; if (b?.p) for (const k in b.p) c.boon[k] = (c.boon[k] || 1) * b.p[k]; if (b?.men) c.vets = [...c.vets, ...b.men]; if (b?.coins) c.coins = b.coins; c.offer = null; return chapter(c, S.teams[0].emp); }
const Story = { BOONS, begin, close, next, pace }; export { Story };
