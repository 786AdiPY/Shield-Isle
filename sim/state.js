/* Shield Isles. Game State Manager: one plain JSON state. Ownership, economy, troops, outcomes, one step at a time. */
import { T, W, DT, WOOD, LINE, SHIELD, CHARGE, REACH, KIND, NAMES, rng, spots, land, tileOf, steer, N, SQUAD, PEACE, TYPES, GRASS, ROCK, HOUSE, huts, plan, solid, trail } from './world.js';
import { turn, stance, hurt, aim, move, fight, jostle, FIELD, resolve } from './battle.js';
import { think } from './ai.js';
import { order, nearest, regroup, marching, known, defenders, revive, revived } from './army.js';

/* Start: every captain gets the same village, coins and troops */
function create({ type = 'dry', rivals = 3, diff = 1, demo = false, seed = 1 + Math.random() * 99999 | 0 } = {}) {
  const S = { v: 2, type, rivals, diff, demo, seed, r: seed * 31 + 7, time: 0, seen: {}, scouts: [], camps: [], march: null, goal: -1, battle: null, id: 1, winner: -1, lost: 0, map: land(type, seed), units: [], shots: [], ev: [], revives: 0 }, nt = rivals + 1, wild = nt;
  let nm = 0; S.vil = spots().map(([x, y], i) => ({ i, x: (x + .5) * T, y: (y + .5) * T, home: i < nt ? i : -1, big: i < 5 ? 1 : 0, o: i < nt ? i : wild, c: i < nt ? i : wild, p: 1, f: i < 5 ? 1 : 0, b: i < nt ? 1 : 0, w: i < 5 ? 1 : 0, q: [], pr: 0, alarm: 0, n: i < nt ? ['Your home', 'Boar Hold', 'Hornet Keep', 'Raven Spire'][i] : NAMES[i === 4 ? 0 : ++nm] }));
  S.teams = []; for (let t = 0; t <= nt; t++) {
    const human = !demo && t === 0; S.teams.push({ gold: 70, stance: LINE, wind: 0, rest: 0, dead: 0, out: 0, atk: 0, arm: 0, kills: 0, lostN: 0, taken: 0, human, wild: t === wild ? 1 : 0, af: 0, ax: 0, ay: 0, cap: 0, lock: 0, income: human ? 1 : [.72, 1, 1.3][diff], react: [1.8, 1, .55][diff], ai: { think: rng(S), buy: rng(S) * 2, aim: -1, up: 20 } });
    if (t < nt) { const v = S.vil[t]; captain(S, t, v); for (let i = 0; i < 8; i++) { const u = spawn(S, t, i % 4 === 3 ? 1 : 0, v.x + Math.cos(i) * 2.6, v.y + Math.sin(i) * 2.6); u.g = i < 5 ? -1 : v.i; } }
  }
  for (const v of S.vil) if (v.o === wild) for (let i = 0; i < (v.i === 4 ? 7 : v.big ? 5 : 3); i++) spawn(S, wild, [0, 1, 2][i % 3], v.x + Math.cos(i * 2) * 2.8, v.y + Math.sin(i * 2) * 2.8).g = v.i;
  return S;
}
function spawn(S, t, k, x, y) { const hp = KIND[k].hp, a = Math.atan2(W / 2 - y, W / 2 - x), u = { id: S.id++, t, k, g: -1, x, y, px: x, py: y, pa: a, a, hp, mx: hp, cd: rng(S), kx: 0, ky: 0, sw: 0, hurt: 9, ch: 0, am: 4, v: 0 }; S.units.push(u); return u; }
function captain(S, t, v) { const tm = S.teams[t], s = v.y < W / 2 ? 1 : -1, u = spawn(S, t, 3, v.x + 2.4 * (v.x < W / 2 ? 1 : -1), v.y + 2.4 * s); tm.cap = u.id; tm.af = u.a; tm.stance = LINE; tm.dead = 0; return u; }
const capOf = (S, t) => S.units.find(u => u.id === S.teams[t].cap), men = (S, t) => S.units.filter(u => u.t === t && u.k !== 3), at = (S, t, v) => S.units.filter(u => u.t === t && u.g === v && u.k !== 3), squad = (S, t) => at(S, t, -1), owns = (S, t) => S.vil.filter(v => v.o === t);
// Where a stationed soldier belongs: a village (0 to 99) or a field camp (100 and up)
const post = (S, g) => g >= 100 ? S.camps.find(c => c.i === g) : S.vil[g];
const heavy = (S, t, k) => S.units.filter(u => u.t === t && u.k === k).length + S.vil.reduce((a, v) => a + (v.o === t ? v.q.filter(q => q === k).length : 0), 0);
const lv = v => 1 + v.f + v.b + v.w, room = v => v.camp ? SQUAD : 8 + 5 * v.b, total = (S, t) => Math.min(56, 18 + 7 * owns(S, t).length), queued = (S, t) => S.vil.reduce((a, v) => a + (v.o === t ? v.q.length : 0), 0);
const upCost = (v, w) => 35 + 40 * v[w], forge = l => 45 * (l + 1), rate = (S, t) => .8 + owns(S, t).reduce((a, v) => a + .42 + .3 * v.f, 0);

function step(S, intents) {
  if (S.winner >= 0 || S.lost) return; S.time += DT; S.ev = []; const { teams, map } = S, all = S.units, bt = S.battle; let away = [];
  if (bt) { const out = u => { const d = Math.hypot(u.x - bt.x, u.y - bt.y); return d >= FIELD || u.g >= 0 && u.g < 100 && u.g !== bt.v && d > 10; }; away = all.filter(out); for (const u of away) { u.px = u.x; u.py = u.y; u.pa = u.a; } S.units = all.filter(u => !out(u)); } const units = S.units;
  for (const u of units) { u.px = u.x; u.py = u.y; u.pa = u.a; }
  const caps = teams.map((tm, t) => units.find(u => u.id === tm.cap));
  aim(S);
  teams.forEach((tm, t) => {
    if (tm.wild || tm.out || bt && !tm.human && !caps[t]) return; let I = tm.human ? intents[t] || {} : think(S, t); const me = caps[t]; if (t === 0 && S.march && me) I = marching(S, me, I); for (const c of I.cmds || []) { const no = order(S, t, c); S.ev.push({ e: no ? 'no' : 'ok', t, c, no }); }
    tm.rest = Math.max(0, tm.rest - DT);
    if (!me) { if (tm.human) return; if ((tm.dead -= DT) <= 0) { if (!regroup(S, t)) { tm.out = 1; for (const u of units) if (u.t === t) u.hp = 0; S.ev.push({ e: 'out', t }); } else S.ev.push({ e: 'back', t }); } return; }
    if (I.stance != null && I.stance !== tm.stance && !(I.stance === CHARGE && tm.rest > 0)) { if (tm.stance === CHARGE) tm.rest = 7; tm.stance = I.stance; if (I.stance === CHARGE) tm.wind = 7; S.ev.push({ e: 'order', t, s: I.stance }); }
    if (tm.stance === CHARGE && (tm.wind -= DT) <= 0) { tm.stance = LINE; tm.rest = 7; S.ev.push({ e: 'order', t, s: LINE }); }
    const l = Math.min(1, Math.hypot(I.x || 0, I.y || 0)), dir = Math.atan2(I.y || 0, I.x || 0), sp = 5 * [1, .55, 1.25, .75][tm.stance] * l * (map[tileOf(me.x, me.y)] === WOOD ? .78 : 1) * (units.some(u => u.t === t && u.k === 4 && u.g < 0) ? .76 : 1); // a catapult sets the pace
    me.x += Math.cos(dir) * sp * DT; me.y += Math.sin(dir) * sp * DT; me.v = sp;
    const lim = tm.stance === LINE && l > .1 ? 4 : 13; let foe = me.foe && me.fd < lim ? me.foe : null; if (foe && tm.lock && foe.id !== tm.lock) { const o = units.find(u => u.id === tm.lock); if (o && o.hp > 0 && Math.hypot(o.x - me.x, o.y - me.y) < me.fd + 1.6) foe = o; } tm.lock = foe ? foe.id : 0;
    const face = foe ? Math.atan2(foe.y - me.y, foe.x - me.x) : l > .1 ? dir : null; if (face !== null) { me.a = turn(me.a, face, 9 * DT); tm.af = turn(tm.af, face, (tm.stance === SHIELD ? 2.4 : 4) * DT); } tm.ax = me.x; tm.ay = me.y;
  });

  move(S); fight(S); jostle(S); const U = S.units;
  if (!bt) for (const s of S.scouts) { const v = S.vil[s.v], d = steer(map, s.x, s.y, v.x, v.y + 2.6); s.px = s.x; s.py = s.y; s.x += d[0] * 12 * DT; s.y += d[1] * 12 * DT; s.a = Math.atan2(d[1], d[0]); if (Math.hypot(v.x - s.x, v.y - s.y) < 9) { s.done = 1; S.seen[s.v] = S.time; S.ev.push({ e: 'scouted', t: 0, v: s.v }); } } S.scouts = S.scouts.filter(s => !s.done);
  if ((S.time * 30 | 0) % 15 === 0) for (const v of S.vil) if (v.o === 0 || U.some(u => u.t === 0 && Math.abs(u.x - v.x) < 14 && Math.abs(u.y - v.y) < 14)) S.seen[v.i] = S.time;
  // Villages: training, healing, changing hands
  for (const v of S.vil) {
    if (bt && v.i !== bt.v) continue; const n = teams.map(() => 0); for (const u of U) { const d = Math.abs(u.x - v.x) < 6 ? Math.hypot(u.x - v.x, u.y - v.y) : 9; if (d < REACH) n[u.t]++; if (d < 6 && v.o === u.t) { u.am = 4; if (u.hurt > 3) u.hp = Math.min(u.mx, u.hp + 5 * DT); } }
    const here = n.map((c, t) => c ? t : -1).filter(t => t >= 0); v.busy = 0; v.alarm = Math.max(0, v.alarm - DT);
    if (here.some(t => t !== v.o)) { if (v.alarm <= 0) S.ev.push({ e: 'alarm', t: v.o, v: v.i }); v.alarm = 6; }
    if (here.length === 1) { const t = here[0], r = DT * (.13 + .012 * n[t]); if (v.c === t) { if (v.p < 1) { v.busy = 1; v.p = Math.min(1, v.p + r); if (v.p === 1 && v.o !== t) { const was = v.o; v.o = t; v.q = []; v.pr = 0; v.w = Math.max(0, v.w - 1); teams[t].taken++; S.ev.push({ e: 'taken', t, was, v: v.i, x: v.x, y: v.y }); for (const u of U) if (u.g === v.i && u.t === was) { const b = nearest(S, u.x, u.y, was); u.g = b ? b.i : -1; } } } } else { v.busy = 1; v.p -= r; if (v.p <= 0) { v.p = 0; v.c = t; } } }
    if (!bt && v.q.length && v.c === v.o) { v.pr += DT / KIND[v.q[0]].time * (1 + .3 * v.b); if (v.pr >= 1) { const a = rng(S) * 6.28, u = spawn(S, v.o, v.q.shift(), v.x + Math.cos(a) * 1.8, v.y + 1.9 + Math.sin(a) * .3); u.g = v.i; v.pr = 0; S.ev.push({ e: 'born', t: v.o, v: v.i, k: u.k }); } }
  }
  // Camps: slow healing and fresh javelins, gone once everyone has left
  for (const c of S.camps) for (const u of U) if (u.t === c.o && Math.hypot(u.x - c.x, u.y - c.y) < 5) { u.am = 4; if (u.hurt > 6) u.hp = Math.min(u.mx, u.hp + 2 * DT); }
  S.units = S.units.concat(away); S.camps = S.camps.filter(c => S.units.some(u => u.g === c.i));
  if (bt && S.battle) { const me = capOf(S, 0); if (S.vil[bt.v].o === 0) resolve(S, 'won'); else if (me && Math.hypot(me.x - bt.x, me.y - bt.y) > FIELD - 2) resolve(S, 'withdrew'); return; }
  teams.forEach((tm, t) => { if (!tm.wild && !tm.out) tm.gold += rate(S, t) * DT * tm.income; });
  if (!S.demo && !S.vil.some(v => v.o === 0) && !capOf(S, 0)) S.lost = 1;
  const alive = teams.map((tm, t) => tm.wild || tm.out ? -1 : t).filter(t => t >= 0); if (alive.length === 1) { S.winner = alive[0]; S.ev.push({ e: 'end', t: S.winner }); }
  // A rival with no village left gives up once his captain falls, or after a minute on the run
  teams.forEach((tm, t) => { if (tm.wild || tm.out || tm.human) return; tm.lone = S.vil.some(v => v.o === t) ? 0 : (tm.lone || 0) + DT; if (tm.lone > 60) { tm.out = 1; S.units = S.units.filter(u => u.t !== t); S.ev.push({ e: 'out', t }); } });
}
export { post, heavy, create, spawn, captain, capOf, men, at, squad, owns, lv, room, total, queued, upCost, forge, rate, step };

globalThis.War = { trail, post, heavy, N, T, W, DT, SQUAD, REACH, PEACE, KIND, TYPES, GRASS, WOOD, ROCK, HOUSE, huts, land, create, step, order, capOf, squad, at, men, owns, room, total, queued, upCost, lv, plan, known, defenders, forge, rate, revive, revived, regroup, resolve, stance, solid, FIELD };
