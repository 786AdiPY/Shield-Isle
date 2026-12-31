/* Shield Isles. Endless story: chapter after chapter with one ruler, until the captain falls. Each empire brings its own commander. */
import { TYPES, rng, coastOf } from './world.js';
import { EMPIRES, COMMANDERS } from './empires.js';
import { LEVELS, create, spawn, squad, men, owns } from './state.js';
import { TECH } from './research.js';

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
  'Pataliputra lies behind you. Ahead are quiet villages that have never seen a wheel on a banner.',
  'Sparta gives you no walls and no speeches, only spears and men who know how to stand. It has been enough before.',
  'The roads from Xianyang are straight and new. Take the standard measures, the round coins and the crossbows with you.',
  'The cherry trees around Kyoto are bare when you ride out. You mean to see them bloom over every hill you can name.'];
const LINES = [
  r => `The far hills belong to ${r}. Scouts have already seen your smoke.`, r => `Traders warn you about ${r}. They say the army there trains at night.`,
  r => `A gift arrives from ${r}: an empty helmet. Everyone in camp knows what it means.`, r => `The villages here pay tax to ${r}. Most of them would rather not.`,
  r => `Rain on the road, and then the banners of ${r} on the ridge.`, r => `Old soldiers remember ${r}. None of them want to talk about it.`];
const PLACE = { isles: 'the shattered isles', lake: 'the great lake', dry: 'the golden plains', wild: 'the autumn forest', high: 'the cold highlands', cross: 'the green crossroads' };
const TITLES = ['The First Settlement', 'Beyond the Frontier', 'Smoke on the Ridge', 'Three Banners', 'The Broken Bridge', 'Winter Stores', 'A Castle in the Clouds', 'River of Shields', 'The Long March', 'Crown of Stone', 'The Hollow Hills', 'No Road Home'], ONE = ['The Last', 'The Silent', 'The Burning', 'The Iron', 'The Endless', 'The Forgotten'], TWO = ['Harvest', 'Gate', 'Valley', 'Winter', 'Horizon'];
const roman = n => [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
const name = ch => TITLES[ch - 1] || `${ONE[ch % 6]} ${TWO[ch % 5]}`;
/* Objectives. now() gives progress towards n. keep: must still be true at the end. */
const GOALS = {
  hold: { n: ch => Math.min(7, 3 + Math.floor(ch / 2)), t: n => `Hold ${n} villages at once`, now: S => owns(S, 0).length },
  grow: { n: ch => ch < 6 ? 2 : 3, t: n => `Grow a village into a ${LEVELS[n].toLowerCase()}`, now: S => Math.max(0, ...owns(S, 0).map(v => v.l)) },
  hill: { n: () => 1, t: () => 'Take a mountain village', now: S => owns(S, 0).filter(v => v.hill).length },
  build: { n: () => 3, t: n => `Build ${n} features in your castles`, now: S => S.st.built },
  port: { n: () => 1, t: () => 'Build a port and launch a ship', now: S => Math.min(1, S.st.launched || 0) },
  sink: { n: ch => ch < 6 ? 2 : 4, t: n => `Sink ${n} enemy ships`, now: S => S.st.sunk || 0 },
  study: { n: () => 2, t: n => `Unlock ${n} things in research`, now: S => S.st.learned },
  kills: { n: ch => 25 + 5 * Math.min(9, ch), t: n => `Beat ${n} soldiers`, now: S => S.teams[0].kills },
  duel: { n: () => 1, t: () => 'Win a duel against an enemy leader', now: S => S.st.duels },
  safe: { keep: 1, n: () => 0, t: () => 'Never lose a village', now: S => S.st.lost, unit: '' },
  brave: { keep: 1, n: () => 50, t: n => `Keep your leader above ${n}% health`, now: S => S.st.low },
  fast: { keep: 1, n: ch => 12 + 3 * Math.min(3, Math.ceil(ch / 3)), t: n => `Win within ${n} minutes`, now: S => S.time / 60 } };
const SECOND = ['hold', 'grow', 'build', 'hill', 'study'], BONUS = ['safe', 'duel', 'kills', 'brave', 'fast'];
function aims(S) { // pick this chapter's objectives, skipping any that cannot be done any more
  const c = S.story, ch = c.ch, off = c.off || 0; let a = SECOND[(ch - 1) % 5]; if (a === 'study' && Object.keys(TECH).length - Object.keys(S.teams[0].tech).length < 2) a = 'hold'; let b = BONUS[(ch - 1 + (ch > 1 ? off : 0)) % 5]; const wet = !!coastOf(S.type, S.seed); if (wet) { a = 'port'; if (ch > 3 && b === 'duel' || S.type === 'isles') b = 'sink'; }
  S.st = { built: 0, learned: 0, duels: 0, lost: 0, low: 100, duel: -1 }; c.obj = [{ k: 'win', t: c.goal, done: 0 }, ...[a, b].map(k => ({ k, n: GOALS[k].n(ch), t: GOALS[k].t(GOALS[k].n(ch)), done: 0 }))];
}
/* Called after every step. Returns the objective that was just reached or just missed, if any. */
function track(S) {
  const c = S.story, s = S.st; if (!c?.obj || !s) return null; const me = S.units.find(u => u.id === S.teams[0].cap); if (me) s.low = Math.min(s.low, me.hp / me.mx * 100); if (S.duel) s.duel = S.duel.a === 0 ? S.duel.b : S.duel.a; let news = null;
  for (const e of S.ev) { if (e.e === 'built' && !e.t) s.built++; else if (e.e === 'launched' && !e.t) s.launched = (s.launched || 0) + 1; else if (e.e === 'learned' && !e.t) s.learned++; else if (e.e === 'taken' && e.was === 0) s.lost++; else if (e.e === 'conquest') { if (e.by === 0 && e.t === s.duel) s.duels++; s.duel = -1; } else if (e.e === 'fled') s.duel = -1; }
  for (const o of c.obj) { if (o.done || o.miss || o.k === 'win') continue; const G = GOALS[o.k], v = G.now(S); if (G.keep) { if (o.k === 'brave' ? v < o.n : v > o.n) { o.miss = 1; news = o; } } else if (v >= o.n) { o.done = 1; news = o; } } return news;
}
const progress = (S, o) => { const G = GOALS[o.k]; if (!G || o.done || o.miss) return ''; const v = G.now(S); return o.k === 'fast' ? `${Math.floor(v)} of ${o.n} min` : G.keep ? 'So far, so good' : o.n > 1 ? `${Math.min(o.n, v)}/${o.n}` : ''; };
/* c carries over: tech, blades, armor, coins, veterans, boons, and the last lands and rivals so they don't repeat */
/* One word or number decides every land of a run: the same seed gives the same maps, rivals and gifts, chapter by chapter */
const hash = t => { let h = 2166136261; for (const c of String(t).trim().toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return (h ^ h >>> 16) >>> 0; };
const seedOf = (t, ch = 0) => /^\d{1,9}$/.test(String(t).trim()) && !ch ? Math.max(1, +t) : 1 + hash(ch ? `${String(t).trim().toLowerCase()}/${ch}` : t) % 999999, fresh = () => String(100000 + Math.random() * 899999999 | 0);
const placeOf = (ch, off = 0) => ch % 3 === 2 ? ch % 2 ? 'isles' : 'lake' : ['cross', 'dry', 'wild', 'high'][(ch - 1 + off) % 4], first = t => ({ type: placeOf(1, hash(t) % 4), seed: seedOf(t, 1) });
function chapter(c, emp) {
  c.seed ||= fresh(); const ch = c.ch, type = placeOf(ch, c.off), rivals = ch < 3 ? 1 : ch < 6 ? 2 : 3;
  const S = create({ emp, cmd: emp * 2, type, rivals, diff: 1, heirs: ch > 4, tough: ch > 9 ? 2 : ch > 4 ? 1 : 0, seed: seedOf(c.seed, ch) }), tm = S.teams[0]; S.story = c; S.bot = pace(ch);
  Object.assign(tm, { tech: { ...c.tech }, ren: c.ren || 0, atk: c.atk || 0, arm: c.arm || 0, boon: { ...c.boon }, gold: Math.max(70, Math.min(260, c.gold || 0)) + (c.coins || 0) }); c.coins = 0;
  const v = S.vil[0]; (c.vets || []).forEach((k, i) => spawn(S, 0, k, v.x + Math.cos(i * 1.3) * 3, v.y + Math.sin(i * 1.3) * 3));
  const names = S.teams.slice(1).filter(t => !t.wild).map(t => COMMANDERS[t.cmd].n), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  c.title = `Chapter ${ch}`; c.text = (ch === 1 ? START[emp] + ' ' : `Your banner reaches ${PLACE[type]}. `) + LINES[(ch * 7 + (c.off || 0)) % LINES.length](list); c.goal = `Defeat ${list}`; c.name = name(ch); aims(S); return S;
}
function begin(emp, medals = 0, seed = '') { seed = String(seed).trim() || fresh(); return chapter({ seed, ch: 1, vets: Array(Math.min(6, Math.floor(medals / 5))).fill(1), off: hash(seed) % 4, tech: {}, boon: {}, kills: 0, taken: 0, time: 0 }, emp); }
function close(S) { // chapter won: objectives, rewards, and what the ruler takes along
  const c = S.story, tm = S.teams[0], rank = [2, 3, 3, 0, 5, 6, 4, 4]; Object.assign(c, { tech: { ...tm.tech }, ren: Math.floor((tm.ren || 0) * .5), atk: tm.atk, arm: tm.arm, gold: Math.floor(tm.gold * .5), kills: c.kills + tm.kills, taken: c.taken + tm.taken, time: c.time + S.time });
  c.vets = men(S, 0).sort((a, b) => rank[b.k] - rank[a.k]).slice(0, 12).map(u => u.k); const pool = BOONS.filter(b => b.k !== 'fire' || c.tech.mage).filter(b => b.k !== 'bow' || c.tech.bow); if (!c.obj) aims(S);
  for (const o of c.obj) { if (o.k === 'win') o.done = 1; else if (GOALS[o.k].keep && !o.miss) o.done = 1; } const [, two, three] = c.obj, t = c.tech, kinds = [1, 0, ...(t.bow ? [2] : []), ...(t.mage ? [6] : []), ...(t.horse ? [7] : []), ...(t.giant ? [5] : [])], unit = two.done ? c.ch === 1 ? 1 : kinds[c.ch % kinds.length] : -1;
  c.won = { ch: c.ch, name: c.name || name(c.ch), obj: c.obj.map(o => ({ t: o.t, done: o.done })), gold: 120 + (two.done ? 80 : 0) + (three.done ? 50 : 0), unit, medals: 1 + (three.done ? 1 : 0), gems: 2 }; c.coins = (c.coins || 0) + c.won.gold; if (unit >= 0) c.vets.push(unit); c.offer = []; const luck = { r: seedOf(c.seed ||= fresh(), c.ch) }; while (c.offer.length < 3) { const b = pool.splice(rng(luck) * pool.length | 0, 1)[0]; c.offer.push(b.k); } return c.offer.map(k => BOONS.find(b => b.k === k));
}
function next(S, pick) { const c = S.story, b = BOONS.find(b => b.k === pick); c.ch++; if (b?.p) for (const k in b.p) c.boon[k] = (c.boon[k] || 1) * b.p[k]; if (b?.men) c.vets = [...c.vets, ...b.men]; if (b?.coins) c.coins = (c.coins || 0) + b.coins; c.offer = c.won = null; return chapter(c, S.teams[0].emp); }
const Story = { seedOf, first, fresh, GOALS, name, roman, aims, track, progress, BOONS, begin, close, next, pace }; export { Story };
