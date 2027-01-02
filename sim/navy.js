/* Sword Isles. Navy: ports, ships, boarding, landings and fighting at sea. Ships are plain records in S.ships, soldiers aboard keep their place in S.units with sea set to the ship. */
import { T, W, DT, N, SEA, LINE, SHIELD, CHARGE, VOLLEY, rng, solid, tileOf, steer, seaMap, hasSea, berth, beach, island, coast, plan, field, trail } from './world.js';
import { perk } from './empires.js';
import { sky } from './sky.js';
import { hurt, turn, FIELD, cheer } from './battle.js';
import { pitch, onward } from './army.js';
import { head, footing } from './fort.js';
import { SEAREACH, going, spawn, foe, squad, at, room, capOf, lead, LEVELS, aRank, has, bot, owns } from './state.js';

/* ram: how hard the bow hits. bolts: arrows in a volley. pots: fire pots it can throw. need: village level for the port that builds it. */
const SHIP = [
  { id: 'transport', n: 'Transport', cost: 45, hp: 180, cap: 14, sp: 5.6, turn: 1.25, len: 2.7, wide: 1.05, crew: 10, ram: .5, bolts: 0, time: 7, need: 0, tech: 'ship', d: 'Room for 14 soldiers. Archers aboard shoot from the deck.' },
  { id: 'warship', n: 'Warship', cost: 80, hp: 280, cap: 4, sp: 7, turn: 1.55, len: 3, wide: .85, crew: 18, ram: 1.5, bolts: 6, time: 10, need: 1, tech: 'ship', d: 'Bronze ram and a deck full of archers. Hit them from the side.' },
  { id: 'bombard', n: 'Bombard ship', cost: 110, hp: 200, cap: 2, sp: 4.9, turn: 1, len: 2.9, wide: 1.05, crew: 12, ram: .4, bolts: 0, pots: 1, time: 13, need: 2, tech: 'pots', d: 'Throws burning pots at ships, ports and walls from far away.' },
  { id: 'flagship', n: 'Flagship', cost: 130, hp: 500, cap: 12, sp: 6.6, turn: 1.3, len: 3.7, wide: 1.1, crew: 26, ram: 1.9, bolts: 9, time: 14, need: 3, max: 1, tech: 'flag', d: 'The leader\'s own ship. Ships near it sail 10% faster and hit 15% harder.' }];
/* Fighting men each ship sends ashore with its leader. They come out of the crew and go back to it. */
const MARINES = [2, 6, 2, 8], ashoreOf = (S, s) => everyone(S).filter(u => u.mar === s.id && u.hp > 0).length;
const FLEET = 12, PORT = { hp: 1, range: 17 }, GOLD = 1.5;
const afloat = S => hasSea(S.map), alive = s => !(s.sink > 0), fleet = (S, t) => (S.ships || []).filter(s => s.t === t && alive(s)), everyone = S => S.all || S.units;
const cargo = (S, s) => everyone(S).filter(u => u.sea === s.id && u.k !== 3), HEFT = [1, 1, 1, 0, 3, 4, 1, 2], load = (S, s) => cargo(S, s).reduce((a, u) => a + HEFT[u.k], 0), space = (S, s) => SHIP[s.k].cap - load(S, s);
const shipOf = (S, t) => { const c = capOf(S, t); return c?.sea ? S.ships.find(s => s.id === c.sea) : null; }, warlike = s => s.k !== 0;
const docks = new WeakMap(); function dockOf(S, v) { let m = docks.get(S.map); if (!m) docks.set(S.map, m = {}); return v.i in m ? m[v.i] : m[v.i] = hasSea(S.map) ? berth(S.map, v.x, v.y) : null; }
const port = v => !!v.ft?.port, ports = (S, t) => S.vil.filter(v => v.o === t && port(v)), home = (S, s) => ports(S, s.t).map(v => [v, Math.hypot(dockOf(S, v).x - s.x, dockOf(S, v).y - s.y)]).sort((a, b) => a[1] - b[1])[0]?.[0];
const idle = s => alive(s) && !s.fl && !(s.task && s.task.k !== 'home'), docked = (S, v) => { const d = dockOf(S, v); return d ? S.ships.filter(s => s.t === v.o && idle(s) && Math.hypot(s.x - d.x, s.y - d.y) < 15) : []; };

function launchShip(S, t, k, x, y, a = 0) { const K = SHIP[k], s = { id: S.id++, t, k, x, y, px: x, py: y, a, pa: a, v: 0, hp: K.hp, mx: K.hp, crew: K.crew, cd: 1 + rng(S), rcd: 0, hurt: 9, burn: 0, sink: 0, fl: 0, task: null, wet: 0 }; S.ships.push(s); return s; }
const shipPrice = (S, t, k) => Math.round(SHIP[k].cost * perk(S.teams[t], 'ship')), building = (S, t) => S.vil.reduce((a, v) => a + (v.o === t ? v.sq?.length || 0 : 0), 0);

/* ---------- Orders ---------- */
function sea(S, t, c) { // returns '' or the reason it can't happen, like every other order
  const tm = S.teams[t], v = c.v == null ? null : S.vil[c.v], me = capOf(S, t);
  if (c.c === 'ship') {
    const K = SHIP[c.k]; if (!v || v.o !== t || !port(v)) return 'Build a port here first'; if (!tm.tech[K.tech] && !tm.all) return `Research ${K.tech === 'ship' ? 'Shipwrights' : K.tech === 'flag' ? 'Admiralty' : 'Fire pots'} first`; if (v.l < K.need && !tm.all) return `Needs ${aRank(K.need)} here`;
    if (v.alarm > 0) return 'Not while enemies are here'; if (K.max && fleet(S, t).filter(s => s.k === c.k).length + S.vil.filter(w => w.o === t && w.sq?.includes(c.k)).length >= K.max) return 'One flagship is all a leader can sail'; if (fleet(S, t).length + building(S, t) >= (tm.human ? FLEET : 7)) return `${FLEET} ships is the most you can keep`;
    const cost = shipPrice(S, t, c.k); if (!tm.all && tm.gold < cost) return 'Not enough coins'; if (!tm.all) tm.gold -= cost; (v.sq ||= []).push(c.k); v.sp ||= 0; return '';
  }
  if (c.c === 'board') { // the leader and his men step onto whatever lies at the shore
    if (!me) return 'Captain is down'; if (me.sea) return 'You are already aboard'; if (S.battle && t === 0) return 'Finish the battle first'; if (S.duel) return 'Finish the duel first'; if (tm.boarding) return 'They are boarding';
    const near = fleet(S, t).filter(s => (idle(s) || s.fl) && Math.hypot(s.x - me.x, s.y - me.y) < 17).sort((a, b) => (b.k === 3) - (a.k === 3) || SHIP[b.k].cap - SHIP[a.k].cap || a.id - b.id); if (!near.length) return 'No ships here. A port builds them.';
    tm.boarding = { cs: near[0].id, ids: near.map(s => s.id), t: 0 }; for (const s of near) { s.fl = 1; s.task = null; s.anch = 0; } tm.hold = tm.focus = null; tm.back = 0; tm.stance = LINE; if (t === 0 && !S.march?.free) S.march = null; S.ev.push({ e: 'boarding', t, n: near.length }); return '';
  }
  if (c.c === 'land') {
    const s = shipOf(S, t); if (!s) return 'You are on land already'; if (tm.landing) return 'They are landing'; const b = beach(S.map, s.x, s.y); if (!b) return 'Sail closer to a shore'; tm.landing = { t: 0, x: b[0], y: b[1] }; tm.hold = tm.focus = null; tm.back = 0; tm.stance = LINE; S.ev.push({ e: 'landing', t, x: b[0], y: b[1] }); return '';
  }
  if (c.c === 'sail') { // a fleet without the leader: from one port to a village, with troops if there is room
    if (!v || v.o !== t || !port(v)) return 'Ships leave from a port'; const l = docked(S, v), to = S.vil[c.to]; if (!l.length) return 'No ships at this port'; if (!to || to === v) return 'Pick another village'; const d = dockOf(S, to); if (!d) return 'No ship can reach that village'; if (foe(S, to.o, t) === false && to.o !== t) return 'That village belongs to your ally';
    const enemy = to.o !== t, men = at(S, t, v.i).filter(u => !u.sea); let n = 0, pool = men.slice(0, c.n ?? 99); for (const s of l) for (let i = 0; i < pool.length;) { if (space(S, s) >= HEFT[pool[i].k]) { const u = pool.splice(i, 1)[0]; u.sea = s.id; u.g = to.i; n++; } else i++; }
    const go = l.filter(s => cargo(S, s).length || enemy && warlike(s) && c.esc !== 0 || !enemy); if (!go.length) return enemy ? 'Nobody to send. Station troops here or build warships.' : 'Nobody to send'; for (const s of go) s.task = { k: cargo(S, s).length ? 'sail' : enemy ? 'raid' : 'sail', v: to.i, t: 0 }; S.ev.push({ e: 'sailed', t, v: v.i, to: to.i, n, ships: go.length }); return '';
  }
  if (c.c === 'recall') { let n = 0; for (const s of fleet(S, t)) if (!s.fl && s.task && s.task.k !== 'home' && !cargo(S, s).length || idle(s) && s.anch) { s.task = { k: 'home' }; s.anch = 0; n++; } return n ? '' : 'Every ship is home'; }
  return null;
}
/* Rally across water: ports on other islands load whoever waits there and sail to the leader */
function ferry(S, t, n) {
  const me = capOf(S, t); if (!me || me.sea || !afloat(S)) return 0; const L = island(S.map, me.x, me.y), b = beachNear(S, me.x, me.y); if (!b) return 0; let sent = 0;
  for (const v of ports(S, t)) { if (n < 1 || island(S.map, v.x, v.y + 2.6) === L) continue; const men = at(S, t, v.i).filter(u => !u.sea); for (const s of docked(S, v)) { let got = 0; while (men.length && n > 0 && space(S, s) >= HEFT[men[0].k]) { const u = men.shift(); u.sea = s.id; u.g = -1; n--; got++; } if (got) { sent += got; s.task = { k: 'sail', v: -1, x: b.x, y: b.y, t: 0 }; } } }
  return sent;
}
const beachNear = (S, x, y) => berth(S.map, x, y, 14);

/* ---------- Damage ---------- */
function wound(S, s, d, by, burn = 0) {
  if (!alive(s)) return; const tm = S.teams[s.t], cs = s.fl && shipOf(S, s.t); if (S.god && !s.t) d = 0; if (!s.t && by && !S.demo && !S.arena && !S.lan) d *= bot(S).soft; if (cs && tm.stance === SHIELD) d *= .5; d *= 1 - .08 * tm.arm; s.hp -= d; s.hurt = 0; s.crew = Math.max(0, s.crew - d / s.mx * SHIP[s.k].crew * .55); if (burn && !s.calm) { s.burn = Math.max(s.burn, burn); s.by = by; } if (s.hp <= 0) founder(S, s, by);
}
function founder(S, s, by) { // she goes down. Men near a shore may swim, the rest are lost.
  s.hp = 0; s.sink = 5.5; s.task = null; const me = capOf(S, s.t), tm = S.teams[s.t], b = beach(S.map, s.x, s.y, 7); let lost = 0; if (by != null && by !== s.t) { const o = S.teams[by]; o.gold += 20 + SHIP[s.k].cost * .2; o.sunk = (o.sunk || 0) + 1; cheer(o, 8); if (by === 0 && S.st) S.st.sunk = (S.st.sunk || 0) + 1; } cheer(tm, -10);
  for (const u of cargo(S, s)) { if (b && rng(S) < .55) { ashore(S, u, b); u.hp *= .5; u.hurt = 0; u.px = u.x; u.py = u.y; } else { u.gone = 1; lost++; tm.lostN++; if (by != null) S.teams[by].kills++; } } for (const u of everyone(S)) if (u.mar === s.id) u.mar = 0;
  if (me?.sea === s.id) { const next = fleet(S, s.t).filter(o => o !== s && Math.hypot(o.x - s.x, o.y - s.y) < 18).sort((a, b) => b.hp - a.hp)[0]; tm.boarding = tm.landing = null; if (next) { me.sea = next.id; next.fl = 1; next.task = null; me.hp *= .75; S.ev.push({ e: 'transfer', t: s.t, k: next.k }); } else if (b) { ashore(S, me, b); me.hp *= .5; me.hurt = 0; for (const o of fleet(S, s.t)) if (o.fl) o.fl = 0; S.ev.push({ e: 'swam', t: s.t }); } else { me.gone = 1; (S.fallen ||= []).push([s.t, by ?? S.teams.length - 1]); } }
  S.ev.push({ e: 'sink', t: s.t, by, k: s.k, x: s.x, y: s.y, lost });
}
function ashore(S, u, b) { u.sea = 0; for (let i = 0; i < 12; i++) { const a = rng(S) * 6.28, r = rng(S) * 2.4 + (i > 8 ? 0 : .3), x = b[0] + Math.cos(a) * r, y = b[1] + Math.sin(a) * r; if (x > 1 && y > 1 && x < W - 1 && y < W - 1 && !solid(S.map[tileOf(x, y)])) { u.x = u.px = x; u.y = u.py = y; return; } } u.x = u.px = b[0]; u.y = u.py = b[1]; }
/* Something flies: arrows (k 0), a burning pot (k 1), a bolt from a port (k 2). Whoever is where it lands is hit. */
function loose(S, x, y, gx, gy, t, k, dmg, n, sp) { const d = Math.hypot(gx - x, gy - y); S.vol.push({ x, y, gx, gy, t, k, dmg, n, p: 0, life: d / sp + .15 }); }
/* A ship with a rival right beside it: fire on it goes out, and nobody throws pots at it by himself */
const beside = (S, s) => S.ships.some(o => alive(o) && foe(S, o.t, s.t) && Math.hypot(o.x - s.x, o.y - s.y) < 14 && [-1, 0, 1].some(k => hullD(s, o.x + Math.cos(o.a) * SHIP[o.k].len * k, o.y + Math.sin(o.a) * SHIP[o.k].len * k) < 4.5));
const hullD = (s, x, y) => { const K = SHIP[s.k], dx = x - s.x, dy = y - s.y, l = Math.cos(s.a) * dx + Math.sin(s.a) * dy, w = Math.cos(s.a) * dy - Math.sin(s.a) * dx; return Math.hypot(Math.max(0, Math.abs(l) - K.len), Math.max(0, Math.abs(w) - K.wide)); };
function drop(S, o) {
  const hit = S.ships.find(s => alive(s) && foe(S, s.t, o.t) && hullD(s, o.gx, o.gy) < (o.k === 1 ? 1.5 : 1)); if (hit) { wound(S, hit, o.dmg, o.t, o.k === 1 ? 5 : 0); S.ev.push({ e: o.k === 1 ? 'potted' : 'hull', x: o.gx, y: o.gy, t: hit.t }); if (o.k === 1) for (const s of S.ships) if (s !== hit && alive(s) && foe(S, s.t, o.t) && hullD(s, o.gx, o.gy) < 2.6) wound(S, s, o.dmg * .4, o.t, 2); return; }
  if (S.map[tileOf(o.gx, o.gy)] === SEA && coast(o.gx, o.gy) < 0) { S.ev.push({ e: 'splash', x: o.gx, y: o.gy, big: o.k === 1 }); }
  else if (o.k === 1) { S.ev.push({ e: 'potted', x: o.gx, y: o.gy, t: o.t }); for (const u of S.units) if (foe(S, u.t, o.t) && u.hp > 0) { const d = Math.hypot(u.x - o.gx, u.y - o.gy); if (d < 2.4) { hurt(S, u, 24 * (1 - d / 5), o.t, o.x, o.y); u.burn = 2.5; u.by = o.t; } } for (const v of S.vil) if (foe(S, v.o, o.t) && v.w > 0 && Math.hypot(v.x - o.gx, v.y - o.gy) < 6 && (v.hit = (v.hit || 0) + 1) >= 4) { v.hit = 0; v.w--; S.ev.push({ e: 'breach', t: o.t, v: v.i, x: o.gx, y: o.gy }); } }
  else { let n = Math.ceil(o.n / 2); for (const u of S.units) { if (n < 1) break; if (foe(S, u.t, o.t) && u.hp > 0 && Math.hypot(u.x - o.gx, u.y - o.gy) < 2) { hurt(S, u, 9, o.t, o.x, o.y, true); n--; } } }
  for (const v of S.vil) if (port(v) && foe(S, v.o, o.t)) { const d = dockOf(S, v); if (Math.hypot(d.x - o.gx, d.y - o.gy) < 4.5) batter(S, v, o.k === 1 ? .1 : .012 * o.n, o.t); }
}
function batter(S, v, d, by) { v.ph = Math.max(0, (v.ph ?? 1) - d); v.pat = S.time; if (v.ph <= 0) { delete v.ft.port; v.sq = []; v.ph = 1; S.ev.push({ e: 'portgone', t: v.o, by, v: v.i }); } else if (S.time - (v.pwarn || -99) > 25) { v.pwarn = S.time; S.ev.push({ e: 'portraid', t: v.o, by, v: v.i }); } }

/* ---------- Sailing ---------- */
/* The way the fleet is laid out turns slowly with the flagship under way and not at all while she lies still, so ships need not sail round her when she turns on the spot */
function course(tm, cs) { if (tm.ca == null || tm.cs !== cs.id) { tm.ca = cs.a; tm.cs = cs.id; } else if (cs.v > .9) tm.ca = turn(tm.ca, cs.a, DT * Math.min(1.1, .25 + cs.v * .14)); return tm.ca; }
/* Closest points of two hulls, each a line from stern to bow */
const HULL = .85, ends = (x, y, a, k) => { const L = SHIP[k].len * HULL, c = Math.cos(a) * L, n = Math.sin(a) * L; return [x - c, y - n, x + c, y + n]; };
function near2(p, q) { let b = [1e9]; const on = (x, y, [a, c, d, e], flip) => { const ux = d - a, uy = e - c, t = Math.max(0, Math.min(1, ((x - a) * ux + (y - c) * uy) / (ux * ux + uy * uy))), X = a + ux * t, Y = c + uy * t, l = Math.hypot(X - x, Y - y); if (l < b[0]) b = flip ? [l, X, Y, x, y] : [l, x, y, X, Y]; }; on(p[0], p[1], q); on(p[2], p[3], q); on(q[0], q[1], p, 1); on(q[2], q[3], p, 1);
  const s = (a, c, d, e, x, y) => Math.sign((d - a) * (y - c) - (e - c) * (x - a)); if (s(...p, q[0], q[1]) !== s(...p, q[2], q[3]) && s(...q, p[0], p[1]) !== s(...q, p[2], p[3])) b[0] = 0; return b; }
const OARS = 1.5; // room for the oars between two friends
/* Places for the whole fleet at once: water under bow and stern, clear of the shore, never two ships on one spot. Where the formation does not fit, the next best place behind or beside the leader is taken. */
function berths(S, tm, cs, l, at, ba, form) {
  const c = Math.cos(ba), n = Math.sin(ba), used = [[ends(at.x, at.y, ba, cs.k), SHIP[cs.k].wide]], out = [], P = (ah, sd) => [at.x + c * ah - n * sd, at.y + n * ah + c * sd]; const ok = (x, y, k) => { const K = SHIP[k], e = ends(x, y, ba, k); if (x < 4 || y < 4 || x > W - 4 || y > W - 4 || coast(x, y) > -K.wide - 1.5 || coast(e[0], e[1]) > -K.wide - .8 || coast(e[2], e[3]) > -K.wide - .8 || coast((x + at.x) / 2, (y + at.y) / 2) > -.8) return false; return used.every(([q, w]) => near2(e, q)[0] >= K.wide + w + OARS + .5); };
  const take = (p, k) => { used.push([ends(p[0], p[1], ba, k), SHIP[k].wide]); out.push(p); };
  l.forEach((s, i) => { const [ah, sd] = slotOf(form, i, l.length), p = P(ah, sd); if (ok(...p, s.k)) return take(p, s.k); let b = null, bd = 1e9; for (let r = 0; r > -5; r--) for (const q of [0, 1, -1, 2, -2, 3, -3]) { const g = P(r * 4.2, q * 4.9), d = Math.hypot(r * 4.2 - ah, q * 4.9 - sd); if (d < bd && ok(...g, s.k)) { bd = d; b = g; } } take(b || P(-8 - i * 8, 0), s.k); });
  return out;
}
/* Who takes which place: the nearest pairs first, with a small bonus for keeping your own, so ships do not cross each other's way */
function deal(l, spots, old) { const pairs = []; l.forEach((s, i) => spots.forEach((p, j) => { pairs.push([Math.hypot(p[0] - s.x, p[1] - s.y) - (old?.[s.id] === j ? 3 : 0), i, j]); })); pairs.sort((a, b) => a[0] - b[0]); const got = {}, full = {}; for (const [, i, j] of pairs) if (got[l[i].id] == null && !full[j]) { got[l[i].id] = j; full[j] = 1; } return got; }
/* A steersman does not jerk the oar: the wanted course swings over instead of jumping */
function ease2(s, x, y, k) { const a = Math.atan2(y, x); s.da = s.da == null || Math.abs(Math.atan2(Math.sin(s.da - s.a), Math.cos(s.da - s.a))) > 2.6 ? a : turn(s.da, a, 2.4 * DT); return [Math.cos(s.da), Math.sin(s.da), k]; }
const lay = new WeakMap(); // the plan of each fleet. Worked out once a step, and kept as it is while the leader lies still.
function placeOf(S, tm, cs, l, s, H, form) {
  let L = lay.get(tm); const go = H ? 0 : cs.v, key = form + l.map(o => o.id).join() + (H ? 'h' : ''), at = H || cs, ba = H ? H.a : tm.ca ?? cs.a; if (!L || L.S !== S || L.cs !== cs.id) lay.set(tm, L = { S, cs: cs.id, key: '', t: -1, wake: [], off: {}, mode: '' }); if (L.t === S.time) return [L.p[L.who[s.id]], L]; L.t = S.time;
  const w = L.wake; if (!w.length || Math.hypot(w[0][0] - cs.x, w[0][1] - cs.y) > 1) { w.unshift([cs.x, cs.y]); if (w.length > 70) w.pop(); } // where she has sailed: always deep water, always a smooth line
  const mode = go < .6 ? 'lie' : 'go', again = L.key !== key || L.mode !== mode || mode === 'lie' && Math.hypot(at.x - L.x, at.y - L.y) > 3; L.idle = mode === 'lie' ? (L.idle || 0) + DT : 0;
  if (mode === 'lie') { if (again || L.idle > .9 && !L.set) { L.p = berths(S, tm, cs, l, at, ba, form); L.x = at.x; L.y = at.y; L.ba = ba; L.who = deal(l, L.p, L.who); L.set = L.idle > .9; } }
  else { L.set = false; L.ba = ba; const c = Math.cos(ba), n = Math.sin(ba), free = l.map((o, i) => { const [ah, sd] = slotOf(form, i, l.length), x = cs.x + c * ah - n * sd, y = cs.y + n * ah + c * sd, room = Math.max(coast(x, y), coast(x + c * 6, y + n * 6), coast((x + cs.x) / 2, (y + cs.y) / 2)) < (L.off[i] ? -5 : -3); L.off[i] = !room; return room ? [x, y] : null; });
    let k = 0; L.p = free.map((p, i) => { if (p) return p; const far = 8 + k++ * 7.6, q = w[Math.min(w.length - 1, Math.round(far))]; return [q[0], q[1], 1]; }); if (again || !L.who) L.who = deal(l, L.p, L.who); }
  L.key = key; L.mode = mode; return [L.p[L.who[s.id]] || L.p[0], L];
}
const slotOf = (form, i, n) => { // ahead and aside of the flagship, for the ship with number i of n
  const s = i % 2 ? 1 : -1, r = (i >> 1) + 1; if (form === 'wedge') return [-r * 5, s * r * 4.6]; if (form === 'circle') { const a = Math.PI + (i + .5) / n * 6.283; return [Math.cos(a) * 8.5, Math.sin(a) * 8.5]; } if (form === 'wall') return [0, s * r * 4.4]; return [-1.5 * r, s * r * 6]; };
function toward(S, s, x, y) { const d = Math.hypot(x - s.x, y - s.y); if (d < 5 || clearSea(S, s.x, s.y, x, y)) return d < .1 ? [0, 0] : [(x - s.x) / d, (y - s.y) / d]; return steer(seaMap(S.map), s.x, s.y, x, y); }
function clearSea(S, x, y, gx, gy) { const n = Math.ceil(Math.hypot(gx - x, gy - y) / 1.5); for (let i = 1; i <= n; i++) if (S.map[tileOf(x + (gx - x) * i / n, y + (gy - y) * i / n)] !== SEA) return false; return true; }
const byDist = (l, s) => { let b = null, bd = 1e9; for (const o of l) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (d < bd) { bd = d; b = o; } } return [b, bd]; };
/* What a ship wants to do this step: a direction and how hard to row */
function captainOf(S, s, foes, dock) {
  const tm = S.teams[s.t], K = SHIP[s.k], cs = s.fl ? shipOf(S, s.t) : null, [e, ed] = byDist(foes, s); s.aim = 0;
  const hunt = (o, d) => { // rams go for the side, bombards keep their distance
    s.aim = o.id; if (s.k === 2) { const k = d > 19 ? 1 : d < 13 ? -1 : 0; const [x, y] = toward(S, s, o.x, o.y); return k ? [x * k, y * k, .9] : [Math.cos(s.a), Math.sin(s.a), 0]; }
    const lead = Math.min(2.2, d / 7), tx = o.x + Math.cos(o.a) * o.v * lead, ty = o.y + Math.sin(o.a) * o.v * lead; if (s.rcd > 0) { const a = Math.atan2(s.y - o.y, s.x - o.x) + (s.id % 2 ? .9 : -.9); return [Math.cos(a), Math.sin(a), .8]; } const [x, y] = toward(S, s, tx, ty); return [x, y, 1.1]; };
  if (cs) {
    if (cs === s) { course(tm, cs); tm.sail = !(ed < 34) && tm.helm && Math.hypot(tm.helm.x, tm.helm.y) > .3 && cs.hurt > 4 && tm.stance === LINE ? Math.min(1.35, (tm.sail || 1) + DT * .2) : Math.max(1, (tm.sail || 1) - DT * .8); /* open water: nobody near, full sail */ return null; } const l = fleet(S, s.t).filter(o => o.fl && o !== cs).sort((a, b) => a.id - b.id), H = tm.hold?.sea ? tm.hold : null, form = tm.stance === SHIELD ? 'wall' : tm.form, [[x, y, wake], L] = placeOf(S, tm, cs, l, s, H, form), ba = L.ba, d = Math.hypot(x - s.x, y - s.y);
    const F = tm.focus && foes.find(o => o.id === tm.focus); if (!(tm.back > 0) && warlike(s)) { if (F) return hunt(F, Math.hypot(F.x - s.x, F.y - s.y)); if (e && (tm.stance === CHARGE && ed < 34 || !H && tm.stance !== SHIELD && ed < 13 && d < 15)) return hunt(e, ed); }
    const go = H ? 0 : cs.v, pace = go / Math.max(K.sp, SHIP[cs.k].sp * (cs.k === 3 ? 1.08 : .98)) / (tm.sail || 1), me2 = ends(s.x, s.y, s.a, s.k); let ox = 0, oy = 0, tight = 0; for (const o of [cs, ...l]) if (o !== s) { if (Math.hypot(s.x - o.x, s.y - o.y) > 14) continue; const q = near2(me2, ends(o.x, o.y, o.a, o.k)), r = K.wide + SHIP[o.k].wide + OARS + .7; if (q[0] < r) { const w = (r - q[0]) / r * (o === cs ? 1.6 : 1), D = Math.hypot(s.x - o.x, s.y - o.y) || 1; ox += (s.x - o.x) / D * w; oy += (s.y - o.y) / D * w; tight = 1; } } // give the others room
    if (go > .5 || cs.a !== cs.pa) { const fx = s.x - cs.x, fy = s.y - cs.y, al = fx * Math.cos(cs.a) + fy * Math.sin(cs.a), sd = fy * Math.cos(cs.a) - fx * Math.sin(cs.a), near = SHIP[cs.k].wide + K.wide + 1.2; if (go > .5 && al > SHIP[cs.k].len && al < 12 && Math.abs(sd) < near) { const q = sd >= 0 ? 1 : -1; s.lie = 0; return ease2(s, -Math.sin(cs.a) * q + Math.cos(cs.a) * .55, Math.cos(cs.a) * q + Math.sin(cs.a) * .55, .9); } } // out of the leader's way
    if (go < .6 && L.idle > 6 && d < 26 && !tight && coast(s.x, s.y) < -K.wide - 1) { s.lie = 1; return [Math.cos(ba), Math.sin(ba), 0]; } // long enough: drop anchor right here
    if (go < .6 && d < (s.lie ? 8 : 6)) { s.lie = 1; if (d > .5 && s.v < 2.5) { const m = Math.min(1.7, .35 + d * .5); s.kx = (x - s.x) / d * m; s.ky = (y - s.y) / d * m; } return [Math.cos(ba), Math.sin(ba), 0]; } s.lie = 0; // the last few steps: a few strokes of the oars, all bows the same way
    const e1 = (x - s.x) * Math.cos(ba) + (y - s.y) * Math.sin(ba), e2 = (y - s.y) * Math.cos(ba) - (x - s.x) * Math.sin(ba);
    if (go >= .6 && e1 < -1 && e1 > -26 && Math.abs(e2) < 12) { if (go < 3 && d < 7) { s.kx = (x - s.x) / d * .8; s.ky = (y - s.y) / d * .8; } const a = ba + Math.max(-.6, Math.min(.6, e2 * .1)); return ease2(s, Math.cos(a) + ox * .8, Math.sin(a) + oy * .8, Math.max(.06, Math.min(1, pace + e1 * .045))); } // ahead of her place: ease off and let the others come up, never turn back
    if (go >= .6 && wake) { const [u, v] = toward(S, s, x, y); return ease2(s, u + ox * .5, v + oy * .5, Math.max(.1, Math.min(1.3, pace + Math.min(.35, (d - 2) * .035)))); }
    if (go >= .6 && d < 13 && e1 > -9) { const a = ba + Math.max(-.9, Math.min(.9, e2 * .16)), k = Math.max(.12, Math.min(tm.back > 0 ? 1.45 : 1.3, pace + Math.min(.35, e1 * .045) + Math.min(.12, Math.abs(e2) * .015))); return ease2(s, Math.cos(a) + ox * 1.1, Math.sin(a) + oy * 1.1, k); } // in company: hold the course and match her speed
    const far = !clearSea(S, s.x, s.y, x, y), to = far ? [(Math.floor(cs.x / T / 3) * 3 + 1.5) * T, (Math.floor(cs.y / T / 3) * 3 + 1.5) * T] : [x + Math.cos(cs.a) * go * Math.min(2.5, d / 8), y + Math.sin(cs.a) * go * Math.min(2.5, d / 8)], [u, v] = far && coast(...to) > -2 ? toward(S, s, x, y) : toward(S, s, ...to); return ease2(s, u + ox * .8, v + oy * .8, Math.min(tm.back > 0 ? 1.45 : 1.35, go < .6 ? .16 + d / 9 : pace + Math.min(.4, d * .04)));
  }
  const k = s.task; if (k) {
    k.t += DT; if (k.k === 'home') { const v = home(S, s); if (!v) { s.task = null; s.anch = 1; return [0, 0, 0]; } const p = dockOf(S, v), a = spot(S, s, p), d = Math.hypot(a[0] - s.x, a[1] - s.y); if (d < 1.4) { s.task = null; return [0, 0, 0]; } const [x, y] = toward(S, s, ...a); return [x, y, Math.min(1, .3 + d / 6)]; }
    const to = k.v >= 0 ? S.vil[k.v] : null, p = to ? dockOf(S, to) : k; if (warlike(s) && e && ed < (k.k === 'raid' ? 20 : 9) && !cargo(S, s).length) return hunt(e, ed); const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (k.k === 'raid') { if (!foe(S, to.o, s.t) || k.t > 150 || s.hp < s.mx * .3 || k.quiet > 9) { s.task = { k: 'home' }; return [0, 0, 0]; } const r = s.k === 2 ? 15 : 8.5; if (d > r) { const [x, y] = toward(S, s, p.x, p.y); return [x, y, 1]; } k.quiet = (k.quiet || 0) + (port(to) || S.units.some(u => u.t === to.o && Math.hypot(u.x - s.x, u.y - s.y) < 14) ? 0 : DT); return [Math.cos(s.a + 1), Math.sin(s.a + 1), .12]; }
    if (d < 5.5 || k.shore) { k.shore = 1; const men = cargo(S, s), b = beach(S.map, s.x, s.y); if (!men.length || !b) { if (!men.length) { s.task = { k: 'home' }; return [0, 0, 0]; } k.shore = 0; } else if ((k.hop = (k.hop || 0) - DT) <= 0) { k.hop = .09; const u = men[0]; ashore(S, u, b); if (u.g < 0 && !capOf(S, s.t)) u.g = home(S, s)?.i ?? -1; S.ev.push({ e: 'hop', t: s.t, k: u.k, x: s.x, y: s.y, gx: u.x, gy: u.y }); if (men.length === 1) S.ev.push({ e: 'ashore', t: s.t, v: k.v }); } if (k.shore) return [Math.cos(s.a), Math.sin(s.a), 0]; }
    const [x, y] = toward(S, s, p.x, p.y); return [x, y, 1];
  }
  // At anchor while the leader fights ashore: bombard ships creep along the coast until they can cover him, then come back
  if (s.anch && s.k === 2 && !e) { const T0 = cover(S, s); if (T0) { if ((s.look = (s.look || 0) - DT) <= 0) { s.look = 1.5; s.sup = coverSpot(S, s, T0); } } else if (s.sup) s.sup = Math.hypot(s.ax - s.x, s.ay - s.y) > 2 ? [s.ax, s.ay] : null; if (s.sup) { const d = Math.hypot(s.sup[0] - s.x, s.sup[1] - s.y); if (d > 1.6) { const [x, y] = toward(S, s, ...s.sup); return [x, y, Math.min(1, .3 + d / 6)]; } } return [0, 0, 0]; }
  // At anchor or in port: warships drive off raiders, then come back
  const v = home(S, s), p = v && dockOf(S, v); if (warlike(s) && e && !s.anch && p && ed < 24 && Math.hypot(e.x - p.x, e.y - p.y) < 26) return hunt(e, ed); if (s.anch || !p) return [0, 0, 0]; const a = spot(S, s, p), d = Math.hypot(a[0] - s.x, a[1] - s.y); if (d < 1.4) { const f = p.a + 1.57; return [Math.cos(f), Math.sin(f), 0]; } const [x, y] = toward(S, s, ...a); return [x, y, Math.min(.9, .25 + d / 7)];
}
function spot(S, s, p) { // ships lie side by side off the pier
  const l = fleet(S, s.t).filter(o => !o.fl && (!o.task || o.task.k === 'home') && !o.anch && home(S, o) && dockOf(S, home(S, o)) === p).sort((a, b) => a.id - b.id), i = Math.max(0, l.indexOf(s)), row = i / 3 | 0, col = [0, 1, -1][i % 3], c = Math.cos(p.a), n = Math.sin(p.a); for (let k = 0; k < 4; k++) { const o = 1.5 + row * 4.2 + k, q = col * (6.4 - k), x = p.x + c * o - n * q, y = p.y + n * o + c * q; if (x > 2 && y > 2 && x < W - 2 && y < W - 2 && coast(x, y) < -1.6) return [x, y]; } return [p.x, p.y];
}
function row(S, s, w) { // turn, speed, then keep off the rocks
  const tm = S.teams[s.t], K = SHIP[s.k], men = .45 + .55 * s.crew / K.crew, cs = s.fl ? shipOf(S, s.t) : null, boost = s.boost > 0; s.boost = Math.max(0, (s.boost || 0) - DT); let k = w[2] ?? 1; const l = Math.hypot(w[0], w[1]); if (l > .05) { const f = Math.atan2(w[1], w[0]), d = Math.atan2(Math.sin(f - s.a), Math.cos(f - s.a)); s.a = turn(s.a, f, K.turn * (s === cs && !S.demo ? 1.2 : 1) * (boost ? .6 : 1) * (.45 + .55 * Math.min(1, (s.v + 2) / 5)) * DT * (s.v < 1 ? 1.3 : 1)); if (Math.abs(d) > 1.2) k = Math.min(k, .4); } else k = 0;
  const pull = cs && cs !== s && !s.aim ? Math.max(K.sp, SHIP[cs.k].sp * (cs.k === 3 ? 1.08 : .98)) : K.sp; /* in a fleet the slow ones row harder, nobody is left behind */ const top = pull * k * (pull > K.sp ? 1 : men) * (cs ? tm.sail || 1 : 1) * sky(S).walk * perk(tm, 'speed') * (cs ? (tm.stance === SHIELD ? .55 : tm.stance === CHARGE ? 1.2 : 1) * (cs.k === 3 && Math.hypot(cs.x - s.x, cs.y - s.y) < 22 ? 1.1 : 1) * (tm.rally > 0 ? 1.15 : 1) : 1) * (s.k === 0 && load(S, s) > 10 ? .93 : 1); const goal = boost ? Math.max(top, K.sp * 1.75) : top; s.v += Math.max((cs && cs !== s ? -5 : -3.4) * DT, Math.min((boost ? 9 : cs && cs !== s ? 3.6 : 2.6) * DT, goal - s.v)); if (s.v < .02) s.v = 0;
  s.x += Math.cos(s.a) * s.v * DT + (s.kx || 0) * DT; s.y += Math.sin(s.a) * s.v * DT + (s.ky || 0) * DT; s.kx = (s.kx || 0) * .93; s.ky = (s.ky || 0) * .93; let hit = 0;
  for (const o of [1, 0, -1]) { const x = s.x + Math.cos(s.a) * o * K.len * .85, y = s.y + Math.sin(s.a) * o * K.len * .85, c = coast(x, y) + 1.1; if (c > 0) { const gx = coast(x + .5, y) - coast(x - .5, y), gy = coast(x, y + .5) - coast(x, y - .5), g = Math.hypot(gx, gy) || 1; s.x -= gx / g * Math.min(c, .3); s.y -= gy / g * Math.min(c, .3); hit = 1; } } if (hit && s.v > 2) s.v *= .94;
  s.x = Math.max(2, Math.min(W - 2, s.x)); s.y = Math.max(2, Math.min(W - 2, s.y));
}
function clash(S, l) { // hulls against hulls. A bow into a side at speed breaks ships.
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j], A = SHIP[a.k], B = SHIP[b.k], pal = !foe(S, a.t, b.t); if (Math.hypot(b.x - a.x, b.y - a.y) > A.len + B.len + 3.4) continue; const [best, px, py, qx, qy] = near2(ends(a.x, a.y, a.a, a.k), ends(b.x, b.y, b.a, b.k)), r = A.wide + B.wide + (pal ? OARS : 0); if (best > r + (pal ? 0 : .25)) continue; const d = best, nx = d > .05 ? (qx - px) / d : (b.x - a.x) / (Math.hypot(b.x - a.x, b.y - a.y) || 1), ny = d > .05 ? (qy - py) / d : (b.y - a.y) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
    const deep = A.wide + B.wide - best, p = pal ? Math.min(.2, (r - best) * .14) + Math.max(0, deep) * .6 : Math.max(0, deep), la = a.fl && shipOf(S, a.t) === a, lb = b.fl && shipOf(S, b.t) === b, wa = pal ? la ? .12 : lb ? .88 : .5 : .5, wb = 1 - wa; a.x -= nx * p * wa; a.y -= ny * p * wa; b.x += nx * p * wb; b.y += ny * p * wb; if (pal && deep > -.6) for (const [q, w] of [[a, wa], [b, wb]]) if (w > .2 && q.v > 2) q.v *= .97; // friends fend off with their oars, the leader keeps his way
    if (!foe(S, a.t, b.t)) continue;
    for (const [s, o, K, x, y] of [[a, b, A, nx, ny], [b, a, B, -nx, -ny]]) { if (s.rcd > 0) continue; const f = Math.cos(s.a) * x + Math.sin(s.a) * y, rel = s.v * f - (o.v * (Math.cos(o.a) * x + Math.sin(o.a) * y)); if (f < .5 || rel < 2.2) continue;
      const side = 1 - Math.abs(Math.cos(o.a) * x + Math.sin(o.a) * y), tm = S.teams[s.t], cs = s.fl && shipOf(S, s.t), dmg = (rel - 1) * 11 * K.ram * (.55 + side * .8) * (1 + .1 * tm.atk) * (tm.rally > 0 ? 1.3 : 1) * perk(tm, 'charge') * (cs && tm.form === 'wedge' ? 1.2 : 1) * (cs?.k === 3 ? 1.15 : 1); s.rcd = 2.6; const mx = (px + qx) / 2, my = (py + qy) / 2, v = rel; s.v *= .25; o.kx = (o.kx || 0) + x * Math.min(6, rel * .7); o.ky = (o.ky || 0) + y * Math.min(6, rel * .7); wound(S, o, dmg, s.t); wound(S, s, dmg * (K.ram > 1 ? .12 : .5), o.t); S.ev.push({ e: 'ram', x: mx, y: my, t: s.t, to: o.t, v, side: side > .5 }); }
  }
}
/* Where help is needed on land: enemies close to the leader or in his battle */
function cover(S, s) { const me = capOf(S, s.t); if (!me || me.sea || Math.hypot(me.x - s.x, me.y - s.y) > 60) return null; let x = 0, y = 0, n = 0; for (const u of S.units) if (u.hp > 0 && foe(S, u.t, s.t) && Math.hypot(u.x - me.x, u.y - me.y) < 14) { x += u.x; y += u.y; n++; } return n ? [x / n, y / n] : null; }
function coverSpot(S, s, p) { // the nearest water from which pots reach the fight
  if (Math.hypot(p[0] - s.x, p[1] - s.y) < 18) return [s.x, s.y]; const m = seaMap(S.map), cx = p[0] / T | 0, cy = p[1] / T | 0; let b = null, bd = 1e9; for (let v = Math.max(1, cy - 9); v <= Math.min(N - 2, cy + 9); v++) for (let u = Math.max(1, cx - 9); u <= Math.min(N - 2, cx + 9); u++) { if (m[v * N + u] !== 0) continue; const x = (u + .5) * T, y = (v + .5) * T; if (Math.hypot(x - p[0], y - p[1]) > 17.5 || coast(x, y) > -3) continue; const d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; b = [x, y]; } } return b; }
/* ---------- The rally point: the leader takes his army anywhere on the map, on foot, by ship, or both ---------- */
const waterAt = (S, x, y) => S.map[tileOf(x, y)] === SEA;
function rallyAt(S, t, c, v, order) {
  const me = capOf(S, t), tm = S.teams[t]; if (!me) return 'Captain is down'; if (S.battle) return 'Finish the battle first'; if (S.duel) return 'Finish the duel first';
  const g = v ? { x: v.x, y: v.y + (v.camp ? 0 : 2.6), v: v.i } : { x: Math.max(1, Math.min(W - 1, c.x)), y: Math.max(1, Math.min(W - 1, c.y)), v: -1 }, wet = hasSea(S.map), water = wet && !v && waterAt(S, g.x, g.y); if (!v && !water && solid(S.map[tileOf(g.x, g.y)])) return 'Nobody can stand there. Pick open ground.';
  const hostile = v && foe(S, v.o, t), over = me.sea || wet && (water || island(S.map, me.x, me.y) !== island(S.map, g.x, g.y)); if (hostile && !squad(S, t).length && !(c.all && !me.sea) && !(me.sea && fleet(S, t).some(s => s.fl))) return 'No troops with your captain';
  if (over) { if (!water && !berth(S.map, g.x, g.y, 14)) return 'No ship can land near that place'; if (!me.sea && !shipFor(S, t, me)) return 'That is across the water, and no ship lies at this shore. Build a port and a ship first.'; }
  else if (field(S.map, tileOf(g.x, g.y))[tileOf(...footing(S, me))] > 9998) return 'There is no way there on foot';
  if (c.all && !me.sea) order(S, t, { c: 'reinforce' }); if (hostile && !over) { const no = storm(S, t, v, order); if (!no) S.ev.push({ e: 'rallying', t, v: g.v, x: g.x, y: g.y }); return no; }
  S.march = { free: 1, g, v: g.v, path: null, i: 0, wait: 0 }; S.goal = -1; tm.stance = LINE; tm.hold = tm.focus = null; tm.back = 0; S.ev.push({ e: 'rallying', t, v: g.v, x: g.x, y: g.y, n: squad(S, t).length }); return '';
}
/* A ship at this shore that can take him */
function shipFor(S, t, me) { const L = island(S.map, me.x, me.y); let b = null, bd = 1e9; for (const s of fleet(S, t)) { if (!idle(s)) continue; const q = beach(S.map, s.x, s.y, 7); if (!q || island(S.map, q[0], q[1]) !== L) continue; const d = Math.hypot(q[0] - me.x, q[1] - me.y); if (d < bd) { bd = d; b = q; } } return b; }
/* Someone else's village: the shortest side that is open */
function storm(S, t, v, order) { const p = plan(S, v.i).filter(p => p.ok).sort((a, b) => a.tiles - b.tiles)[0]; return p ? order(S, t, { c: 'launch', v: v.i, side: p.side, from: {} }) : 'Every side is blocked'; }
function trek(S, me, I, order) { // one step of the way
  const m = S.march, g = m.g, tm = S.teams[0], still = { ...I, x: 0, y: 0 }, stop = e => { S.march = null; S.ev.push({ e, t: 0, v: m.v, free: 1, over: I.hold ? 1 : 0 }); return still; };
  if (Math.hypot(I.x || 0, I.y || 0) > .1) { S.march = null; S.ev.push({ e: 'taken over', t: 0, v: m.v }); return I; } if (tm.boarding || tm.landing) { m.path = null; return still; }
  if (me.sea) {
    const s = shipOf(S, 0); if (!s) return stop('arrived'); if ((S.ships || []).some(o => alive(o) && foe(S, o.t, 0) && warlike(o) && !S.teams[o.t].wild && Math.hypot(o.x - s.x, o.y - s.y) < 24)) return stop('contact');
    const water = waterAt(S, g.x, g.y); if (!m.b) { const b = water ? g : berth(S.map, g.x, g.y, 14); m.b = [b.x, b.y]; m.show = trail(seaMap(S.map), s.x, s.y, b.x, b.y, 900); } const d = Math.hypot(m.b[0] - s.x, m.b[1] - s.y);
    if (d < (water ? 2.5 : 4)) { if (water) return stop('arrived'); m.path = null; if (!(m.ask > S.time)) { m.ask = S.time + 2; if ((m.tries = (m.tries || 0) + 1) > 4) return stop('arrived'); return { ...still, cmds: [...(I.cmds || []), { c: 'land' }] }; } return still; }
    const [x, y] = toward(S, s, ...m.b), k = d < 9 ? .55 : 1; return { ...I, x: x * k, y: y * k, stance: null };
  }
  { const near = me.foe && me.fd < (me.foe.gd ? 3.5 : 9.5); if (!near) m.clear = 1; else if (m.clear || me.hurt < .5) return stop('contact'); } // told to march away from a fight, he goes
  const far = hasSea(S.map) && (waterAt(S, g.x, g.y) || island(S.map, me.x, me.y) !== island(S.map, g.x, g.y));
  if (!far && m.v >= 0) { const v = m.v < 100 ? S.vil[m.v] : S.camps.find(c => c.i === m.v); if (v && foe(S, v.o, 0)) { const no = storm(S, 0, v, order); return no ? stop('arrived') : still; } }
  if (far && fleet(S, 0).some(s => idle(s) && Math.hypot(s.x - me.x, s.y - me.y) < 13)) { m.path = null; m.b = null; if (!(m.ask > S.time)) { m.ask = S.time + 2; if ((m.tries = (m.tries || 0) + 1) > 4) return stop('arrived'); return { ...still, cmds: [...(I.cmds || []), { c: 'board' }] }; } return still; }
  if (!m.path) { const to = far ? shipFor(S, 0, me) : [g.x, g.y]; if (!to) return stop('arrived'); const q = S.map.slice(); for (const v of S.vil) if (foe(S, v.o, 0)) for (let n = 0; n < N * N; n++) if (!solid(q[n]) && Math.hypot((n % N + .5) * T - v.x, ((n / N | 0) + .5) * T - v.y) < (v.hill && !v.fo ? 17 : v.fo ? v.fe + 4.2 : 10)) q[n] = 4; /* keep clear of other people's guards */ m.path = trail(q, ...footing(S, me), ...to, 900); m.i = 0; m.end = to; m.show = m.path; m.mx = me.x; m.my = me.y; m.mt = S.time + 5; if (!m.path.length) return stop('arrived'); }
  while (m.i < m.path.length - 1 && Math.hypot((m.path[m.i] % N + .5) * T - me.x, ((m.path[m.i] / N | 0) + .5) * T - me.y) < 1.5) m.i++;
  if (S.time > m.mt) { if (Math.hypot(me.x - m.mx, me.y - m.my) < 1) { m.path = null; if (++m.wait > 4) return stop('arrived'); return still; } m.mx = me.x; m.my = me.y; m.mt = S.time + 5; }
  const g2 = onward(S, me, m), last = m.i === m.path.length - 1, n = m.path[m.i], x = g2 ? g2[0] : (last ? m.end[0] : (n % N + .5) * T) - me.x, y = g2 ? g2[1] : (last ? m.end[1] : ((n / N | 0) + .5) * T) - me.y, l = g2 ? 1 : Math.hypot(x, y) || 1; let back = 0, all = 0; for (const u of S.units) if (!u.t && u.g < 0 && u.k !== 3 && !u.sea) { all++; if (Math.hypot(u.x - me.x, u.y - me.y) > 9) back++; }
  if (last && !g2 && l < 1.5) return stop('arrived'); const k = back / (all || 1) > .3 && back < all ? .45 : 1; return { ...I, x: x / l * k, y: y / l * k, stance: null };
}
function shoot(S, s, foes) {
  const K = SHIP[s.k], tm = S.teams[s.t], cs = s.fl && shipOf(S, s.t), up = (1 + .13 * tm.atk) * (tm.rally > 0 && cs ? 1.3 : 1) * (cs?.k === 3 ? 1.15 : 1), men = Math.max(.35, s.crew / K.crew); s.cd -= DT; if (s.cd > 0) return; const w = sky(S);
  const deck = cargo(S, s), bows = K.bolts + deck.filter(u => u.k === 2).length * .8 + deck.filter(u => u.k === 6).length, R = K.pots ? 21 : w.range * 1.2 * perk(tm, 'range'); if (!K.pots && bows < 1) { s.cd = .6; return; }
  const F = tm.focus && foes.find(o => o.id === tm.focus && !(K.pots && o.calm) && Math.hypot(o.x - s.x, o.y - s.y) < R), near = foes.filter(o => Math.hypot(o.x - s.x, o.y - s.y) < R && (!K.pots || !o.calm && Math.hypot(o.x - s.x, o.y - s.y) > 4)); let tx, ty, d; const me0 = tm.mark && capOf(S, s.t), e = F || byDist(near, s)[0], own = tm.mark && tm.stance === VOLLEY && (cs || !s.task && me0 && Math.hypot(me0.x - s.x, me0.y - s.y) < 40) ? tm.mark : null, md = own ? Math.hypot(own[0] - s.x, own[1] - s.y) : 0;
  if (own && md < (K.pots ? SEAREACH.pots : R / 1.2 * SEAREACH.bolts) && md > 3.5) { const o = own[2] ? S.ships.find(o => o.id === own[2] && alive(o)) || S.units.find(u => u.id === own[2]) : null, f = md / (K.pots ? 11 : 17), q = K.pots ? 1 : 1.2, w0 = !o ? [0, 0] : o.sink != null ? [Math.cos(o.a) * o.v, Math.sin(o.a) * o.v] : going(o).map(q => q / DT); tx = (o ? o.x + w0[0] * f : own[0]) + (rng(S) - .5) * q; ty = (o ? o.y + w0[1] * f : own[1]) + (rng(S) - .5) * q; }
  else if (tm.manual && cs && !tm.focus && !(e && Math.hypot(e.x - s.x, e.y - s.y) < 9) && !(K.pots && cs.v < 1.5 && !e)) { s.cd = .1; return; } // the fleet waits for the word too, unless somebody gets close
  else if (e) { d = Math.hypot(e.x - s.x, e.y - s.y); const f = d / (K.pots ? 11 : 17); tx = e.x + Math.cos(e.a) * e.v * f * .9 + (rng(S) - .5) * (K.pots ? 2.6 : 1.6); ty = e.y + Math.sin(e.a) * e.v * f * .9 + (rng(S) - .5) * (K.pots ? 2.6 : 1.6); }
  else { // Nobody at sea: help on land. Rivals are always fair game. Free villages only once we stop at their shore or our men are fighting there.
    const me = capOf(S, s.t), bold = cs ? tm.stance === VOLLEY || tm.stance === CHARGE || S.battle || cs.v < 1.5 : s.task && s.task.k !== 'home', v = S.vil.find(v => port(v) && foe(S, v.o, s.t) && Math.hypot(dockOf(S, v).x - s.x, dockOf(S, v).y - s.y) < R && !S.teams[v.o].wild);
    const us = S.units.filter(u => u.hp > 0 && !u.sea && foe(S, u.t, s.t) && Math.hypot(u.x - s.x, u.y - s.y) < R && (bold || !S.teams[u.t].wild || me && !me.sea && Math.hypot(u.x - me.x, u.y - me.y) < 15)), wall = K.pots && S.battle && foe(S, S.vil[S.battle.v].o, s.t) && S.vil[S.battle.v].w > 0 && Math.hypot(S.battle.x - s.x, S.battle.y - s.y) < R ? S.vil[S.battle.v] : null;
    if (!v && !us.length && !wall) { s.cd = .4; return; }
    if (wall && rng(S) < .4) { const a = Math.atan2(s.y - wall.y, s.x - wall.x) + rng(S) - .5; tx = wall.x + Math.cos(a) * 4; ty = wall.y + Math.sin(a) * 4; }
    else if (us.length && (!v || rng(S) < .7)) { let u = us[0], n = -1; for (let i = 0; i < 5; i++) { const o = us[rng(S) * us.length | 0], c = K.pots ? us.filter(q => Math.hypot(q.x - o.x, q.y - o.y) < 2.4).length : 1; if (c > n) { n = c; u = o; } } tx = u.x + (rng(S) - .5) * 1.4; ty = u.y + (rng(S) - .5) * 1.4; }
    else if (v) { const p = dockOf(S, v); tx = p.x + (rng(S) - .5) * 4; ty = p.y + (rng(S) - .5) * 4; } else { s.cd = .5; return; } }
  const vol = (cs || own) && tm.stance === VOLLEY; if (K.pots) { loose(S, s.x, s.y, tx, ty, s.t, 1, 46 * up * w.fire * perk(tm, 'fire'), 1, 11); s.cd = 4.6 / men * (vol ? .65 : 1) * perk(tm, 'reload'); S.ev.push({ e: 'fling', x: s.x, y: s.y }); } else { loose(S, s.x, s.y, tx, ty, s.t, 0, bows * 2.7 * up * w.bow * perk(tm, 'bow'), Math.round(bows), 17); s.cd = 1.7 / men * (vol ? .55 : 1) * perk(tm, 'draw') * (.9 + rng(S) * .2); S.ev.push({ e: 'loosed', x: s.x, y: s.y, n: Math.round(bows) }); }
}

/* ---------- One step ---------- */
function navy(S, intents) {
  if (!S.ships) { S.ships = []; S.vol = []; } if (!afloat(S)) return; const bt = S.battle, busy = o => !bt || Math.hypot(o.x - bt.x, o.y - bt.y) < FIELD + 16; const l = S.ships.filter(s => busy(s));
  S.teams.forEach((tm, t) => { // stepping on and off
    const me = capOf(S, t); if (tm.wild) return; if (!me) { tm.boarding = tm.landing = null; for (const s of fleet(S, t)) if (s.fl) { s.fl = 0; s.task = { k: 'home' }; } return; }
    const B = tm.boarding, D = tm.landing; if (B) { B.t -= DT; if (B.t <= 0) { B.t = .075; const ships = B.ids.map(i => S.ships.find(s => s.id === i)).filter(s => s && alive(s)), men = squad(S, t).filter(u => !u.sea && !u.gone && Math.hypot(u.x - me.x, u.y - me.y) < 26).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)); let done = !ships.length; for (const u of men) { if (u.mar) { const s = ships.find(s => s.id === u.mar) || ships.find(s => s.crew < SHIP[s.k].crew) || ships[0]; if (!s) continue; s.crew = Math.min(SHIP[s.k].crew, s.crew + 1); u.gone = 1; S.ev.push({ e: 'hop', t, k: u.k, x: u.x, y: u.y, gx: s.x, gy: s.y }); done = null; break; } const s = ships.find(s => space(S, s) >= HEFT[u.k]); if (!s) continue; u.sea = s.id; S.ev.push({ e: 'hop', t, k: u.k, x: u.x, y: u.y, gx: s.x, gy: s.y }); done = null; break; }
      if (done !== null) { tm.boarding = null; const cs = ships[0]; if (cs) { S.ev.push({ e: 'hop', t, k: 3, x: me.x, y: me.y, gx: cs.x, gy: cs.y }); me.sea = cs.id; tm.lock = 0; const rest = squad(S, t).filter(u => !u.sea && !u.gone); if (rest.length) { const v = S.vil.find(v => v.o === t && Math.hypot(v.x - me.x, v.y - me.y) < 15 && !v.camp), k = v || pitch(S, t, me.x, me.y); if (k && typeof k === 'object') rest.forEach(u => u.g = k.i); } S.ev.push({ e: 'aboard', t, k: cs.k, n: ships.reduce((a, s) => a + cargo(S, s).length, 0), left: rest.length }); } } } }
    if (D) { D.t -= DT; if (D.t <= 0) { D.t = .075; const ships = fleet(S, t).filter(s => s.fl && Math.hypot(s.x - D.x, s.y - D.y) < 22); let u = null, s = null; for (s of ships) { u = cargo(S, s)[0]; if (u) break; } const b = u && (Math.hypot(s.x - D.x, s.y - D.y) < 9 ? [D.x, D.y] : beach(S.map, s.x, s.y) || [D.x, D.y]); if (u) { ashore(S, u, b); S.ev.push({ e: 'hop', t, k: u.k, x: s.x, y: s.y, gx: u.x, gy: u.y }); }
      else if (s = ships.find(s => s.crew > SHIP[s.k].crew * .45 && ashoreOf(S, s) < MARINES[s.k] * (tm.human ? 1 : .5))) { const n = ashoreOf(S, s), k = [0, 2, 1, 0, 2, 0, 1, 2][n], b = Math.hypot(s.x - D.x, s.y - D.y) < 9 ? [D.x, D.y] : beach(S.map, s.x, s.y) || [D.x, D.y]; u = spawn(S, t, k, b[0], b[1]); ashore(S, u, b); u.mar = s.id; s.crew--; D.n = (D.n || 0) + 1; S.ev.push({ e: 'hop', t, k, x: s.x, y: s.y, gx: u.x, gy: u.y }); }
      else { const cs = shipOf(S, t); tm.landing = null; ashore(S, me, [D.x, D.y]); if (cs) S.ev.push({ e: 'hop', t, k: 3, x: cs.x, y: cs.y, gx: me.x, gy: me.y }); me.a = tm.af = cs ? Math.atan2(me.y - cs.y, me.x - cs.x) : me.a; tm.ax = me.x; tm.ay = me.y; const v = S.vil.find(v => v.o === t && port(v) && Math.hypot(dockOf(S, v).x - me.x, dockOf(S, v).y - me.y) < 12); for (const s of fleet(S, t)) if (s.fl) { s.fl = 0; s.anch = v ? 0 : 1; s.ax = s.x; s.ay = s.y; } S.ev.push({ e: 'landed', t, x: me.x, y: me.y, n: D.n || 0 }); } } }
  });
  for (const s of l) { s.px = s.x; s.py = s.y; s.pa = s.a; s.hurt += DT; s.rcd = Math.max(0, s.rcd - DT); if (s.burn > 0 || s.sink > 0 || s.calm || (s.id + Math.round(S.time / DT)) % 8 === 0) { s.calm = beside(S, s) ? 1 : 0; if (s.calm) s.burn = 0; } if (s.sink > 0) { s.sink -= DT; s.v *= .97; s.x += Math.cos(s.a) * s.v * DT; s.y += Math.sin(s.a) * s.v * DT; continue; } if (s.burn > 0) { s.burn -= DT; wound(S, s, 4.5 * sky(S).fire * DT, s.by); s.hurt = Math.min(s.hurt, 1); } }
  for (const s of l) { if (!alive(s)) continue; const foes = l.filter(o => alive(o) && foe(S, o.t, s.t)); let w = captainOf(S, s, foes); const tm = S.teams[s.t]; if (!w) { const I = tm.helm || { x: 0, y: 0 }; w = tm.landing || tm.boarding ? [0, 0, 0] : [I.x, I.y, Math.min(1, Math.hypot(I.x, I.y))]; } else if (s.fl && (tm.landing || tm.boarding)) w = [0, 0, 0]; row(S, s, w); shoot(S, s, foes);
    if (s.hurt > 5 && (s.hp < s.mx || s.crew < SHIP[s.k].crew)) { const v = home(S, s); if (v && Math.hypot(dockOf(S, v).x - s.x, dockOf(S, v).y - s.y) < 15) { s.hp = Math.min(s.mx, s.hp + 7 * DT); s.crew = Math.max(s.crew, Math.min(SHIP[s.k].crew - ashoreOf(S, s), s.crew + DT)); } } }
  clash(S, l.filter(alive)); for (const u of everyone(S)) if (u.sea) { const s = S.ships.find(s => s.id === u.sea); if (!s) { u.sea = 0; continue; } u.px = s.px; u.py = s.py; u.x = s.x; u.y = s.y; u.pa = s.pa; u.a = s.a; u.v = s.v; if (u.k === 3) { u.hurt += DT; if (u.hp < u.mx) u.hp = Math.min(u.mx, u.hp + 1.5 * DT); } }
  // Men on the shore shoot back, and so does the port
  for (const u of S.units) { if (u.k !== 2 && u.k !== 6 && u.k !== 4 || u.hp <= 0 || u.cd > 0 || u.v > .7 || u.fd < 10) continue; const R = S.teams[u.t].wild && !(S.vil[u.g]?.alarm > 0) ? 7.5 : u.k === 4 ? 18 : 13.5, [s, d] = byDist(l.filter(o => alive(o) && foe(S, o.t, u.t)), u); if (!s || d > R) continue; const f = d / 15; loose(S, u.x, u.y, s.x + Math.cos(s.a) * s.v * f + (rng(S) - .5) * 1.8, s.y + Math.sin(s.a) * s.v * f + (rng(S) - .5) * 1.8, u.t, u.k === 2 ? 0 : 1, u.k === 2 ? 6 : u.k === 6 ? 17 : 32, 1, u.k === 2 ? 17 : 11); u.cd = u.k === 2 ? 2.3 : u.k === 6 ? 3 : 4.4; u.sw = 1; u.a = Math.atan2(s.y - u.y, s.x - u.x); }
  for (const v of S.vil) { if (bt && bt.v !== v.i) continue; if (!port(v)) { v.po = v.o; continue; } const p = dockOf(S, v); if (!p) { delete v.ft.port; continue; }
    if (v.po != null && v.po !== v.o) { for (const s of S.ships) if (s.t === v.po && idle(s) && Math.hypot(s.x - p.x, s.y - p.y) < 15 && !cargo(S, s).length) { s.t = v.o; s.task = null; s.anch = 0; S.ev.push({ e: 'prize', t: v.o, was: v.po, k: s.k, v: v.i }); } v.sq = []; } v.po = v.o;
    if ((v.ph ?? 1) < 1 && S.time - (v.pat || 0) > 12) v.ph = Math.min(1, v.ph + .012 * DT); v.pcd = (v.pcd || 0) - DT; if (v.pcd <= 0) { const [s, d] = byDist(l.filter(o => alive(o) && foe(S, o.t, v.o) && !(S.teams[v.o].wild && o.t === 0 && o.fl === 0)), p); if (s && d < PORT.range) { v.pcd = 1.9; const f = d / 19; loose(S, p.lx, p.ly, s.x + Math.cos(s.a) * s.v * f, s.y + Math.sin(s.a) * s.v * f, v.o, 2, 11 + 2 * v.l, 2, 19); S.ev.push({ e: 'loosed', x: p.lx, y: p.ly, n: 2 }); } else v.pcd = .5; }
    if (!bt && v.sq?.length && v.c === v.o && !(v.alarm > 0)) { v.sp = (v.sp || 0) + DT / SHIP[v.sq[0]].time * (1 + .2 * v.b); if (v.sp >= 1) { v.sp = 0; const k = v.sq.shift(), s = launchShip(S, v.o, k, p.x + (rng(S) - .5), p.y + (rng(S) - .5), p.a); S.ev.push({ e: 'launched', t: v.o, v: v.i, k, x: s.x, y: s.y }); } } }
  for (const o of S.vol) { o.p += DT / o.life; if (o.p >= 1) drop(S, o); } S.vol = S.vol.filter(o => o.p < 1); for (const s of S.ships) if (s.sink !== 0 && s.sink <= 0) s.gone = 1; S.ships = S.ships.filter(s => !s.gone);
}
/* The leader's own hands on the helm: Strike rows for a ram, the stick steers */
function helm(S, t, me, I) {
  const tm = S.teams[t], s = shipOf(S, t); if (!s) { me.sea = 0; return; } const l = Math.hypot(I.x || 0, I.y || 0); tm.helm = { x: l > 1 ? I.x / l : I.x || 0, y: l > 1 ? I.y / l : I.y || 0 }; me.st = Math.min(100, (me.st ?? 100) + 12 * DT); if (I.hit && !(s.boost > 0) && me.st >= 40 && !tm.landing) { me.st -= 40; s.boost = 1.5; S.ev.push({ e: 'rowed', t, x: s.x, y: s.y }); } tm.lock = 0;
}

/* ---------- Rival admirals ---------- */
function admiral(S, t) { // now and then: build a port, ships, and plan a voyage or a raid. Same coins, same orders as you.
  const tm = S.teams[t], A = tm.ai, B = S.demo ? { react: 1, first: 15, peace: 60, home: 90, ahead: 99 } : bot(S), pal = !S.demo && !foe(S, t, 0); if (!afloat(S) || tm.out || S.battle) return null; if ((A.nav = (A.nav ?? 4 + rng(S) * 4) - DT) > 0) return null; A.nav = 2.2 * B.react * (.7 + rng(S) * .6);
  const me = capOf(S, t), mine = owns(S, t), my = fleet(S, t), pt = ports(S, t), isles = S.type === 'isles'; if (!me || !mine.length) return null; const say = c => sea(S, t, c), n = k => my.filter(s => s.k === k).length + S.vil.filter(v => v.o === t).reduce((a, v) => a + (v.sq || []).filter(q => q === k).length, 0), yard = pt.find(v => !(v.alarm > 0) && !v.sq?.length);
  A.save = 0; if (S.time < (isles ? 12 : 60) * B.react) return null; if (!pt.length) { const v = mine.filter(v => dockOf(S, v)).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (v) { A.save = 55; return { c: 'build', v: v.i, k: 'port' }; } return null; }
  const need = !tm.tech.ship ? 'ship' : (isles || n(1) > 1) && n(1) && !tm.tech.flag ? 'flag' : tm.tech.flag && n(1) > 1 && !tm.tech.pots ? 'pots' : null; if (need && (need === 'ship' || rng(S) < .4)) { A.save = need === 'ship' ? 40 : 0; return { c: 'study', k: need }; }
  if (yard && tm.tech.ship) { const war = S.demo ? 3 : Math.min(3, 1 + Math.max(0, B.ahead >= 4 ? 2 : S.time > B.peace ? 1 : 0)), k = n(0) < 1 ? 0 : n(1) < 1 ? 1 : isles && n(0) < 2 ? 0 : tm.tech.flag && !n(3) && yard.l > 2 ? 3 : n(1) < war ? 1 : tm.tech.pots && n(2) < 1 ? 2 : -1; if (k >= 0) { A.save = (isles || rng(S) < .4) ? SHIP[k].cost : 0; if (yard.l >= SHIP[k].need) return { c: 'ship', v: yard.i, k }; } }
  // A raid on somebody's port, never before peace is over
  if (S.time > Math.max(B.peace, A.raid || 0) && !pal) { const from = pt.find(v => docked(S, v).filter(s => warlike(s) && s.hp > s.mx * .7).length > 1), l = S.vil.filter(v => port(v) && foe(S, v.o, t) && !S.teams[v.o].wild && !(v.home === 0 && v.o === 0 && !S.demo && S.time < B.home)); if (from && l.length) { A.raid = S.time + 80 * B.react; const to = l[rng(S) * l.length | 0]; return { c: 'sail', v: from.i, to: to.i, n: 0 }; } }
  return null;
}
/* Where a rival's leader goes by ship. Returns a movement for him, or null when he has business on land. */
function voyage(S, t, me, pickSea) {
  const tm = S.teams[t], A = tm.ai; if (!afloat(S)) return null; if (tm.boarding || tm.landing) return { x: 0, y: 0 };
  if (me.sea) { const s = shipOf(S, t), v = S.vil[A.voy?.to ?? -1] || home(S, s); if (!v) { const b = beach(S.map, s.x, s.y, 12); return b ? { x: b[0] - s.x, y: b[1] - s.y, cmds: [{ c: 'land' }] } : { x: 0, y: 0 }; } const p = dockOf(S, v), d = Math.hypot(p.x - s.x, p.y - s.y); A.sail = (A.sail || 0) + DT; if (d < 4 || A.sail > 90 && beach(S.map, s.x, s.y)) { A.voy = null; A.sail = 0; A.aim = v.i; A.last = v.i; return { x: 0, y: 0, cmds: [{ c: 'land' }], stance: LINE }; } const [x, y] = toward(S, s, p.x, p.y); return { x, y, stance: LINE }; }
  if (!A.voy) { if ((A.look = (A.look ?? 6) - DT) > 0) return null; A.look = 5; const to = pickSea(); if (to == null) return null; const near = fleet(S, t).filter(s => idle(s) && island(S.map, me.x, me.y) === shoreOf(S, s)), cap = near.reduce((a, s) => a + SHIP[s.k].cap, 0); if (cap < Math.min(8, squad(S, t).length)) return null; const s = byDist(near, me)[0]; const b = beach(S.map, s.x, s.y, 7); if (!b) return null; A.voy = { to, x: b[0], y: b[1], t: 0 }; }
  const V = A.voy; V.t += DT; if (V.t > 60) { A.voy = null; return null; } const d = Math.hypot(V.x - me.x, V.y - me.y); if (d < 3) { A.sail = 0; if (V.t > 1 && !(V.ask > S.time)) { V.ask = S.time + 1; return { x: 0, y: 0, cmds: [{ c: 'board' }] }; } return { x: 0, y: 0 }; } const [x, y] = head(S, me, V.x, V.y); if (!x && !y) { A.voy = null; return null; } return { x, y, stance: LINE };
}
const shoreOf = (S, s) => { const b = beach(S.map, s.x, s.y, 7); return b ? island(S.map, b[0], b[1]) : -1; };
export { rallyAt, trek, MARINES, SHIP, FLEET, afloat, fleet, cargo, load, space, shipOf, dockOf, port, ports, docked, launchShip, shipPrice, building, sea, ferry, navy, helm, admiral, voyage, wound, alive };
