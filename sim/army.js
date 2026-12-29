/* Shield Isles. Army Controller: every order a side can give, marching, scouting, captain recovery. */
import { N, T, SQUAD, LINE, KIND, W, solid, tileOf, field, plan } from './world.js';
import { EMPIRES, COMMANDERS, perk } from './empires.js';
import { stance, engage, resolve } from './battle.js';
import { TECH, knows, unlocks } from './research.js';
import { FEAT, setLv, LEVELS, guards, foe, lead, price, post, heavy, spawn, captain, capOf, men, at, squad, owns, room, total, queued, upCost, forge, step } from './state.js';

/* How a camp can stand */
const FORMS = [{ id: 'ring', n: 'Ring', d: 'Faces every way. Good when you are not sure where they come from.' }, { id: 'line', n: 'Archer line', d: 'Wide line, archers behind it hit 20% harder.' }, { id: 'wall', n: 'Shield wall', d: 'Braced shields. Very strong in front, weak behind.' }, { id: 'square', n: 'Square', d: 'No weak side and charges break on it. Archers stay safe inside.' }], STAKE = [0, 0, 30, 55];
function pitch(S, t, x, y) { // join a camp close by, or start one
  const near = S.camps.find(k => k.o === t && Math.hypot(k.x - x, k.y - y) < 5); if (near) return near; const l = S.camps.filter(k => k.o === t); if (l.length > 5) return 'Six camps is the most you can hold';
  let i = 100, n = 1; while (S.camps.some(k => k.i === i)) i++; while (l.some(k => k.no === n)) n++; const k = { i, no: n, camp: 1, o: t, x, y, w: 1, form: 'ring', face: S.teams[t].af, n: 'Camp ' + n }; S.camps.push(k); return k;
}
/* Orders, the same set for people and bots. Returns '' or the reason it can't happen. */
function order(S, t, c) {
  const tm = S.teams[t], v = c.v == null ? null : post(S, c.v), mine = v && v.o === t;
  if (c.c === 'train') { // five at once are cheaper
    if (!mine || v.camp) return 'Troops train in villages'; const list = c.k === 9 ? [0, 0, 0, 1, 1] : [c.k], K = KIND[c.k], cost = price(S, t, c.k); if (!knows(tm, c.k)) return `Research ${TECH[unlocks[c.k]].n} first`;
    if (S.arena && tm.all) { v.q.push(...list); return ''; } if (K?.need > v.b) return `${K.n}s need a ${LEVELS[K.need + 1].toLowerCase()} here`; if (K?.max <= heavy(S, t, c.k)) return `${K.max} ${K.n.toLowerCase()}s is the most you can have`;
    if (tm.gold < cost) return 'Not enough coins'; if (men(S, t).length + queued(S, t) + list.length > total(S, t)) return 'Army is full. Take more villages.'; if (at(S, t, v.i).length + v.q.length + list.length > room(v)) return 'Village is full. Take troops or upgrade it.';
    tm.gold -= cost; v.q.push(...list); return '';
  }
  if (c.c === 'take') { if (!capOf(S, t)) return 'Captain is down'; const g = at(S, t, c.v), n = Math.min(c.n || 99, g.length, lead(S, t) - squad(S, t).length); if (!g.length) return 'No troops stationed here'; if (n < 1) return 'Your squad is full'; g.slice(-n).forEach(u => u.g = -1); S.ev.push({ e: 'move', t, n, to: -1 }); return ''; }
  if (c.c === 'send') { if (!mine && !foe(S, v.o, t)) return 'That village belongs to your ally'; // station at your village, or charge at someone else's
    const q = squad(S, t).sort((a, b) => a.k - b.k || a.id - b.id); let n = Math.min(c.n, q.length); if (!q.length) return 'No troops with your captain'; if (mine) n = Math.min(n, room(v) - at(S, t, v.i).length); if (n < 1) return 'Village is full';
    const step = q.length / n; for (let i = 0; i < n; i++) q[Math.floor(i * step)].g = v.i; S.ev.push({ e: 'move', t, n, to: v.i }); return '';
  }
  if (c.c === 'camp') { // dig in where the captain stands
    const me = capOf(S, t), q = squad(S, t); if (!me) return 'Captain is down'; if (!q.length) return 'No troops with your captain'; if (S.vil.some(v => v.o === t && Math.hypot(v.x - me.x, v.y - me.y) < (v.hill ? 9 : 7))) return 'You are at a village. Station them there.';
    const k = pitch(S, t, me.x, me.y); if (typeof k === 'string') return k; const n = Math.min(q.length, 30 - at(S, t, k.i).length); if (n < 1) return 'This camp is full'; let stay = q; if (c.pick) { const left = { ...c.pick }; stay = q.filter(u => left[u.k] > 0 && left[u.k]--); if (!stay.length) { if (!at(S, t, k.i).length) S.camps = S.camps.filter(o => o !== k); return 'Pick who stays here'; } } stay = stay.slice(0, 30 - at(S, t, k.i).length); stay.forEach(u => u.g = k.i); if (c.form) k.form = c.form; if (c.face != null) k.face = c.face; S.march = t === 0 ? null : S.march; S.ev.push({ e: 'camp', t, v: k.i, n: stay.length }); return '';
  }
  if (c.c === 'shift') { // move a garrison from one of your places to another
    const to = post(S, c.to), g = at(S, t, c.v); if (!mine || !to || to.o !== t) return 'Pick one of your own places'; if (to === v) return 'They are already there'; if (!g.length) return 'No troops stationed here'; const n = Math.min(g.length, c.n || 99, (to.camp ? 30 : room(to)) - at(S, t, c.to).length); if (n < 1) return `${to.n} is full`; g.slice(0, n).forEach(u => u.g = to.i); S.ev.push({ e: 'shift', t, v: c.to, n }); return '';
  }
  if (c.c === 'build') { // one feature, once
    const F = FEAT[c.k]; if (!F || !mine || v.camp) return 'Not your village'; if (v.ft?.[c.k]) return 'Already built'; if (v.l < F.lv && !tm.all) return `Needs a ${LEVELS[F.lv].toLowerCase()}`; if (v.alarm > 0) return 'Not while enemies are here'; if (tm.gold < F.cost) return 'Not enough coins'; tm.gold -= F.cost; (v.ft ||= {})[c.k] = 1; if (c.k === 'tower') { v.fresh = 1; v.gt = .3; } S.ev.push({ e: 'built', t, v: v.i, k: c.k }); return '';
  }
  if (c.c === 'mend') { if (!mine || v.camp || v.w >= v.l - 1) return 'The wall is fine'; if (tm.gold < 15) return 'Not enough coins'; tm.gold -= 15; v.w++; v.fix = 0; S.ev.push({ e: 'mend', t, v: v.i }); return ''; }
  if (c.c === 'campset') { if (!v?.camp || !mine) return 'No camp there'; if (c.form) v.form = c.form; if (c.face != null) v.face = c.face; return ''; }
  if (c.c === 'fort') { if (!v?.camp || !mine) return 'No camp there'; if (v.w > 2) return 'Strongest already'; if (tm.gold < STAKE[v.w + 1]) return 'Not enough coins'; tm.gold -= STAKE[v.w + 1]; v.w++; return ''; }
  if (c.c === 'campat') { // everyone stationed at one place walks to a spot on the map and digs in
    const g = at(S, t, c.v); if (!g.length) return 'No troops stationed here'; const n = tileOf(c.x, c.y); if (c.x < 1 || c.y < 1 || c.x > W - 1 || c.y > W - 1 || solid(S.map[n])) return 'Pick open ground'; if (S.vil.some(v => Math.hypot(v.x - c.x, v.y - c.y) < (v.hill ? 15 : 7))) return 'Too close to a village';
    if (field(S.map, n)[tileOf(g[0].x, g[0].y)] > 9998) return 'No path there'; const k = pitch(S, t, c.x, c.y); if (typeof k === 'string') return k; if (at(S, t, k.i).length + g.length > 30 && k.i !== c.v) return 'That camp is full'; g.forEach(u => u.g = k.i); S.ev.push({ e: 'camp', t, v: k.i, n: g.length }); return '';
  }
  if (c.c === 'up') { if (!mine) return 'Not your village'; if (v.camp) return 'Camps grow with stakes, not levels'; if (v.l > 4) return 'Already a castle'; if (v.alarm > 0) return 'Not while enemies are here'; const cost = upCost(v); if (tm.gold < cost) return 'Not enough coins'; tm.gold -= cost; setLv(v, v.l + 1); v.fresh = 1; v.gt = .3; S.ev.push({ e: 'up', t, v: v.i, l: v.l }); return ''; }
  if (c.c === 'scout') { if (S.scouts.some(s => s.v === v.i)) return 'Scout is on the way'; if (tm.gold < 10) return 'A scout costs 10 coins'; const h = nearest(S, v.x, v.y, t) || capOf(S, t); if (!h) return 'No one to send'; tm.gold -= 10; S.scouts.push({ v: v.i, x: h.x, y: h.y + 2.6, px: h.x, py: h.y + 2.6, a: 0 }); return ''; }
  if (c.c === 'study') {
    const R = TECH[c.k]; if (!R || tm.tech[c.k]) return 'Already known'; if (R.need && !tm.tech[R.need]) return `Needs ${TECH[R.need].n}`; if (tm.gold < R.cost) return 'Not enough coins'; tm.gold -= R.cost; tm.tech[c.k] = 1; S.ev.push({ e: 'learned', t, k: c.k }); return '';
  }
  if (c.c === 'pact') { // ask a rival to join your side
    const o = S.teams[c.who]; if (!o || o.wild || o.out) return 'They are out of the war'; if (!foe(S, t, c.who)) return 'Already allied'; if (S.battle) return 'Finish the battle first'; if (S.teams.some((q, i) => i !== t && !q.wild && !q.out && q.side === tm.side)) return 'One ally is the most you can have';
    if (!S.teams.some((q, i) => i !== t && i !== c.who && !q.wild && !q.out)) return 'Nobody would be left to fight'; if (S.time < (o.grudge || 0)) return 'They have not forgiven you yet'; if (owns(S, t).length * 2 < owns(S, c.who).length) return 'They want a stronger partner. Hold more villages.'; if (tm.gold < 60) return 'A pact needs a gift of 60 coins';
    tm.gold -= 60; o.gold += 60; o.side = tm.side; for (const u of S.units) if (u.g >= 0 && u.g < 100 && S.vil[u.g].o !== u.t && !foe(S, u.t, S.vil[u.g].o)) u.g = -1; S.ev.push({ e: 'pact', t, who: c.who }); return '';
  }
  if (c.c === 'break') { const o = S.teams[c.who]; if (!o || c.who === t || foe(S, t, c.who)) return 'No pact to break'; if (S.battle) return 'Finish the battle first'; o.side = c.who; o.join = null; o.grudge = S.time + 150; S.ev.push({ e: 'break', t, who: c.who }); return ''; }
  if (c.c === 'join') { const o = S.teams[c.who]; if (!o || c.who === t || o.wild || foe(S, t, c.who)) return 'Only an ally marches with you'; o.join = c.on ? t : null; S.ev.push({ e: 'join', t, who: c.who, on: c.on }); return ''; }
  if (c.c === 'launch') {
    if (!foe(S, v.o, t)) return 'That village is on your side'; // gather the chosen garrisons and march to one side of the settlement
    const me = capOf(S, t); if (!me) return 'Captain is down'; const p = plan(S, v.i).find(p => p.side === c.side); if (!p || !p.ok) return 'That side is blocked';
    let left = lead(S, t) - squad(S, t).length; for (const k in c.from) { const g = at(S, t, +k), n = Math.min(c.from[k], g.length, left); left -= n; g.slice(g.length - n).forEach(u => u.g = -1); }
    if (squad(S, t).length < 1) return 'Pick some troops first'; S.march = { v: v.i, side: c.side, path: p.path, i: 0 }; S.goal = v.i; tm.stance = LINE; tm.hold = null; S.ev.push({ e: 'launch', t, v: v.i, n: squad(S, t).length }); return '';
  }
  if (c.c === 'rally') { // the commander's call: harder, faster, and a second wind
    const me = capOf(S, t); if (!me) return 'Captain is down'; if (tm.call > 0) return `Rally is ready in ${Math.ceil(tm.call)}s`; tm.rally = 10; tm.call = 55; for (const u of S.units) if (u.t === t && u.g < 0 && Math.hypot(u.x - me.x, u.y - me.y) < 14) u.hp = Math.min(u.mx, u.hp + u.mx * .25); S.ev.push({ e: 'rally', t, x: me.x, y: me.y }); return '';
  }
  if (c.c === 'hold') { const me = capOf(S, t); if (!me) return 'Captain is down'; if (S.duel) return 'The armies are watching the duel'; if (tm.hold) tm.hold = null; else { if (!squad(S, t).length) return 'No troops with you'; tm.hold = { ax: me.x, ay: me.y, af: tm.af }; if (tm.stance === 2) tm.stance = LINE; } S.ev.push({ e: 'hold', t, on: !!tm.hold }); return ''; }
  if (c.c === 'duel') { // leader against leader, winner takes everything
    const me = capOf(S, t); if (!me) return 'Captain is down'; if (S.duel) return 'You are already fighting'; const o = rivalNear(S, t); if (!o) return 'No enemy leader close enough'; if (o.hp < o.mx * .4) return `${COMMANDERS[S.teams[o.t].cmd].n} is too hurt to accept`;
    S.duel = { a: t, b: o.t, x: (me.x + o.x) / 2, y: (me.y + o.y) / 2, t: 0 }; for (const c of [me, o]) { const q = S.teams[c.t]; q.hold ||= { ax: q.ax, ay: q.ay, af: q.af }; q.stance = LINE; q.rally = 0; } S.march = null; S.ev.push({ e: 'duel', t, who: o.t }); return '';
  }
  if (c.c === 'command') { S.march = null; return ''; }
  if (c.c === 'retreat') { if (S.battle) resolve(S, 'withdrew'); return ''; }
  if (c.c === 'atk' || c.c === 'arm') { if (tm[c.c] > 3) return 'Top level'; if (tm.gold < forge(tm[c.c])) return 'Not enough coins'; tm.gold -= forge(tm[c.c]); tm[c.c]++; S.ev.push({ e: 'forge', t, w: c.c }); return ''; }
  return '';
}

const rivalNear = (S, t) => { const me = capOf(S, t); return me ? S.units.filter(u => u.k === 3 && u.t !== t && foe(S, u.t, t) && Math.hypot(u.x - me.x, u.y - me.y) < 16).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] : null; };
const known = (S, i) => S.seen[i] != null && S.time - S.seen[i] < 75, defenders = (S, v) => S.units.filter(u => u.t === v.o && (u.g === v.i || Math.hypot(u.x - v.x, u.y - v.y) < 8));

const nearest = (S, x, y, t) => owns(S, t).reduce((a, v) => { const d = Math.hypot(v.x - x, v.y - y); return !a || d < a[1] ? [v, d] : a; }, null)?.[0];
function revive(S, t) { // back on the spot, squad doubled
  const tm = S.teams[t], q = squad(S, t), x = tm.ax, y = tm.ay; let c = capOf(S, t); if (!c) { c = captain(S, t, { x, y }); c.x = c.px = x; c.y = c.py = y; } c.hp = c.mx;
  (q.length > 2 ? q.map(u => u.k === 4 || u.k === 5 ? 0 : u.k) : [0, 0, 1, 0, 1, 0]).forEach((k, i) => { const u = spawn(S, t, k, x + Math.cos(i * 2.4) * .3 * Math.sqrt(i + 1), y + Math.sin(i * 2.4) * .3 * Math.sqrt(i + 1)); if (solid(S.map[tileOf(u.x, u.y)])) { u.x = u.px = x; u.y = u.py = y; } });
  q.forEach(u => u.hp = u.mx); S.lost = 0; S.winner = -1; S.revives++;
}
const revived = S => { const n = squad(S, 0).length; return n > 2 ? n * 2 : n + 6; };
function regroup(S, t) { // free: captain wakes in the closest village, half the squad is gone
  const v = nearest(S, S.teams[t].ax, S.teams[t].ay, t); if (!v) return false; if (t === 0 && S.battle) resolve(S, 'lost'); const q = squad(S, t), gone = new Set(q.filter((u, i) => i % 2).map(u => u.id)); S.units = S.units.filter(u => !gone.has(u.id)); captain(S, t, v); return true;
}

function marching(S, me, I) { // the captain leads the army to the chosen side by himself
  const m = S.march, foe = !m.flee && me.foe && me.fd < 9.5 && !(me.foe.gd && me.foe.g !== m.v && me.fd > 4); while (m.i < m.path.length - 1 && Math.hypot((m.path[m.i] % N + .5) * T - me.x, ((m.path[m.i] / N | 0) + .5) * T - me.y) < 1.5) m.i++;
  if (I.hold) return { ...I, x: 0, y: 0 }; // nobody marches while you look at the map
  const n = m.path[m.i], x = (n % N + .5) * T - me.x, y = ((n / N | 0) + .5) * T - me.y, l = Math.hypot(x, y) || 1; let far = 0, all = 0; for (const u of S.units) if (!u.t && u.g < 0 && u.k !== 3) { all++; if (Math.hypot(u.x - me.x, u.y - me.y) > 7) far++; }
  const end = m.i === m.path.length - 1 && l < 1.6, wait = !m.flee && far / (all || 1) > .15; if (I.x || I.y) { S.march = null; if (!m.flee) S.ev.push({ e: 'taken over', t: 0, v: m.v }); return { ...I }; } if (foe || end && !wait) { S.march = null; if (!m.flee) { S.ev.push({ e: foe && !end ? 'contact' : 'arrived', t: 0, v: m.v }); engage(S, m.v); } return { ...I }; }
  const k = end ? 0 : wait ? .3 : 1; return { cmds: I.cmds, stance: null, x: x / l * k, y: y / l * k };
}
export { rivalNear, FORMS, STAKE, order, known, defenders, nearest, revive, revived, regroup, marching };
