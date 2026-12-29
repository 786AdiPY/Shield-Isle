/* Shield Isles. Army Controller: every order a side can give, marching, scouting, captain recovery. */
import { N, T, SQUAD, LINE, KIND, solid, tileOf, plan } from './world.js';
import { stance, engage, resolve } from './battle.js';
import { spawn, captain, capOf, men, at, squad, owns, room, total, queued, upCost, forge, step } from './state.js';

/* Orders, the same set for people and bots. Returns '' or the reason it can't happen. */
function order(S, t, c) {
  const tm = S.teams[t], v = S.vil[c.v], mine = v && v.o === t;
  if (c.c === 'train') { // five at once are cheaper
    if (!mine) return 'Not your village'; const list = c.k === 5 ? [0, 0, 0, 1, 1] : [c.k], cost = c.k === 5 ? 60 : KIND[c.k].cost;
    if (tm.gold < cost) return 'Not enough coins'; if (men(S, t).length + queued(S, t) + list.length > total(S, t)) return 'Army is full. Take more villages.'; if (at(S, t, v.i).length + v.q.length + list.length > room(v)) return 'Village is full. Take troops or upgrade it.';
    tm.gold -= cost; v.q.push(...list); return '';
  }
  if (c.c === 'take') { if (!capOf(S, t)) return 'Captain is down'; const g = at(S, t, c.v), n = Math.min(c.n || 99, g.length, SQUAD - squad(S, t).length); if (!g.length) return 'No troops stationed here'; if (n < 1) return 'Your squad is full'; g.slice(-n).forEach(u => u.g = -1); S.ev.push({ e: 'move', t, n, to: -1 }); return ''; }
  if (c.c === 'send') { // station at your village, or charge at someone else's
    const q = squad(S, t).sort((a, b) => a.k - b.k || a.id - b.id); let n = Math.min(c.n, q.length); if (!q.length) return 'No troops with your captain'; if (mine) n = Math.min(n, room(v) - at(S, t, v.i).length); if (n < 1) return 'Village is full';
    const step = q.length / n; for (let i = 0; i < n; i++) q[Math.floor(i * step)].g = v.i; S.ev.push({ e: 'move', t, n, to: v.i }); return '';
  }
  if (c.c === 'up') { if (!mine) return 'Not your village'; if (v[c.w] > 2) return 'Top level'; if (tm.gold < upCost(v, c.w)) return 'Not enough coins'; tm.gold -= upCost(v, c.w); v[c.w]++; S.ev.push({ e: 'up', t, v: v.i, w: c.w }); return ''; }
  if (c.c === 'scout') { if (S.scouts.some(s => s.v === v.i)) return 'Scout is on the way'; if (tm.gold < 10) return 'A scout costs 10 coins'; const h = nearest(S, v.x, v.y, t) || capOf(S, t); if (!h) return 'No one to send'; tm.gold -= 10; S.scouts.push({ v: v.i, x: h.x, y: h.y + 2.6, px: h.x, py: h.y + 2.6, a: 0 }); return ''; }
  if (c.c === 'launch') { // gather the chosen garrisons and march to one side of the settlement
    const me = capOf(S, t); if (!me) return 'Captain is down'; const p = plan(S, v.i).find(p => p.side === c.side); if (!p || !p.ok) return 'That side is blocked';
    let left = SQUAD - squad(S, t).length; for (const k in c.from) { const g = at(S, t, +k), n = Math.min(c.from[k], g.length, left); left -= n; g.slice(g.length - n).forEach(u => u.g = -1); }
    if (squad(S, t).length < 1) return 'Pick some troops first'; S.march = { v: v.i, side: c.side, path: p.path, i: 0 }; S.goal = v.i; tm.stance = LINE; S.ev.push({ e: 'launch', t, v: v.i, n: squad(S, t).length }); return '';
  }
  if (c.c === 'command') { S.march = null; return ''; }
  if (c.c === 'retreat') { if (S.battle) resolve(S, 'withdrew'); return ''; }
  if (c.c === 'atk' || c.c === 'arm') { if (tm[c.c] > 3) return 'Top level'; if (tm.gold < forge(tm[c.c])) return 'Not enough coins'; tm.gold -= forge(tm[c.c]); tm[c.c]++; S.ev.push({ e: 'forge', t, w: c.c }); return ''; }
  return '';
}

const known = (S, i) => S.seen[i] != null && S.time - S.seen[i] < 75, defenders = (S, v) => S.units.filter(u => u.t === v.o && (u.g === v.i || Math.hypot(u.x - v.x, u.y - v.y) < 8));

const nearest = (S, x, y, t) => owns(S, t).reduce((a, v) => { const d = Math.hypot(v.x - x, v.y - y); return !a || d < a[1] ? [v, d] : a; }, null)?.[0];
function revive(S, t) { // back on the spot, squad doubled
  const tm = S.teams[t], q = squad(S, t), x = tm.ax, y = tm.ay; let c = capOf(S, t); if (!c) { c = captain(S, t, { x, y }); c.x = c.px = x; c.y = c.py = y; } c.hp = c.mx;
  (q.length > 2 ? q.map(u => u.k) : [0, 0, 1, 0, 1, 0]).forEach((k, i) => { const u = spawn(S, t, k, x + Math.cos(i * 2.4) * .3 * Math.sqrt(i + 1), y + Math.sin(i * 2.4) * .3 * Math.sqrt(i + 1)); if (solid(S.map[tileOf(u.x, u.y)])) { u.x = u.px = x; u.y = u.py = y; } });
  q.forEach(u => u.hp = u.mx); S.lost = 0; S.winner = -1; S.revives++;
}
const revived = S => { const n = squad(S, 0).length; return n > 2 ? n * 2 : n + 6; };
function regroup(S, t) { // free: captain wakes in the closest village, half the squad is gone
  const v = nearest(S, S.teams[t].ax, S.teams[t].ay, t); if (!v) return false; if (t === 0 && S.battle) resolve(S, 'lost'); const q = squad(S, t), gone = new Set(q.filter((u, i) => i % 2).map(u => u.id)); S.units = S.units.filter(u => !gone.has(u.id)); captain(S, t, v); return true;
}

function marching(S, me, I) { // the captain leads the army to the chosen side by himself
  const m = S.march, foe = !m.flee && me.foe && me.fd < 9.5; while (m.i < m.path.length - 1 && Math.hypot((m.path[m.i] % N + .5) * T - me.x, ((m.path[m.i] / N | 0) + .5) * T - me.y) < 1.5) m.i++;
  const n = m.path[m.i], x = (n % N + .5) * T - me.x, y = ((n / N | 0) + .5) * T - me.y, l = Math.hypot(x, y) || 1; let far = 0, all = 0; for (const u of S.units) if (!u.t && u.g < 0 && u.k < 3) { all++; if (Math.hypot(u.x - me.x, u.y - me.y) > 7) far++; }
  const end = m.i === m.path.length - 1 && l < 1.6, wait = !m.flee && far / (all || 1) > .15; if (foe || end && !wait || I.x || I.y) { S.march = null; if (!m.flee) { S.ev.push({ e: foe && !end ? 'contact' : 'arrived', t: 0, v: m.v }); engage(S, m.v); } return { ...I }; }
  const k = end ? 0 : wait ? .3 : 1; return { cmds: I.cmds, stance: null, x: x / l * k, y: y / l * k };
}
export { order, known, defenders, nearest, revive, revived, regroup, marching };
