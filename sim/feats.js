/* Shield Isles. Leader skills, the war cry and rest at a camp.
   Every kingdom has its own cry and two skills. They open as the leader earns renown: one for every enemy his army beats, ten for a leader,
   eight for a village, fifteen for a duel. A skill is an order like any other, so rivals use the same ones.
   tm.ren renown, tm.fc seconds until each skill is ready, tm.fx what is at work right now, tm.fear how long his men stay shaken. */
import { DT, W, KIND, WOOD, tileOf, solid, rng } from './world.js';
import { hurt, cheer } from './battle.js';
import { foe, capOf, going } from './state.js';

const NEED = [12, 36], WAIT = [40, 75], NEAR = 14;
/* k: what it does. t: how long it lasts. n: how many shots. */
const FEATS = [
  { cry: 'Roma victrix!', l: [{ n: 'Testudo', s: 'Testudo', k: 'ward', t: 9, i: 'wall', d: 'Shields overlap. Arrows do almost nothing, blows a third less' }, { n: 'Scorpions', s: 'Bolts', k: 'bolts', n2: 14, i: 'bolt', d: 'Heavy bolts strike the thickest group ahead' }] },
  { cry: 'Nika!', l: [{ n: 'Greek fire', s: 'Fire', k: 'fire', n2: 5, i: 'fire', d: 'Burning pots land on the group ahead' }, { n: 'Varangian oath', s: 'Oath', k: 'fury', t: 10, i: 'axe', d: 'Everyone hits 40% harder' }] },
  { cry: 'Hücum!', l: [{ n: 'Mehter drums', s: 'Drums', k: 'haste', t: 11, i: 'drum', d: 'The army runs, and hits 15% harder' }, { n: 'Great bombard', s: 'Bombard', k: 'stone', n2: 5, i: 'stone', d: 'Five boulders. They crack walls and gates too' }] },
  { cry: 'Uragshaa!', l: [{ n: 'Arrow storm', s: 'Arrows', k: 'rain', n2: 26, i: 'rain', d: 'A cloud of arrows on the group ahead' }, { n: 'Black banner', s: 'Banner', k: 'dread', t: 9, i: 'skull', d: 'Enemies close by reel back and lose heart' }] },
  { cry: 'Jai Magadha!', l: [{ n: 'Healers', s: 'Heal', k: 'mend', i: 'herb', d: 'Everyone near gets a third of his health back' }, { n: 'Elephant charge', s: 'Trample', k: 'quake', i: 'tusk', d: 'Tramples a lane straight ahead' }] },
  { cry: 'Alala!', l: [{ n: 'Phalanx', s: 'Phalanx', k: 'ward', t: 9, i: 'wall', d: 'Shields overlap. Arrows do almost nothing, blows a third less' }, { n: 'Hold the pass', s: 'Stand', k: 'stand', t: 9, i: 'pass', d: 'Nobody falls back: blows do 60% less, feet move slowly' }] },
  { cry: 'Shā!', l: [{ n: 'Crossbow volley', s: 'Volley', k: 'rain', n2: 22, i: 'rain', d: 'A cloud of bolts on the group ahead' }, { n: 'Fire arrows', s: 'Fire', k: 'fire', n2: 7, i: 'fire', d: 'Burning arrows land on the group ahead' }] },
  { cry: 'Ei, ei, o!', l: [{ n: 'Iai strike', s: 'Iai cut', k: 'dash', i: 'dash', d: 'One long step forward, and a cut through everyone in it' }, { n: 'Oni masks', s: 'Masks', k: 'dread', t: 9, i: 'mask', d: 'Enemies close by reel back and lose heart' }] }];
const RANKS = ['Captain', 'Champion', 'Warlord'], rankOf = tm => (tm.ren || 0) >= NEED[1] ? 2 : (tm.ren || 0) >= NEED[0] ? 1 : 0;
const kitOf = tm => FEATS[tm.emp] || null, fx = (tm, k) => (tm.fx?.[k] || 0) > 0;
/* What the skills change in a fight */
const ward = (tm, shot) => (fx(tm, 'ward') ? shot ? .2 : .68 : 1) * (fx(tm, 'stand') ? .4 : 1), might = tm => (fx(tm, 'fury') ? 1.4 : 1) * (fx(tm, 'haste') ? 1.15 : 1) * (fx(tm, 'feast') ? 1.08 : 1) * (tm.fear > 0 ? .8 : 1), hurry = tm => (fx(tm, 'haste') ? 1.28 : 1) * (fx(tm, 'stand') ? .55 : 1);
function renown(S, t, n) { const tm = S.teams[t]; if (!tm || tm.wild) return; const was = rankOf(tm); tm.ren = (tm.ren || 0) + n; for (let r = was; r < rankOf(tm); r++) S.ev.push({ e: 'skill', t, i: r }); }
const close = (S, t, me, r) => S.units.filter(u => foe(S, u.t, t) && u.hp > 0 && !u.sea && Math.hypot(u.x - me.x, u.y - me.y) < r);
/* The thickest group of enemies in front of the leader */
function crowd(S, t, me, r = 26) {
  const l = close(S, t, me, r); let b = null, bs = -1; for (const e of l) { const d = Math.hypot(e.x - me.x, e.y - me.y) || 1, f = (Math.cos(me.a) * (e.x - me.x) + Math.sin(me.a) * (e.y - me.y)) / d; if (f < -.2 && d > 5) continue; const s = l.reduce((a, o) => a + (Math.hypot(o.x - e.x, o.y - e.y) < 3 ? 1 : 0), 0) + f * 1.5 - (d < 4 ? 3 : 0) - (e.k === 3 ? .5 : 0); if (s > bs) { bs = s; b = e; } } return b;
}
/* Fear: those close by stagger, their side fights worse for a while */
function scare(S, t, me, r, secs) { const hit = new Set(); for (const e of close(S, t, me, r)) { if (e.k === 3 || e.k === 4) continue; const d = Math.hypot(e.x - me.x, e.y - me.y) || 1; e.cd = Math.max(e.cd, .9); e.ch = 0; e.kx += (e.x - me.x) / d * 4.5; e.ky += (e.y - me.y) / d * 4.5; hit.add(e.t); } for (const o of hit) { const q = S.teams[o]; q.fear = Math.max(q.fear || 0, secs); cheer(q, -10); } return hit.size; }
function feat(S, t, i) {
  const tm = S.teams[t], me = capOf(S, t), K = kitOf(tm)?.l[i]; if (!K) return 'No such skill'; if (!me) return 'Captain is down'; if (me.sea) return 'Not from a ship'; if (S.duel && (S.duel.a === t || S.duel.b === t)) return 'Not in a duel'; if (!tm.all && (tm.ren || 0) < NEED[i]) return `Opens at ${NEED[i]} renown`; const cd = tm.fc?.[i] || 0; if (cd > 0) return `${K.n} is ready in ${Math.ceil(cd)}s`;
  let x = me.x, y = me.y; if (K.n2) { const e = crowd(S, t, me); if (!e) return 'No enemies close enough'; x = e.x; y = e.y; (S.rain ||= []).push({ t, k: { bolts: 2, rain: 2, fire: 6, stone: 4 }[K.k], q: K.k, x, y, n: K.n2, c: .15, id: e.id, bx: me.x + Math.cos(me.a) * .5, by: me.y + Math.sin(me.a) * .5 }); }
  if (K.t) (tm.fx ||= {})[K.k] = K.t; if (K.k === 'dread') scare(S, t, me, 11, 9); if (K.k === 'haste' || K.k === 'fury') cheer(tm, 15);
  if (K.k === 'mend') for (const u of S.units) if (!foe(S, u.t, t) && Math.hypot(u.x - me.x, u.y - me.y) < NEAR) u.hp = Math.min(u.mx, u.hp + u.mx * (u.k === 3 ? .2 : .34));
  if (K.k === 'quake' || K.k === 'dash') (S.lanes ||= []).push({ t, q: K.k, x: me.x, y: me.y, a: me.a, d: .6, end: K.k === 'dash' ? 6.5 : 15, hit: [] });
  (tm.fc ||= [0, 0])[i] = WAIT[i] * (tm.human ? 1 : 1.7); S.ev.push({ e: 'feat', t, i, k: K.k, x: me.x, y: me.y, gx: x, gy: y, a: me.a }); return '';
}
/* Once a step: clocks, shots on their way, trampled lanes, and rest at a camp */
function feats(S) {
  for (const tm of S.teams) { if (tm.wild) continue; if (tm.fc) for (let i = 0; i < 2; i++) tm.fc[i] = Math.max(0, tm.fc[i] - DT); if (tm.fx) for (const k in tm.fx) if ((tm.fx[k] -= DT) <= 0) delete tm.fx[k]; if (tm.fear > 0) tm.fear -= DT; if (tm.fed > 0) tm.fed -= DT; }
  if (S.rain?.length) { for (const r of S.rain) if ((r.c -= DT) <= 0) {
    r.c = { rain: .07, bolts: .12, fire: .22, stone: .4 }[r.q]; r.n--; let e = S.units.find(u => u.id === r.id && u.hp > 0); if (!e) { const near = S.units.filter(u => foe(S, u.t, r.t) && u.hp > 0 && !u.sea && Math.hypot(u.x - r.x, u.y - r.y) < 9); e = near[rng(S) * near.length | 0]; if (e) r.id = e.id; } if (e) { const fly = (Math.hypot(e.x - r.bx, e.y - r.by) / { rain: 19, bolts: 26, fire: 14, stone: 15 }[r.q] + .3) / DT, g = going(e); r.x = e.x + g[0] * fly; r.y = e.y + g[1] * fly; } const a = rng(S) * 6.28, q = Math.sqrt(rng(S)) * { rain: 2.6, bolts: 1.5, fire: 2, stone: 2.4 }[r.q], x = r.x + Math.cos(a) * q, y = r.y + Math.sin(a) * q, s = (rng(S) < .5 ? -1 : 1) * (1.6 + rng(S) * 2.6), d = Math.atan2(y - r.by, x - r.bx), bx = r.bx - Math.sin(d) * s, by = r.by + Math.cos(d) * s;
    S.shots.push({ h: 0, gh: e?.h || 0, x: bx, y: by, gx: x, gy: y, p: 0, life: Math.hypot(x - bx, y - by) / { rain: 19, bolts: 26, fire: 14, stone: 15 }[r.q] + .3, t: r.t, k: r.k, dmg: { rain: 18, bolts: 31, fire: KIND[6].dmg * .85, stone: KIND[4].dmg * .8 }[r.q] }); if (r.n % 3 === 0) S.ev.push({ e: r.k === 4 ? 'fling' : r.k === 6 ? 'cast' : 'shot', x: bx, y: by, t: r.t }); } S.rain = S.rain.filter(r => r.n > 0); }
  if (S.lanes?.length) { for (const l of S.lanes) { const me = capOf(S, l.t), v = l.q === 'dash' ? 24 : 15; l.d += v * DT; const x = l.x + Math.cos(l.a) * l.d, y = l.y + Math.sin(l.a) * l.d; if (x < 1 || y < 1 || x > W - 1 || y > W - 1 || solid(S.map[tileOf(x, y)])) { l.end = 0; continue; } if (l.q === 'dash' && me && !me.sea) { me.x = x; me.y = y; me.sw = 1; } S.ev.push({ e: 'lane', x, y, q: l.q, a: l.a, t: l.t });
      for (const u of S.units) if (foe(S, u.t, l.t) && u.hp > 0 && !l.hit.includes(u.id) && Math.hypot(u.x - x, u.y - y) < (l.q === 'dash' ? 1.8 : 2.1) && Math.abs((u.h || 0) - (me?.h || 0)) < 1.6) { l.hit.push(u.id); const s = Math.sin(l.a) * (u.x - x) - Math.cos(l.a) * (u.y - y) > 0 ? 1 : -1; hurt(S, u, l.q === 'dash' ? 36 : 26, l.t, l.x, l.y); if (u.k !== 4 && u.k !== 5) { u.kx += Math.cos(l.a) * 6 + Math.sin(l.a) * s * 5; u.ky += Math.sin(l.a) * 6 - Math.cos(l.a) * s * 5; } } } S.lanes = S.lanes.filter(l => l.d < l.end); }
}
/* Resting: at your own camp or village, while nobody hostile is about. Time runs faster, wounds close. */
const havenOf = (S, t, me) => [...S.camps, ...S.vil].find(v => v.o === t && Math.hypot(v.x - me.x, v.y - me.y) < (v.camp ? 6 : (v.fe || 5) + 2)), alarm = (S, t, me) => S.units.some(u => foe(S, u.t, t) && !u.sea && Math.hypot(u.x - me.x, u.y - me.y) < 17), rested = (S, t, me) => me.hp >= me.mx - .5 && !S.units.some(u => u.t === t && u.g < 0 && !u.sea && u.hp < u.mx - .5);
function rest(S, t) { const tm = S.teams[t], me = capOf(S, t); if (!me) return 'Captain is down'; if (tm.doze) { tm.doze = 0; S.ev.push({ e: 'rest', t, on: 0 }); return ''; } if (me.sea || S.battle || S.duel || alarm(S, t, me)) return 'Not while enemies are close'; if (!havenOf(S, t, me)) return 'Set up a camp first'; if (rested(S, t, me)) return 'Everyone is fit and rested'; tm.doze = 1; if (t === 0) S.march = null; S.ev.push({ e: 'rest', t, on: 1 }); return ''; }
function feast(S, t) { const tm = S.teams[t], me = capOf(S, t); if (!me) return 'Captain is down'; if (S.battle || S.duel || alarm(S, t, me)) return 'Not while enemies are close'; if (!havenOf(S, t, me)) return 'Set up a camp first'; if (tm.fed > 0) return `They have just eaten. Again in ${Math.ceil(tm.fed)}s`; if (tm.gold < 25) return 'A feast costs 25 coins'; tm.gold -= 25; tm.fed = 150; (tm.fx ||= {}).feast = 90; cheer(tm, 30); S.ev.push({ e: 'feast', t, x: me.x, y: me.y }); return ''; }
function slumber(S, t, me, I) { const tm = S.teams[t]; if (!tm.doze) return; const stop = I.x || I.y || I.hit || S.battle || S.duel || me.hurt < 1 || alarm(S, t, me) || !havenOf(S, t, me), done = rested(S, t, me); if (stop || done) { tm.doze = 0; if (done) cheer(tm, 12); S.ev.push({ e: 'rest', t, on: 0, done: done ? 1 : 0 }); return; } for (const u of S.units) if (u.t === t && (u === me || u.g < 0) && Math.hypot(u.x - me.x, u.y - me.y) < 16) u.hp = Math.min(u.mx, u.hp + u.mx * .05 * DT); }
export { FEATS, NEED, WAIT, RANKS, rankOf, kitOf, ward, might, hurry, renown, crowd, scare, feat, feats, rest, feast, slumber, havenOf };
