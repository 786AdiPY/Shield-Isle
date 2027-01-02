/* Sword Isles. Game State Manager: one plain JSON state. Ownership, economy, troops, outcomes, one step at a time. */
import { uphill, torNow, climb, onRoad, sizeOf, SEA, SAND, use, coast, coastOf, island, hasSea, seaMap, berth, beach, hillsAt, T, W, DT, WOOD, LINE, SHIELD, CHARGE, REACH, KIND, NAMES, CLIFF, HILL, HILLS, hills, height, RIVER, BRIDGE, rivers, bridges, rng, spots, land, tileOf, steer, N, SQUAD, PEACE, BOT, TYPES, GRASS, ROCK, HOUSE, huts, plan, solid, trail } from './world.js';
import { works, gates, fort, forts, zone, built, perched, tierOf, TIERS, SHAPE, OUTPOST, placed, postAt, yardAt, gateAt, fortOut, fortIn, way, head, sight, inside, collide, tough, PLANS, FORTRESS, CITADEL, topAt } from './fort.js';
import { Story } from './story.js';
import { sky, WEATHER, CLIMATE } from './sky.js';
import { FEATS, NEED, WAIT, RANKS, rankOf, kitOf, hurry, renown, feats, slumber, havenOf } from './feats.js';
import { duel, mind, dare, RING, MOVE, PARRY } from './duel.js';
import { TECH, knows, unlocks } from './research.js';
import { EMPIRES, COMMANDERS, WILD, perk } from './empires.js';
import { cheer, layout, strike, enter, turn, stance, hurt, aim, move, fight, jostle, FIELD, resolve } from './battle.js';
import { think } from './ai.js';
import { MARINES, SHIP, FLEET, afloat, fleet, cargo, load, space, shipOf, dockOf, port, ports, docked, launchShip, shipPrice, building, navy, helm, wound } from './navy.js';
import { rivalNear, order, FORMS, STAKE, nearest, regroup, marching, known, defenders, revive, revived } from './army.js';

/* A place grows as one thing: village, outpost, fortress, citadel. TOP is the highest rank that can be built today; the two above it wait for their designs. Each level brings more guards, thicker walls, more coins and room.
   LIMIT: how many of each rank one kingdom may build. Captured ones stay what they are. ROLE: what the rank is for. */
const TOP = 3, LEVELS = ['Village', 'Outpost', 'Fortress', 'Citadel', 'Royal Bastion', 'Imperial Stronghold'], LIMIT = [Infinity, Infinity, 6, 3, 2, 1], ROLE = ['Open settlement', 'Frontier settlement', 'Regional defence', 'Major military centre', 'Strategic stronghold', 'Imperial capital'], ranked = (S, t, l) => S.vil.filter(v => v.o === t && v.l === l).length, rankFull = (S, t, l) => ranked(S, t, l) >= LIMIT[l] ? `${LIMIT[l] === 1 ? 'Only one' : LIMIT[l]} ${LEVELS[l]}${LIMIT[l] === 1 ? '' : l === 2 ? 'es' : 's'} per kingdom` : '', aRank = l => `${l === 1 ? 'an' : 'a'} ${LEVELS[l].toLowerCase()}`, GUARD = [[0, 1, 0], [0, 1, 0, 2], [0, 1, 2, 0, 1], [0, 1, 2, 0, 1, 2, 0, 2], [0, 1, 2, 0, 1, 2, 0, 2, 1, 4, 2], [0, 1, 2, 0, 1, 2, 0, 2, 1, 4, 2, 6, 4, 5]];
/* Features: built once in a castle, seen on the ground, and they stay when it changes hands */
const FEAT = {
  tower: { n: 'Towers and walls', cost: 70, lv: 2, d: 'Two watchtowers with three more archers on guard. Defenders take 8% less damage.' },
  market: { n: 'Market', cost: 60, lv: 1, d: 'Traders set up stalls. This place earns 0.6 more coins a second.' },
  farm: { n: 'Farm', cost: 35, lv: 0, d: 'Wheat fields outside the gate. This place earns 0.35 more coins a second.' },
  yard: { n: 'Training yard', cost: 45, lv: 1, d: 'Targets and dummies to practise on. Troops train 40% faster here.' },
  port: { n: 'Port', cost: 55, lv: 0, sea: 1, d: 'Piers and a shipyard. Builds and repairs ships, earns 0.5 more coins a second from trade, and shoots at enemy ships.' },
  healer: { n: 'Healer', cost: 40, lv: 1, d: 'A healer keeps house here. You and your troops heal twice as fast.' } };
const has = (v, k) => !!v.ft?.[k], guardList = v => has(v, 'tower') ? [...GUARD[v.l], 2, 2, 2] : GUARD[v.l];
const topOf = v => v.hill === 2 ? 2 : TOP; // a hill top carries a Fortress at most
function setLv(v, l) { v.l = Math.max(0, Math.min(topOf(v), l)); v.f = v.b = v.w = Math.max(0, v.l - 1); return v; }
const guards = (S, v) => S.units.filter(u => u.gd && u.g === v.i && u.t === v.o);
function guard(S, v, full) { // the next missing guard, or all of them
  const have = guards(S, v).map(u => u.k); for (const k of guardList(v)) { const i = have.indexOf(k); if (i >= 0) { have.splice(i, 1); continue; } const a = rng(S) * 6.28, u = spawn(S, v.o, k, v.x + Math.cos(a) * 2.6, v.y + Math.sin(a) * 2.6); u.g = v.i; u.gd = 1; if (!full) return u; }
}
/* A ruler who falls loses everything to whoever brought him down: villages, troops, coins. If it was the locals, his villages go free. */
function conquer(S, t, by) {
  const tm = S.teams[t], win = S.teams[by], wild = win.wild, vs = owns(S, t), coins = Math.floor(tm.gold); let n = 0; tm.out = 1; tm.join = null; for (const v of vs) { v.o = v.c = by; v.p = 1; v.q = []; v.pr = 0; } const home = owns(S, by);
  S.units = S.units.filter(u => { if (u.t !== t) return true; if (u.k === 3 || wild && !u.gd) return false; u.t = by; n++; if (!u.gd && (u.g < 0 || u.g >= 100)) { u.g = -1; if (crewed(S, by).length > lead(S, by) && home.length) u.g = home.reduce((a, v) => Math.hypot(v.x - u.x, v.y - u.y) < Math.hypot(a.x - u.x, a.y - u.y) ? v : a).i; } return true; });
  for (const s of S.ships || []) if (s.t === t) { if (wild) s.gone = 1; else { s.t = by; s.fl = 0; s.anch = 0; s.task = { k: 'home' }; } } if (S.ships) S.ships = S.ships.filter(s => !s.gone); for (const u of S.units) if (u.sea && !S.ships.some(s => s.id === u.sea)) u.sea = 0;
  S.camps = S.camps.filter(c => c.o !== t); if (!wild) win.gold += coins; tm.gold = 0; if (S.duel && (S.duel.a === t || S.duel.b === t)) S.duel = null; S.ev.push({ e: 'conquest', t, by, villages: vs.length, men: n, coins });
}

/* Start: every captain gets the same village, coins and troops */
function create({ ally = false, emp = 0, cmd = emp * 2, heirs = false, tough = 0, type = 'dry', rivals = 3, diff = 1, demo = false, seed = 1 + Math.random() * 99999 | 0 } = {}) {
  use({ type, seed }); const HILLS = hillsAt(type), S = { gen: 4, ships: [], vol: [], v: 2, type, rivals, diff, demo, seed, r: seed * 31 + 7, time: 0, seen: {}, scouts: [], camps: [], march: null, goal: -1, battle: null, id: 1, winner: -1, lost: 0, map: land(type, seed), units: [], shots: [], ev: [], revives: 0 }, nt = Math.min(4, rivals + 1 + (ally ? 1 : 0)), wild = nt;
  let nm = 0; S.vil = spots().map(([x, y], i) => ({ i, x: (x + .5) * T, y: (y + .5) * T, home: i < nt ? i : -1, big: i < 5 ? 1 : 0, hill: HILLS[i] ? 2 : 0, o: i < nt ? i : wild, c: i < nt ? i : wild, p: 1, ft: i >= nt ? { [['farm', 'market', 'healer', 'yard'][(i + seed) % 4]]: 1 } : {}, q: [], pr: 0, alarm: 0, n: i < nt ? '' : NAMES[i === 4 ? 0 : ++nm] }));
  S.vil.forEach((v, i) => setLv(v, i < nt ? 0 : HILLS[i] ? 2 : (i === 4 ? 3 : i < 9 ? 2 : i % 2 ? 1 : 0) + tough));
  works(S);
  const twin = (a, b) => EMPIRES[a].like === b || EMPIRES[b].like === a, rest = EMPIRES.map((_, e) => e).filter(e => demo || e !== emp && !twin(e, emp)); for (let i = rest.length - 1; i > 0; i--) { const j = rng(S) * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; } for (let i = rest.length - 1; i > 0; i--) if (rest.slice(0, i).some(e => twin(e, rest[i]))) rest.splice(i, 1); const picks = demo ? rest : [emp, ...rest];
  S.teams = []; for (let t = 0; t <= nt; t++) {
    const human = !demo && t === 0; S.teams.push({ emp: t === wild ? WILD : picks[t], cmd: t === wild ? -1 : human ? cmd : picks[t] * 2 + (rng(S) < .5 || !heirs ? 0 : 1), side: t === wild ? 99 : ally && t === 2 ? 0 : t, join: null, tech: {}, lab: null, rally: 0, call: 0, gold: 70, stance: LINE, wind: 0, rest: 0, dead: 0, out: 0, atk: 0, arm: 0, kills: 0, lostN: 0, taken: 0, human, wild: t === wild ? 1 : 0, af: 0, ax: 0, ay: 0, form: human ? 'free' : 'line', back: 0, focus: null, cap: 0, lock: 0, income: human ? 1 : [.72, 1, 1.3][diff], react: [1.8, 1, .55][diff], ai: { think: rng(S), buy: rng(S) * 2, aim: -1, up: 20 } });
    if (t < nt) { const v = S.vil[t]; v.n = EMPIRES[picks[t]].city; captain(S, t, v); for (let i = 0; i < 8; i++) { const u = spawn(S, t, i % 4 === 3 ? 1 : 0, v.x + Math.cos(i) * 2.6, v.y + Math.sin(i) * 2.6); u.g = i < 5 ? -1 : v.i; } }
  }
  for (const v of S.vil) guard(S, v, 1);
  return S;
}
function spawn(S, t, k, x, y) { const hp = KIND[k].hp * (k === 5 ? perk(S.teams[t], 'giant') : 1), a = Math.atan2(W / 2 - y, W / 2 - x), u = { id: S.id++, t, k, g: -1, h: 0, x, y, px: x, py: y, pa: a, a, hp, mx: hp, cd: rng(S), kx: 0, ky: 0, sw: 0, hurt: 9, ch: 0, am: 6, v: 0 }; S.units.push(u); return u; }
function captain(S, t, v) { const tm = S.teams[t], s = v.y < W / 2 ? 1 : -1, u = spawn(S, t, 3, v.x + 2.4 * (v.x < W / 2 ? 1 : -1), v.y + 2.4 * s); tm.cap = u.id; tm.af = u.a; tm.stance = LINE; tm.dead = 0; return u; }
const capOf = (S, t) => (S.all || S.units).find(u => u.id === S.teams[t].cap), men = (S, t) => S.units.filter(u => u.t === t && u.k !== 3 && !u.gd), at = (S, t, v) => S.units.filter(u => u.t === t && u.g === v && u.k !== 3 && !u.gd), squad = (S, t) => at(S, t, -1), crewed = (S, t) => squad(S, t).filter(u => !u.mar), owns = (S, t) => S.vil.filter(v => v.o === t);
// Where a stationed soldier belongs: a village (0 to 99) or a field camp (100 and up)
const post = (S, g) => g >= 100 ? S.camps.find(c => c.i === g) : S.vil[g];
const heavy = (S, t, k) => S.units.filter(u => u.t === t && u.k === k && !u.gd).length + S.vil.reduce((a, v) => a + (v.o === t ? v.q.filter(q => q === k).length : 0), 0);
// Allies share a side. Nobody on the same side fights each other.
const foe = (S, a, b) => S.teams[a].side !== S.teams[b].side;
/* Wider lands mean longer walks home, so rivals hold back longer there too */
const slow = new WeakMap(), bot = S => { const b = S.bot || BOT[S.diff]; if (!S.map || S.map.length < 4000 || S.type === 'isles' || S.type === 'lake') return b; let w = slow.get(b); if (!w) slow.set(b, w = { ...b, first: b.first * 1.3, peace: b.peace * 1.35, home: b.home * 1.4 }); return w; };
const lead = (S, t) => Math.round(SQUAD * perk(S.teams[t], 'lead')), price = (S, t, k) => k === 9 ? 60 : Math.round(KIND[k].cost * perk(S.teams[t], 'cost' + k));
/* Two separate limits: lead() is the army that marches with a leader, room() is what one garrison holds. Training only needs room in the garrison. MOST just keeps phones happy. */
/* How far each kind can throw at a mark the leader points at. Farther than that they pick their own targets. */
const reach = (S, t, k) => { const tm = S.teams[t]; return k === 4 ? 28 : k === 6 ? 20 : k === 2 ? sky(S).range * perk(tm, 'range') * 1.55 : k === 1 ? 15 : k === 3 ? 17 : 0; }, SEAREACH = { pots: 32, bolts: 1.6 };
const lv = v => v.l, room = v => v.camp ? 30 : v.l < 1 ? 8 : 10 + 6 * v.b, earn = v => [.3, .45, .75, 1.05][v.l] + (has(v, 'farm') ? .35 : 0) + (has(v, 'market') ? .6 : 0) + (has(v, 'port') ? .5 : 0), MOST = 150, total = (S, t) => S.teams[t].human ? MOST : Math.min(56, 18 + 7 * owns(S, t).length), queued = (S, t) => S.vil.reduce((a, v) => a + (v.o === t ? v.q.length : 0), 0);
const upCost = v => [40, 60, 110, 180, 270, 0][v.l], forge = l => 45 * (l + 1), rate = (S, t) => .8 + owns(S, t).reduce((a, v) => a + earn(v), 0);

const setAll = (S, l) => Object.defineProperty(S, 'all', { value: l, configurable: true, enumerable: false });
function step(S, intents) { use(S); works(S); turnOf(S, intents); if (S.all) setAll(S, null); }
const drift = new WeakMap(), going = u => drift.get(u) || [0, 0]; // how far someone really gets in a step, smoothed. Aimed shots lead with it.
/* The open road: with no enemy anywhere near, an army strides out. Lands are wide, walks should not be long. */
const road = (S, tm, me) => { const free = N > 56 && !S.battle && !S.duel && !me.foe && me.hurt > 4 && !tm.hold && tm.stance === LINE; return tm.pace = free ? Math.min(tm.human ? 1.12 : 1.4, (tm.pace || 1) + DT * .3) : Math.max(1, (tm.pace || 1) - DT * 1.2); };
function turnOf(S, intents) {
  if (S.winner >= 0 || S.lost) { S.ev = []; return; } S.time += DT; S.ev = S.raised || []; if (S.raised) S.raised = null; const { teams, map } = S, all = S.units, bt = S.battle; let away = []; if (!bt && all.some(u => u.sea)) { away = all.filter(u => u.sea); setAll(S, all); S.units = all.filter(u => !u.sea); }
  if (bt) { const out = u => { if (u.sea) return true; const d = Math.hypot(u.x - bt.x, u.y - bt.y); return d >= FIELD || u.g >= 0 && u.g < 100 && u.g !== bt.v && d > 10; }; away = all.filter(out); for (const u of away) { u.px = u.x; u.py = u.y; u.pa = u.a; } S.units = all.filter(u => !out(u)); setAll(S, all); } const units = S.units;
  for (const u of units) { const w = drift.get(u) || drift.set(u, [0, 0]).get(u); w[0] = w[0] * .75 + (u.x - u.px) * .25; w[1] = w[1] * .75 + (u.y - u.py) * .25; u.px = u.x; u.py = u.y; u.pa = u.a; }
  const caps = teams.map((tm, t) => (S.all || units).find(u => u.id === tm.cap && !(bt && !u.sea && !units.includes(u))));
  const hands = {}; if (S.dare && ((S.dare.t -= DT) <= 0 || S.duel || !capOf(S, S.dare.by))) S.dare = null;
  aim(S); if (!S.demo && !S.arena && !S.lan && !bt && !S.march && caps[0] && !intents[0]?.hold) enter(S, caps[0]);
  teams.forEach((tm, t) => {
    if (tm.wild || tm.out || bt && !tm.human && !caps[t]) return; let I = tm.human ? intents[t] || {} : think(S, t); const me = caps[t]; if (t === 0 && S.march && me) I = marching(S, me, I); if (S.lan && t === 0) S.lan.sent = I; for (const c of I.cmds || []) { const no = order(S, t, c); S.ev.push({ e: no ? 'no' : 'ok', t, c, no }); }
    tm.mark = tm.human && me && Array.isArray(I?.aim) ? I.aim : null; tm.manual = tm.human && I?.manual ? 1 : 0; /* manual: the player calls every shot, troops only shoot by themselves at whoever comes close */ tm.back = Math.max(0, (tm.back || 0) - DT); if (tm.focus && !(S.all || units).some(u => u.id === tm.focus && u.hp > 0) && !S.ships?.some(s => s.id === tm.focus && !(s.sink > 0))) tm.focus = null; tm.rest = Math.max(0, tm.rest - DT); tm.rally = Math.max(0, tm.rally - DT); tm.call = Math.max(0, tm.call - DT);
    if (!me) { if (!tm.human && !bt) (S.fallen ||= []).push([t, teams.length - 1]); return; }
    if (S.duel && (t === S.duel.a || t === S.duel.b)) { hands[t] = tm.human && I.duel ? I.duel : tm.human ? { light: I.hit } : mind(S, t); return; } slumber(S, t, me, I);
    if (I.stance != null && I.stance !== tm.stance && !(I.stance === CHARGE && tm.rest > 0)) { if (tm.stance === CHARGE) tm.rest = 7; tm.stance = I.stance; if (I.stance === CHARGE) { tm.wind = 7; if (!S.duel) tm.hold = null; } S.ev.push({ e: 'order', t, s: I.stance }); }
    if (tm.stance === CHARGE && (tm.wind -= DT) <= 0) { tm.stance = LINE; tm.rest = 7; S.ev.push({ e: 'order', t, s: LINE }); }
    if (me.sea) { tm.rein = Math.max(0, (tm.rein || 0) - DT); helm(S, t, me, I); return; } if (tm.boarding) I = { ...I, x: 0, y: 0, hit: 0 }; if (I.look != null) I = { ...I, x: (I.x || 0) * .6, y: (I.y || 0) * .6 };
    const l = Math.min(1, Math.hypot(I.x || 0, I.y || 0)), dir = Math.atan2(I.y || 0, I.x || 0), dash = tm.human && I.run && l > .5 && !tm.hold && tm.stance === LINE ? 1 : 0, sp0 = (dash ? 4.7 : tm.human ? S.march ? 3.6 : 2.15 : me.foe && me.fd < 16 ? 3.7 : 4.7) * [1, .55, 1.25, .75][tm.stance] * (tm.hold || tm.stance === SHIELD ? 1 : tm.form === 'circle' ? .7 : 1) * l * ({ [WOOD]: .78, [RIVER]: .6 }[map[tileOf(me.x, me.y)]] || 1) * (!tm.hold && units.some(u => u.t === t && u.k === 4 && u.g < 0) ? .76 : 1) * sky(S).walk * perk(tm, 'speed') * (tm.rally > 0 ? 1.15 : 1) * road(S, tm, me) * hurry(tm) * (l > .05 ? uphill(me.x, me.y, dir) : 1); // a catapult sets the pace
    // all that iron takes a moment to get going and a few steps to stop, longest out of a run. Told to go behind himself he turns first and gathers speed as he comes round
    const own9 = I.look == null && !(me.foe && me.fd < (tm.stance === LINE && l > .1 ? 4 : 13)), off9 = Math.abs(Math.atan2(Math.sin(dir - me.a), Math.cos(dir - me.a))), sp = sp0 * (own9 && l > .05 ? .22 + .78 * Math.max(0, Math.cos(Math.min(1.571, off9 * .72))) : 1);
    { const vx = Math.cos(dir) * sp - (me.gx || 0), vz = Math.sin(dir) * sp - (me.gz || 0), m = Math.hypot(vx, vz), slower = sp < me.v - .3, most = slower ? me.v > 3.2 ? 7 : 8.5 : dash ? 4.2 : tm.human ? 6 : 12, k = m > 1e-4 ? Math.min(m * (slower ? 9 : 7.5), most) * DT / m : 0; me.gx = (me.gx || 0) + vx * Math.min(1, k); me.gz = (me.gz || 0) + vz * Math.min(1, k); if (sp < .01 && Math.hypot(me.gx, me.gz) < .12) me.gx = me.gz = 0; }
    me.x += me.gx * DT; me.y += me.gz * DT; me.v = Math.hypot(me.gx, me.gz);
    const lim = tm.stance === LINE && l > .1 ? 4 : 13; let enemy = me.foe && me.fd < lim ? me.foe : null; if (enemy && tm.lock && enemy.id !== tm.lock) { const o = units.find(u => u.id === tm.lock); if (o && o.hp > 0 && Math.hypot(o.x - me.x, o.y - me.y) < me.fd + 1.6) enemy = o; } tm.lock = enemy ? enemy.id : 0;
    me.hk = Math.max(0, (me.hk || 0) - DT); me.st = Math.min(100, (me.st ?? 100) + 13 * DT); if (me.hurt > 4) cheer(tm, Math.sign(70 - (tm.mor ?? 70)) * Math.min(Math.abs(70 - (tm.mor ?? 70)), 1.5 * DT)); tm.rein = Math.max(0, (tm.rein || 0) - DT); if (me.tell > 0 && (me.tell -= DT) <= 0) strike(S, me); else if (I.hit && me.hk <= 0 && me.st >= 17 && !(me.tell > 0)) { me.st -= 17; if (tm.human) strike(S, me); else { me.tell = .5; me.hk = 1.1; S.ev.push({ e: 'tell', x: me.x, y: me.y }); } }
    if (me.hurt > 6 && me.hp < me.mx) me.hp = Math.min(me.mx, me.hp + 2.5 * DT);
    me.thr = Math.max(0, (me.thr || 0) - DT); const face = I.look != null ? I.look : enemy ? Math.atan2(enemy.y - me.y, enemy.x - me.x) : l > .1 ? dir : I.face ?? null; { const er = face == null ? 0 : Math.atan2(Math.sin(face - me.a), Math.cos(face - me.a)), top = me.v > 4 ? 3.6 : 6.2, to = Math.max(-top, Math.min(top, er * 7.5)), q = to - (me.av || 0), g = (Math.abs(to) < Math.abs(me.av || 0) ? 60 : 32) * DT; me.av = (me.av || 0) + Math.max(-g, Math.min(g, q)); me.a += me.av * DT; } /* the turn itself has weight: it builds up and eases out */ if (face !== null) { tm.af = turn(tm.af, face, (tm.stance === SHIELD ? 2.4 : 4) * DT); } tm.ax = me.x; tm.ay = me.y;
  });

  if (S.duel) duel(S, hands); feats(S); move(S); fight(S); jostle(S); gates(S, S.units); if (S.ships?.length || S.map.includes(SEA)) navy(S); const U = S.units;
  if (!bt) for (const s of S.scouts) { const v = S.vil[s.v]; let d = steer(map, s.x, s.y, v.x, v.y + 2.6); if (!d[0] && !d[1] || island(map, s.x, s.y) !== island(map, v.x, v.y + 2.6)) { const l = Math.hypot(v.x - s.x, v.y - s.y) || 1; d = [(v.x - s.x) / l, (v.y - s.y) / l]; } s.px = s.x; s.py = s.y; s.x += d[0] * 12 * DT; s.y += d[1] * 12 * DT; s.a = Math.atan2(d[1], d[0]); if (Math.hypot(v.x - s.x, v.y - s.y) < 9) { s.done = 1; S.seen[s.v] = S.time; S.ev.push({ e: 'scouted', t: 0, v: s.v }); } } S.scouts = S.scouts.filter(s => !s.done);
  if ((S.time * 30 | 0) % 15 === 0) for (const v of S.vil) if (v.o === 0 || U.some(u => u.t === 0 && Math.abs(u.x - v.x) < 14 && Math.abs(u.y - v.y) < 14)) S.seen[v.i] = S.time;
  // Villages: training, healing, changing hands
  for (const v of S.vil) {
    if (bt && v.i !== bt.v) continue; const n = teams.map(() => 0); for (const u of U) { const d = Math.abs(u.x - v.x) < 6 ? Math.hypot(u.x - v.x, u.y - v.y) : 9; if (d < REACH) n[u.t]++; if (d < 6 && v.o === u.t) { u.am = 6; if (u.hurt > 3) u.hp = Math.min(u.mx, u.hp + 5 * (has(v, 'healer') ? 2 : 1) * DT * perk(teams[u.t], 'heal')); } }
    const here = n.map((c, t) => c ? t : -1).filter(t => t >= 0); v.busy = 0; v.alarm = Math.max(0, v.alarm - DT);
    const hostile = here.filter(t => foe(S, t, v.o)); if (hostile.length) { if (v.alarm <= 0) S.ev.push({ e: 'alarm', t: v.o, v: v.i }); v.alarm = 6; }
    if (here.length && here.every(t => !foe(S, t, here[0]))) { const t = !hostile.length ? v.o : here.includes(v.c) && v.p < 1 && v.c !== v.o ? v.c : here.reduce((a, b) => n[b] > n[a] ? b : a), r = DT * (.13 + .012 * here.reduce((a, b) => a + n[b], 0)); if (v.c === t) { if (v.p < 1) { v.busy = 1; v.p = Math.min(1, v.p + r); if (v.p === 1 && v.o !== t) { const was = v.o; v.shut = 0; v.o = t; v.q = []; v.pr = 0; const old = v.l; setLv(v, v.l - 1); v.w = 0; v.hit = 0; for (const u of U) if (u.gd && u.g === v.i && u.t !== t) u.gone = 1; teams[t].taken++; renown(S, t, 8); cheer(teams[t], 18); cheer(teams[was], -12); S.ev.push({ e: 'taken', t, was, old, v: v.i, x: v.x, y: v.y }); for (const u of U) if (u.g === v.i && u.t === was && !u.gd) { const b = nearest(S, u.x, u.y, was); u.g = b ? b.i : -1; } } } } else { v.busy = 1; v.p -= r; if (v.p <= 0) { v.p = 0; v.c = t; } } }
    if (!bt && v.q.length && v.c === v.o) { v.pr += DT / KIND[v.q[0]].time * (1 + .3 * v.b) * (has(v, 'yard') ? 1.4 : 1) * perk(teams[v.o], 'train'); if (v.pr >= 1) { const a = rng(S) * 6.28, u = spawn(S, v.o, v.q.shift(), v.x + Math.cos(a) * 1.8, v.y + 1.9 + Math.sin(a) * .3); u.g = v.i; v.pr = 0; S.ev.push({ e: 'born', t: v.o, v: v.i, k: u.k }); } }
  }
  // Guards come back one by one and cracked walls are mended while nobody is attacking
  if (!bt) for (const v of S.vil) { if (v.alarm > 0) { v.gt = 9; continue; } if ((v.gt = (v.gt ?? 5) - DT) <= 0) { v.gt = v.fresh > 0 ? 1.2 : 9; if (guards(S, v).length < guardList(v).length) guard(S, v); else v.fresh = 0; } if (v.w < v.l - 1 && (v.fix = (v.fix || 0) + DT) > 20) { v.fix = 0; v.w++; S.ev.push({ e: 'mend', t: v.o, v: v.i }); } }
  // Camps: slow healing and fresh javelins, gone once everyone has left
  for (const c of S.camps) for (const u of U) if (u.t === c.o && Math.hypot(u.x - c.x, u.y - c.y) < 5) { u.am = 6; if (u.hurt > 6) u.hp = Math.min(u.mx, u.hp + 2 * DT * perk(teams[u.t], 'heal')); }
  S.units = S.units.filter(u => !u.gone).concat(away.filter(u => !u.gone)); if (S.fallen) { for (const [t, by] of S.fallen) { if (t === 0 && !S.demo && !S.arena && !S.lan) { S.lost = 1; S.victor = by; } else if (!teams[t].out && !S.arena) conquer(S, t, by); } S.fallen = null; } S.camps = S.camps.filter(c => S.units.some(u => u.g === c.i));
  if (bt && S.battle) { const me = capOf(S, 0); if (!foe(S, S.vil[bt.v].o, 0)) resolve(S, 'won'); else if (me && Math.hypot(me.x - bt.x, me.y - bt.y) > FIELD - 2) resolve(S, 'withdrew'); return; }
  teams.forEach((tm, t) => { if (tm.lab) { tm.tech[tm.lab.k] = 1; tm.lab = null; } }); // older saves could be halfway through a study
  teams.forEach((tm, t) => { if (!tm.wild && !tm.out) tm.gold += rate(S, t) * DT * (tm.human ? 1 : S.demo ? 1 : bot(S).income) * perk(tm, 'gold'); });
  if (S.arena) return;
  const alive = teams.map((tm, t) => tm.wild || tm.out ? -1 : t).filter(t => t >= 0); if (alive.every(t => !foe(S, t, alive[0]))) { S.winner = alive[0]; S.ev.push({ e: 'end', t: S.winner }); }
  // A rival with no village left gives up once his captain falls, or after a minute on the run
  teams.forEach((tm, t) => { if (tm.wild || tm.out || tm.human) return; tm.lone = S.vil.some(v => v.o === t) ? 0 : (tm.lone || 0) + DT; if (tm.lone > 60) { tm.out = 1; S.units = S.units.filter(u => u.t !== t); S.ev.push({ e: 'out', t });  } });
}
export { topOf, SEAREACH, going, FEAT, has, guardList, TOP, aRank, earn, LEVELS, LIMIT, ROLE, ranked, rankFull, GUARD, setLv, guards, guard, conquer, bot, foe, lead, price, post, heavy, create, spawn, captain, capOf, men, at, squad, crewed, reach, owns, lv, room, total, queued, upCost, forge, rate, step };

globalThis.War = { topOf, torNow, climb, onRoad, FEATS, NEED, WAIT, RANKS, rankOf, kitOf, renown, havenOf, RING, MOVE, PARRY, works, fort, forts, zone, built, perched, tierOf, TIERS, SHAPE, OUTPOST, placed, postAt, yardAt, gateAt, fortOut, fortIn, way, head, sight, inside, collide, tough, PLANS, FORTRESS, CITADEL, topAt, SEAREACH, sizeOf, MARINES, crewed, reach, SHIP, FLEET, SEA, SAND, use, coast, coastOf, island, afloat, fleet, cargo, load, space, shipOf, dockOf, port, ports, docked, launchShip, shipPrice, building, wound, beach, WILD, sky, WEATHER, CLIMATE, FEAT, has, guardList, layout, rivalNear, TOP, aRank, earn, LEVELS, LIMIT, ROLE, ranked, rankFull, GUARD, setLv, guards, guard, conquer, CLIFF, HILL, HILLS, hills, height, RIVER, BRIDGE, rivers, bridges, Story, FORMS, STAKE,  TECH, knows, unlocks, foe, EMPIRES, COMMANDERS, perk, lead, price, trail, post, heavy, get N() { return N; }, T, get W() { return W; }, DT, SQUAD, REACH, PEACE, BOT, spawn, captain, KIND, TYPES, GRASS, WOOD, ROCK, HOUSE, huts, land, create, step, order, capOf, squad, at, men, owns, room, total, queued, upCost, lv, plan, known, defenders, forge, rate, revive, revived, regroup, resolve, stance, solid, FIELD };
