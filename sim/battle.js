/* Shield Isles. Battle Engine: formations, movement, blows, missiles, and the battlefield cut out of the world. */
import { WALL, height, RIVER, N, T, W, DT, WOOD, LINE, SHIELD, CHARGE, VOLLEY, KIND, solid, rng, land, tileOf, steer, trail, clearPath } from './world.js';
import { EMPIRES, COMMANDERS, perk } from './empires.js';
import { defenders, nearest } from './army.js';
import { sky } from './sky.js';
import { zone, fort, collide, head, sight, parted, below, postAt, yardAt, barred, batter, gateAt, perched } from './fort.js';
import { going, reach, bot, foe as enemy, post, capOf, at, squad, lv, step } from './state.js';

const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-m, Math.min(m, d)); };
const stance = (S, u) => u.g < 0 ? S.teams[u.t].stance : u.g >= 100 && post(S, u.g).form === 'wall' && u.k < 2 ? SHIELD : enemy(S, post(S, u.g).o, u.t) && Math.hypot(post(S, u.g).x - u.x, post(S, u.g).y - u.y) < 12 ? CHARGE : LINE;
function hurt(S, u, dmg, from, x, y, shot) {
  // Men around a leader take the blows for him, and nobody interferes with a duel
  if (u.hp <= 0) return; if (u.k === 3) { const D = S.duel; if (D && (u.t === D.a || u.t === D.b)) { if (!D.blow) return; } else { let near = 0; for (const o of S.units) if (o.t === u.t && o !== u && Math.hypot(o.x - u.x, o.y - u.y) < 3.6) near++; if (near > 1) dmg *= near > 3 ? .3 : .5; } }
  if (!u.t && from && !S.demo && !S.arena) dmg *= u.k === 3 ? bot(S).leader ?? .6 : bot(S).soft; if (S.god && !u.t) { u.hurt = 0; S.ev.push({ e: 'block', x: u.x, y: u.y, t: 0 }); return; } const tm = S.teams[u.t], st = stance(S, u), dx = x - u.x, dy = y - u.y, l = Math.hypot(dx, dy) || 1, ringed = u.g < 0 && tm.form === 'circle' && st !== SHIELD && !tm.wild, front = ringed || (Math.cos(u.a) * dx + Math.sin(u.a) * dy) / l > .25 || u.g >= 100 && post(S, u.g).form === 'square'; if (ringed) dmg *= .88; let block = false;
  if (front && KIND[u.k].shield) { if (st === SHIELD) { dmg *= (shot ? .1 : .34) * perk(tm, 'block'); block = true; } else if (st === LINE) { dmg *= shot ? .55 : .78; block = shot; } }
  if (u.g >= 0 && post(S, u.g).o === u.t) dmg *= (1 - (post(S, u.g).camp ? .15 : .11) * post(S, u.g).w - (post(S, u.g).ft?.tower ? .08 : 0)) * (post(S, u.g).form === 'square' ? .6 : 1); // walls and camp stakes help the men behind them
  if (S.vil[u.g]?.hill && post(S, u.g).o === u.t && height(x, y) < height(u.x, u.y) - 1) dmg *= .7; // fighting uphill
  if (u.k === 5 && shot) dmg *= .55; if (shot && (u.h || 0) > 1.5) dmg *= .65; // behind the stakes on a wall
  dmg *= (1 - .1 * tm.arm) * perk(tm, 'armor') * (u.g >= 0 || tm.hold ? perk(tm, 'stand') : 1); u.hp -= dmg; u.hurt = 0; S.ev.push({ e: block ? 'block' : 'hit', x: u.x, y: u.y, t: u.t });
  if (u.hp <= 0) {
    const o = S.teams[from]; o.kills++; tm.lostN++; if (u.g < 0) cheer(tm, -3.5); cheer(o, 1.5); o.gold += [3, 3, 3, 25, 12, 20, 8, 9][u.k]; S.ev.push({ e: 'die', x: u.x, y: u.y, t: u.t, k: u.k, a: u.a, fx: -dx / l, fy: -dy / l, by: from });
    if (u.k === 3) { tm.ax = u.x; tm.ay = u.y; tm.stance = LINE; tm.hold = null; (S.fallen ||= []).push([u.t, from === u.t ? S.teams.length - 1 : from]); }
  }
}
// Closest enemy for everyone, once per step
function aim(S) {
  const units = S.units, F = S.teams.map(tm => tm.focus ? units.find(u => u.id === tm.focus && u.hp > 0) : null);
  const all = S.teams.map((_, t) => units.filter(e => enemy(S, e.t, t))); for (const u of units) { let b = null, bd = u.k === 4 ? 300 : 196; const uh = u.h || 0; for (const e of all[u.t]) { const dx = e.x - u.x, dy = e.y - u.y, dh = (e.h || 0) - uh, d = dx * dx + dy * dy + dh * dh * 2; if (d < bd) { bd = d; b = e; } } u.foe = b; u.fd = Math.sqrt(bd); const o = u.g < 0 && F[u.t]; if (o && u.k !== 3) { const d = Math.hypot(o.x - u.x, o.y - u.y); if (d < 20 && !(u.fd < 1.6 && b !== o)) { u.foe = o; u.fd = d; } } }
}
/* Camp formations. Returns [ahead, aside, turn] for each soldier in the order given. */
function layout(form, l) {
  const out = l.map(() => [0, 0, 0]), pick = f => l.map((u, i) => f(u) ? i : -1).filter(i => i >= 0), rows = (ids, per, gap, from, deep) => ids.forEach((id, n) => { const r = n / per | 0, w = Math.min(per, ids.length - r * per); out[id] = [from - r * deep, (n % per - (w - 1) / 2) * gap, 0]; });
  const front = pick(u => u.k < 2), big = pick(u => u.k === 5), far = pick(u => u.k === 2 || u.k === 6), horse = pick(u => u.k === 7), cat = pick(u => u.k === 4);
  if (form === 'square') { const ids = [...front, ...big], n = ids.length, s = Math.max(1.5, n * .24); ids.forEach((id, i) => { const p = i / Math.max(1, n) * 4, e = p | 0, q = (p - e) * 2 - 1 + (n < 5 ? 1 : 0) * 0; out[id] = [[s, q * s, 0], [-q * s, s, Math.PI / 2], [-s, -q * s, Math.PI], [q * s, -s, -Math.PI / 2]][e]; }); far.forEach((id, i) => { const a = i * 2.4, r = .35 * Math.sqrt(i + .6); out[id] = [Math.cos(a) * r, Math.sin(a) * r, a]; }); cat.forEach((id, i) => out[id] = [0, (i - (cat.length - 1) / 2) * 1.8, 0]); horse.forEach((id, i) => { const a = i * 1.57 + .78, r = s + 1.6; out[id] = [Math.cos(a) * r, Math.sin(a) * r, a]; }); return out; }
  const wall = form === 'wall', per = wall ? 9 : 8; horse.forEach((id, i) => out[id] = [.6 - (i >> 1) * 1.9, (i % 2 ? 1 : -1) * 5.7, 0]); rows(front, per, wall ? .82 : 1.15, 1.9, .95); const deep = Math.ceil(front.length / per) * .95; rows(big, 3, 2, wall ? 1.2 - deep : 3.4, 2); rows(far, 9, 1.05, 1.2 - deep - (wall && big.length ? 1.6 : 0), 1); rows(cat, 3, 2.3, -.8 - deep - Math.ceil(far.length / 9), 2); return out;
}
const still = new WeakMap(); // who has come to rest, and where his place was
const WALLA = [.4, 1.17, 1.97, 2.74, 3.54, 4.31, 5.11, 5.88, .7, 2.3, 3.8, 5.4]; // where archers stand along a castle wall, clear of the gates
function move(S) {
  const { teams, map, units } = S;
  // Where each soldier belongs: a place in the squad, or a post at a village
  const roomy = (x, y) => x > .5 && y > .5 && x < W - .5 && y < W - .5 && !solid(map[tileOf(x, y)]) && !solid(map[tileOf(x + .38, y)]) && !solid(map[tileOf(x - .38, y)]) && !solid(map[tileOf(x, y + .38)]) && !solid(map[tileOf(x, y - .38)]);
  /* A squad whose leader is up on a wall or in a house waits in the yard below him */
  const pillar = teams.map((tm, t) => { const me = capOf(S, t); return me && !me.sea && !tm.hold ? below(S, me.x, me.y, me.h || 0) : null; });
  /* Places that fall into a house, a rock or the water move to free ground beside the others, one for each man. (Sending them all to one point made them shove each other forever.) */
  const settle = (list, ox, oy) => { const bad = list.filter(u => { const g = goals.get(u.id); return g && !(roomy(g[0], g[1]) && clearPath(map, ox, oy, g[0], g[1])); }); if (!bad.length) return; const taken = [[ox, oy]]; for (const u of list) if (!bad.includes(u)) taken.push(goals.get(u.id)); const spots = [];
    for (let r = 1.1; r < 9 && spots.length < bad.length; r += .95) { const k = Math.ceil(6.283 * r / .95); for (let i = 0; i < k && spots.length < bad.length; i++) { const a = i / k * 6.283, x = ox + Math.cos(a) * r, y = oy + Math.sin(a) * r; if (roomy(x, y) && !taken.some(t => Math.abs(t[0] - x) < .82 && Math.abs(t[1] - y) < .82) && clearPath(map, ox, oy, x, y)) { spots.push([x, y]); taken.push([x, y]); } } }
    bad.forEach((u, i) => { const g = goals.get(u.id), p = spots[i] || [ox, oy]; goals.set(u.id, [p[0], p[1], g[2]]); }); };
  const goals = new Map();
  teams.forEach((T0, t) => {
    if (T0.wild) return; const down = pillar[t], tm = T0.hold ? { ...T0, ...T0.hold } : down ? { ...T0, ax: down[0], ay: down[1] } : T0, manned = station(S, t, goals), own = units.filter(u => u.t === t && u.g < 0 && u.k !== 3 && !manned.has(u.id)), q = own.filter(u => u.k < 3 || u.k === 6).sort((a, b) => a.k - b.k || a.id - b.id), cols = q.length > 20 ? 7 : q.length > 14 ? 6 : q.length > 5 ? 5 : 3, gap = tm.stance === SHIELD ? .88 : 1.15, cf = Math.cos((tm.hold || tm).af), sf = Math.sin((tm.hold || tm).af), mid = cols >> 1;
    const put = (u, ah, sd, a = 0) => { const x = tm.ax + cf * ah - sf * sd, y = tm.ay + sf * ah + cf * sd; goals.set(u.id, [x, y, tm.af + a]); }, shape = tm.stance === SHIELD || !q.length ? 'line' : tm.form;
    if (shape === 'wedge') { let i = 0; for (let r = 0; i < q.length; r++) for (let j = 0; j <= r && i < q.length; j++) { const ah = 2.7 - r * .98, sd = (j - r / 2) * 1.12; if (Math.abs(ah) < .6 && Math.abs(sd) < .6) continue; put(q[i++], ah, sd); } } // a spearhead with the leader in the middle
    else if (shape === 'circle') { const out = q.filter(u => u.k < 2), inn = q.filter(u => u.k > 1), R = Math.max(2.3, out.length * 1.02 / 6.283); out.forEach((u, i) => { const a = i / out.length * 6.283; put(u, Math.cos(a) * R, Math.sin(a) * R, a); }); inn.forEach((u, i) => { const a = i / inn.length * 6.283 + .3, r = out.length ? Math.max(1.15, R - 1.15) : Math.max(1.6, inn.length / 6.283); put(u, Math.cos(a) * r, Math.sin(a) * r, a); }); }
    else for (let i = 0, slot = 0; i < q.length;) { const row = slot / cols | 0, col = slot % cols; slot++; if (row === 1 && col === mid) continue; const last = Math.min(cols, q.length - i + col), off = row ? col - mid : col - (last - 1) / 2, ah = (1 - row) * gap * 1.02, sd = off * gap; const x = tm.ax + cf * ah - sf * sd, y = tm.ay + sf * ah + cf * sd; goals.set(q[i++].id, [x, y, tm.af]); }
    // Cavalry rides on both wings
    own.filter(u => u.k === 7).forEach((u, i) => { const n = i >> 1, ah = .5 - (n % 2) * 1.9, sd = (i % 2 ? 1 : -1) * (Math.min(cols, Math.max(3, q.length)) / 2 * gap + 1.2 + (n >> 1) * 1.3); const x = tm.ax + cf * ah - sf * sd, y = tm.ay + sf * ah + cf * sd; goals.set(u.id, [x, y, tm.af]); });
    // Giants lead the line, catapults roll behind it
    const rows = Math.ceil((q.length + 1) / cols); for (const [k, ah, w] of [[5, q.length ? gap + 1.7 : 1.7, 1.9], [4, (1 - rows) * gap - .9, 2.1]]) { const l = own.filter(u => u.k === k); l.forEach((u, i) => { const sd = k === 4 ? [-3.1, 3.1, 0][i % 3] : (i - (l.length - 1) / 2) * w; const x = tm.ax + cf * ah - sf * sd, y = tm.ay + sf * ah + cf * sd; goals.set(u.id, [x, y, tm.af]); }); }
    settle(own, tm.ax, tm.ay);
  });
  const posts = {}; for (const u of units) if (u.g >= 0) (posts[u.t + '.' + u.g] ||= []).push(u);
  for (const k in posts) { const c = post(S, +k.split('.')[1]); if (!c.camp || c.form === 'ring' || !c.form) continue; const at = layout(c.form, posts[k]), cf = Math.cos(c.face), sf = Math.sin(c.face); posts[k].forEach((u, i) => { const [ah, sd, a] = at[i]; goals.set(u.id, [c.x + cf * ah - sf * sd, c.y + sf * ah + cf * sd, c.face + a]); }); settle(posts[k], c.x, c.y); delete posts[k]; }
  for (const k in posts) {
    const l = posts[k].sort((a, b) => (a.k === 4) - (b.k === 4) || a.id - b.id), v = post(S, l[0].g), own = !v.camp && v.o === l[0].t, wall = own && v.l > 3 && v.w > 1 ? l.filter(u => u.k === 2) : [], cats = l.filter(u => u.k === 4), rest = l.filter(u => u.k !== 4 && !wall.includes(u));
    if (fort(v)) { // archers and mages of the garrison take the towers and walls, the others line the yard
      let p = 0, y = 0; for (const u of l.filter(u => own && (u.k === 2 || u.k === 6))) { const q = postAt(v, p); if (q) { p++; goals.set(u.id, q); } } const left = l.filter(u => !goals.has(u.id)); left.forEach(u => goals.set(u.id, yardAt(v, y++))); continue; }
    const set = (u, a, r) => { let x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r; if (solid(map[tileOf(x, y)])) { x = v.x + Math.cos(a) * 2.7; y = v.y + Math.sin(a) * 2.7; if (solid(map[tileOf(x, y)])) { x = v.x; y = v.y + 2.6; } } goals.set(u.id, [x, y, a]); };
    wall.forEach((u, i) => set(u, WALLA[i % 12] + (i / 12 | 0) * .1, 4.25)); cats.forEach((u, i) => set(u, (own ? [1.95, 5.05, .34, 3.5] : [0, 1.57, 3.14, 4.71])[i % 4] + (i / 4 | 0) * .4, v.camp ? 1.1 : own ? 5.8 : 3.9));
    rest.forEach((u, i) => { const ring = i < 10 ? 0 : i < 22 ? 1 : 2, n = [Math.min(10, rest.length), Math.min(12, rest.length - 10), rest.length - 22][ring]; set(u, (i - [0, 10, 22][ring]) / n * 6.283 + .4 + ring * .3, v.camp && rest.length < 7 ? 2.2 : [2.7, 3.7, 5.6][ring]); });
  }
  for (const u of units) {
    if (u.k === 3) continue; const G = goals.get(u.id); if (!G) continue; let R = still.get(u); if (!R) still.set(u, R = { x: 0, y: 0, t: 0, on: 0 }); if (Math.hypot(G[0] - R.x, G[1] - R.y) > .3) { R.x = G[0]; R.y = G[1]; R.on = R.t = 0; } const tq = teams[u.t], back = u.g < 0 && tq.back > 0, foc = u.g < 0 && tq.focus && u.foe?.id === tq.focus; const [gx, gy, ga, gh = 0] = G, st = stance(S, u), d = Math.hypot(gx - u.x, gy - u.y) + Math.max(0, Math.abs((u.h || 0) - gh) - .5) * 2, foe = u.foe, fd = u.fd; let dx = 0, dy = 0, sp = 0, face = ga;
    const ride = u.k === 7, range = back ? 0 : foc && st !== SHIELD ? 20 : u.g < 0 ? st === CHARGE ? ride ? 17 : 13 : ride && st === LINE ? 5.5 : 2.8 : S.battle && u.hurt < 5 ? 15 : 7, leash = foc && st !== SHIELD ? 20 : u.g < 0 ? st === CHARGE ? ride ? 20 : 15 : ride ? 6.5 : 3.5 : post(S, u.g).o === u.t ? S.battle && u.hurt < 5 ? 14 : 8 : 99, hunt = foe && (u.k < 2 || u.k === 5 || ride) && !truce(S, u) && fd < range && d < leash && (st === CHARGE || st === LINE);
    if (hunt) { if (fd > KIND[u.k].reach * .8 || parted(S, u, foe)) { [dx, dy] = sight(S, u, foe.x, foe.y, foe.h || 0) ? [(foe.x - u.x) / fd, (foe.y - u.y) / fd] : head(S, u, foe.x, foe.y, foe.h || 0); sp = st === CHARGE ? ride ? 9.2 : 6.3 : ride ? foc ? 8.4 : 6.4 : foc ? 5.8 : 3.8; } face = Math.atan2(foe.y - u.y, foe.x - u.x); u.ch = st === CHARGE && sp ? u.ch + DT : 0; }
    else { u.ch = 0; if (d < .15) R.on = 1; else if (d > (R.t > .7 ? 3 : .6) && R.on) { R.on = 0; R.t = 0; } if (d > .12 && !R.on) { [dx, dy] = d > .9 && !sight(S, u, gx, gy, gh) ? head(S, u, gx, gy, gh) : [(gx - u.x) / d, (gy - u.y) / d]; sp = Math.min(back ? ride ? 10 : 8 : d > 2.5 ? ride ? 8.2 : 6.2 : 5.4, d * 6); if (d > 2.5) face = Math.atan2(dy, dx); } if (sp && u.g < 0 && barred(S, u)) sp = Math.min(sp, 1.5); if (foe && fd < (u.g < 0 ? 2.4 : 9) && st !== SHIELD && d < 2.5) face = Math.atan2(foe.y - u.y, foe.x - u.x); }
    const gr = map[tileOf(u.x, u.y)]; if (gr === WOOD) sp *= ride ? .6 : .8; else if (gr === RIVER) sp *= .62; if (u.k === 4) sp = Math.min(4.3, sp); if (u.k === 5) sp = Math.min(5.2, sp); if (u.g < 0 && tq.form === 'wedge' && st === CHARGE) sp *= 1.08; if (u.g < 0) sp *= sky(S).walk * perk(teams[u.t], 'speed') * (teams[u.t].rally > 0 ? 1.15 : 1) * (teams[u.t].pace || 1); if (sp > .4 && !hunt) { const w = going(u); R.t = Math.hypot(w[0], w[1]) / DT < sp * .3 ? R.t + DT : Math.max(0, R.t - DT); if (R.t > .7 && d < 2.6) R.on = 1; } /* pushing against something and getting nowhere: this is close enough, stand */ u.x += dx * sp * DT; u.y += dy * sp * DT; u.v = sp; u.a = turn(u.a, face, 11 * DT);
  }

}
/* Manning the walls: archers, mages and spears of the squad climb up, the swords bar the way in. Ends when the leader leaves or calls them. */
function station(S, t, goals) {
  const tm = S.teams[t], got = new Set(); if (tm.man == null) return got; const v = S.vil[tm.man], me = capOf(S, t), F = fort(v); if (!F || !me || me.sea || enemy(S, v.o, t) || Math.hypot(me.x - v.x, me.y - v.y) > 16) { tm.man = null; return got; }
  let p = S.units.filter(u => u.g === v.i && u.t === v.o && (u.k === 2 || u.k === 6)).length, y = 0; const l = S.units.filter(u => u.t === t && u.g < 0 && u.k !== 3 && !u.sea).sort((a, b) => [2, 1, 0, 9, 4, 5, 3, 6][a.k] - [2, 1, 0, 9, 4, 5, 3, 6][b.k] || a.id - b.id); for (const u of l) { const q = u.k === 1 || u.k === 2 || u.k === 6 ? postAt(v, p) : null; if (q) p++; goals.set(u.id, q || yardAt(v, y++)); got.add(u.id); } return got;
}
/* While two leaders duel, both armies stand and watch */
const truce = (S, u) => S.duel && u.k !== 3 && (u.t === S.duel.a || u.t === S.duel.b);
function duel(S) {
  const D = S.duel, a = capOf(S, D.a), b = capOf(S, D.b); if (!a || !b) { S.duel = null; return; } D.t += DT; a.foe = b; b.foe = a; a.fd = b.fd = Math.hypot(a.x - b.x, a.y - b.y);
  const ran = [a, b].find(c => Math.hypot(c.x - D.x, c.y - D.y) > 15); if (ran) { for (const c of [a, b]) S.teams[c.t].hold = null; S.duel = null; S.ev.push({ e: 'fled', t: ran.t, who: ran === a ? b.t : a.t }); }
}
/* The leader's own swing: hits up to four in front of him, goes through half a shield, throws them back */
function strike(S, me) {
  const tm = S.teams[me.t], up = up0(tm); let n = 0; { const v = barred(S, me); if (v) batter(S, v, 40 * up, me.t); } me.hk = tm.human ? .55 : 1.1; me.sw = 1; me.kx += Math.cos(me.a) * 3; me.ky += Math.sin(me.a) * 3; S.ev.push({ e: 'strike', x: me.x + Math.cos(me.a), y: me.y + Math.sin(me.a), t: me.t });
  const l = S.units.filter(e => enemy(S, e.t, me.t) && e.hp > 0 && !(S.duel && e.k !== 3) && !parted(S, me, e)).map(e => [e, Math.hypot(e.x - me.x, e.y - me.y)]).filter(([e, d]) => d < 2.6 + (e.k > 3 && e.k !== 6 ? .6 : 0) && (Math.cos(me.a) * (e.x - me.x) + Math.sin(me.a) * (e.y - me.y)) / (d || 1) > .45).sort((a, b) => a[1] - b[1]);
  for (const [e, d] of l) { if (n++ > 3) break; if (S.duel) S.duel.blow = 1; hurt(S, e, 32 * up * (stance(S, e) === SHIELD && KIND[e.k].shield ? 1.7 : 1), me.t, me.x, me.y); if (e.k !== 4 && e.k !== 5) { e.kx += (e.x - me.x) / (d || 1) * 5; e.ky += (e.y - me.y) / (d || 1) * 5; } } if (S.duel) S.duel.blow = 0; return n;
}
function fight(S) {
  const { teams, map, units } = S;
  for (const u of units) {
    const tm = teams[u.t], K = KIND[u.k], st = stance(S, u); u.cd -= DT; u.hurt += DT; if (u.burn > 0) { u.burn -= DT; u.hp -= 5 * DT; if (u.hp <= 0) hurt(S, Object.assign(u, { hp: .01 }), 1, u.by ?? 0, u.x, u.y); } u.sw = Math.max(0, u.sw - DT * 4); if (u.cd > 0 || u.hp <= 0 || truce(S, u)) continue;
    const own = tm.manual && u.g < 0, am = tm.mark && u.g < 0 && st === VOLLEY && u.k !== 3 && u.k !== 5 && u.k !== 7 ? tm.mark : null, at = am && am[2] ? units.find(e => e.id === am[2] && e.hp > 0) : null, ax = at ? at.x : am ? am[0] : 0, ay = at ? at.y : am ? am[1] : 0, ad = am ? Math.hypot(ax - u.x, ay - u.y) : 0;
    if (am && ad < reach(S, u.t, u.k) && ad > (u.k === 4 ? 4 : 1.5) && (u.k > 1 || u.k === 1 && u.am > 0)) { // the leader points, everyone who can reach it shoots there
      if (rng(S) > .3) continue; /* not all in the same instant */ const K4 = u.k === 4, K6 = u.k === 6, fly = d => K4 ? d / 16 + .3 : K6 ? d / 15 + .15 : d / 21 + .15, lead = at ? fly(ad) / DT : 0, a = rng(S) * 6.28, q = Math.sqrt(rng(S)) * (K4 ? .5 : K6 ? .4 : at ? .55 : 1), x = ax + (at ? going(at)[0] * lead : 0) + Math.cos(a) * q, y = ay + (at ? going(at)[1] * lead : 0) + Math.sin(a) * q, W0 = sky(S); u.a = Math.atan2(y - u.y, x - u.x);
      S.shots.push({ h: u.h || 0, gh: at?.h || 0, x: u.x, y: u.y, gx: x, gy: y, p: 0, life: fly(Math.hypot(x - u.x, y - u.y)), t: u.t, k: u.k, dmg: (K4 ? KIND[4].dmg : K6 ? KIND[6].dmg * W0.fire * perk(tm, 'fire') : u.k === 2 ? 14.5 * W0.bow * perk(tm, 'bow') : 18) * up0(tm) * (own ? 1.45 : 1) }); // a called volley hits harder than shooting at will if (u.k < 2) u.am--;
      u.cd = (K4 ? KIND[4].rate * perk(tm, 'reload') : K6 ? KIND[6].rate : u.k === 2 ? 1.5 * perk(tm, 'draw') : 2) * (.9 + rng(S) * .2); u.sw = 1; S.ev.push({ e: K4 ? 'fling' : K6 ? 'cast' : 'shot', x: u.x, y: u.y, t: u.t }); continue; }
    if (u.k !== 2 && u.k !== 4 && u.k !== 6 && !(u.foe && u.fd < 1.8 && !parted(S, u, u.foe))) { const v = barred(S, u); if (v) { batter(S, v, K.dmg * up0(tm), u.t); u.cd = K.rate * (.85 + rng(S) * .3); u.sw = 1; continue; } }
    if (own && !tm.focus && (u.k === 2 || u.k === 4 || u.k === 6) && !(u.foe && u.fd < 8)) continue; // loaded and waiting for the word
    if (u.k === 4) { siege(S, u, up0(tm)); continue; } if (u.k === 6) { cast(S, u, up0(tm)); continue; }
    const foe = u.foe; if (!foe || foe.hp <= 0) continue; if (S.duel && u.k === 3) S.duel.blow = 1; const fd = Math.hypot(foe.x - u.x, foe.y - u.y), up = up0(tm);
    if (fd <= K.reach + .25 && !parted(S, u, foe)) {
      let dmg = K.dmg * up * (st === SHIELD ? .7 : 1) * (u.k < 2 ? perk(tm, u.k ? 'spear' : 'sword') : 1) * (foe.k === 7 && u.k === 1 ? 1.9 : u.k === 7 && (foe.k === 2 || foe.k === 6 || foe.k === 4) ? 1.4 : 1); // spears stop horses, horses run down archers
      if (u.ch > .5 && u.k !== 3) { const dot = Math.cos(foe.a) * (u.x - foe.x) + Math.sin(foe.a) * (u.y - foe.y); if (foe.g >= 100 && post(S, foe.g).form === 'square' || foe.g < 0 && teams[foe.t].form === 'circle' && foe.k < 2 || dot > 0 && (stance(S, foe) === SHIELD || u.k === 7 && foe.k === 1)) { if (foe.k === 1) hurt(S, u, u.k === 7 ? 34 : 16, foe.t, foe.x, foe.y); } else { const cw = foe.g >= 100 && post(S, foe.g).o === foe.t ? post(S, foe.g).w : 0; dmg *= cw ? 1.3 : (u.k === 5 ? 1.6 : u.k === 7 ? 3.1 : 2.3) * perk(tm, 'charge') * (u.g < 0 && tm.form === 'wedge' ? 1.25 : 1); if (cw) hurt(S, u, 9 + 6 * cw, foe.t, foe.x, foe.y); /* running onto the stakes */ const kb = foe.k === 4 || foe.k === 5 ? 2 : u.k === 7 ? 10 : 7; foe.kx += (foe.x - u.x) / fd * kb; foe.ky += (foe.y - u.y) / fd * kb; } u.ch = 0; }
      hurt(S, foe, dmg, u.t, u.x, u.y); if (S.duel) S.duel.blow = 0; if (u.k === 5) { S.ev.push({ e: 'slam', x: foe.x, y: foe.y }); for (const e of units) if (e !== foe && enemy(S, e.t, u.t) && e.hp > 0 && Math.hypot(e.x - foe.x, e.y - foe.y) < 1.7) { hurt(S, e, dmg * .55, u.t, u.x, u.y); const d = Math.hypot(e.x - u.x, e.y - u.y) || 1; if (e.k !== 4 && e.k !== 5) { e.kx += (e.x - u.x) / d * 6; e.ky += (e.y - u.y) / d * 6; } } } u.cd = K.rate * (.85 + rng(S) * .3); u.sw = 1;
    } else if (u.k < 3 && fd > 2.5 && (u.k === 2 && st !== CHARGE || u.k === 2 && u.g >= 0 || st === VOLLEY && u.k === 1 && u.am > 0 && !own) && fd < (u.k === 2 ? sky(S).range * perk(tm, 'range') : 9.5)) {
      const pool = units.filter(e => enemy(S, e.t, u.t) && Math.abs(e.x - u.x) < fd + 2.5 && Math.hypot(e.x - u.x, e.y - u.y) < fd + 2.5), e = tm.focus && pool.find(o => o.id === tm.focus) || pool[rng(S) * pool.length | 0], d = Math.hypot(e.x - u.x, e.y - u.y);
      S.shots.push({ h: u.h || 0, gh: e.h || 0, x: u.x, y: u.y, gx: e.x + (rng(S) - .5) * 1.2, gy: e.y + (rng(S) - .5) * 1.2, p: 0, life: d / 15 + .15, t: u.t, k: u.k, dmg: (u.k === 2 ? 13 * sky(S).bow * perk(tm, 'bow') * (u.g >= 100 && post(S, u.g).form === 'line' ? 1.2 : 1) : 17) * up }); if (u.k !== 2) u.am--; u.cd = (u.k === 2 ? st === VOLLEY ? 1.5 : 2.3 : 2) * (.8 + rng(S) * .4) * (u.k === 2 ? perk(tm, 'draw') : 1); u.sw = 1; S.ev.push({ e: 'shot', x: u.x, y: u.y, t: u.t });
    }
  }
  for (const s of S.shots) if ((s.p += DT / s.life) >= 1) { if (s.k === 4) { crash(S, s); continue; } if (s.k === 6) { blaze(S, s); continue; } let hit = null, hd = .8; for (const u of units) if (enemy(S, u.t, s.t) && u.hp > 0 && Math.abs((u.h || 0) - (s.gh || 0)) < 1.7) { const d = Math.hypot(u.x - s.gx, u.y - s.gy); if (d < hd) { hd = d; hit = u; } } if (hit) hurt(S, hit, s.dmg * (map[tileOf(hit.x, hit.y)] === WOOD ? .5 : 1), s.t, s.x, s.y, true); }
  S.shots = S.shots.filter(s => s.p < 1); for (const u of units) { delete u.foe; delete u.fd; } S.units = S.units.filter(u => u.hp > 0);

}
const up0 = tm => (1 + .13 * tm.atk) * (tm.rally > 0 ? 1.3 : 1) * (tm.wild ? 1 : .79 + .3 * (tm.mor ?? 70) / 100); // morale 70 is an ordinary day
const cheer = (tm, n) => { if (!tm.wild) tm.mor = Math.max(0, Math.min(100, (tm.mor ?? 70) + n)); };
function cast(S, u, up) { // a fireball at the thickest bunch in reach
  const near = S.units.filter(e => enemy(S, e.t, u.t) && e.hp > 0 && Math.hypot(e.x - u.x, e.y - u.y) < 12.5 && Math.hypot(e.x - u.x, e.y - u.y) > 1.8); if (!near.length || u.v > 4) return;
  let best = near[0], n = -1; for (let i = 0; i < 6; i++) { const e = near[rng(S) * near.length | 0], c = near.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 2).length; if (c > n) { n = c; best = e; } }
  u.a = Math.atan2(best.y - u.y, best.x - u.x); S.shots.push({ h: u.h || 0, gh: best.h || 0, x: u.x, y: u.y, gx: best.x + (rng(S) - .5), gy: best.y + (rng(S) - .5), p: 0, life: Math.hypot(best.x - u.x, best.y - u.y) / 11 + .15, t: u.t, k: 6, dmg: KIND[6].dmg * up * sky(S).fire * perk(S.teams[u.t], 'fire') }); u.cd = KIND[6].rate * (.85 + rng(S) * .3); u.sw = 1; S.ev.push({ e: 'cast', x: u.x, y: u.y, t: u.t });
}
function blaze(S, s) { // bursts, then keeps burning whoever it caught
  S.ev.push({ e: 'blaze', x: s.gx, y: s.gy, t: s.t }); for (const u of S.units) if (enemy(S, u.t, s.t) && u.hp > 0) { const d = Math.hypot(u.x - s.gx, u.y - s.gy); if (d < 1.9) { hurt(S, u, s.dmg * (1 - d / 4), s.t, s.x, s.y); u.burn = 2.5; u.by = s.t; } }
}
function siege(S, u, up) { // a catapult has to stand still to throw, and can't reach anyone right next to it
  if (u.v > .7) return; const f = u.foe && u.foe.hp > 0 && u.fd > 4.5 ? u.foe : null, v = S.vil.find(v => enemy(S, v.o, u.t) && v.w > 0 && Math.hypot(v.x - u.x, v.y - u.y) < 17 && (S.battle ? S.battle.v === v.i : f && f.g === v.i)); if (!f && !v) return;
  let x, y; if (v && (!f || rng(S) < .5)) { const a = Math.atan2(u.y - v.y, u.x - v.x) + (rng(S) - .5); const r = v.fo ? 8.4 : 4; x = v.x + Math.cos(a) * r; y = v.y + Math.sin(a) * r; } else { x = f.x + (rng(S) - .5) * 1.6; y = f.y + (rng(S) - .5) * 1.6; }
  u.a = Math.atan2(y - u.y, x - u.x); S.shots.push({ x: u.x, y: u.y, gx: x, gy: y, p: 0, life: Math.hypot(x - u.x, y - u.y) / 12 + .35, t: u.t, k: 4, dmg: KIND[4].dmg * up }); u.cd = KIND[4].rate * (.9 + rng(S) * .2) * perk(S.teams[u.t], 'reload'); u.sw = 1; S.ev.push({ e: 'fling', x: u.x, y: u.y });
}
function crash(S, s) { // boulder lands: everyone close is hit, four hits knock a village's walls down a level
  S.ev.push({ e: 'boom', x: s.gx, y: s.gy }); for (const u of S.units) if (enemy(S, u.t, s.t) && u.hp > 0) { const d = Math.hypot(u.x - s.gx, u.y - s.gy); if (d < 2.2) { hurt(S, u, s.dmg * (1 - d / 4), s.t, s.x, s.y); if (u.k !== 4 && u.k !== 5) { u.kx += (u.x - s.gx) / (d || 1) * 4; u.ky += (u.y - s.gy) / (d || 1) * 4; } } }
  for (const v of S.vil) if (enemy(S, v.o, s.t) && v.gp > .4) { const g = gateAt(v); if (Math.hypot(g[0] - s.gx, g[1] - s.gy) < 4.5) batter(S, v, 520, s.t); }
  for (const v of S.vil) if (enemy(S, v.o, s.t) && v.w > 0 && Math.hypot(v.x - s.gx, v.y - s.gy) < (v.fo ? 10 : 6) && (v.hit = (v.hit || 0) + 1) >= 4 * perk(S.teams[s.t], 'breach')) { v.hit = 0; v.w--; S.ev.push({ e: 'breach', t: s.t, v: v.i, x: s.gx, y: s.gy }); }
}
const BULK = [.37, .37, .37, .37, .8, .72, .37, .56];
function jostle(S) {
  const { map } = S, U = S.units;
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) { const a = U[i], b = U[j], dx = b.x - a.x; if (dx > 2.1 || dx < -2.1) continue; const dy = b.y - a.y; if (dy > 2.1 || dy < -2.1 || Math.abs((a.h || 0) - (b.h || 0)) > 1.1) continue; const d = Math.hypot(dx, dy) || .01, r = (BULK[a.k] + BULK[b.k]) * (a.t === b.t ? 1 : 1.28); if (d < r) { const p = (r - d) / d * .4, wa = a.k > 2 && a.k < 6 ? .15 : 1, wb = b.k > 2 && b.k < 6 ? .15 : 1; a.x -= dx * p * wa; a.y -= dy * p * wa; b.x += dx * p * wb; b.y += dy * p * wb; } }
  for (const u of U) {
    u.x += u.kx * DT; u.y += u.ky * DT; u.kx *= .86; u.ky *= .86; const cx = u.x / T | 0, cy = u.y / T | 0;
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (x < 0 || y < 0 || x >= N || y >= N || !solid(map[y * N + x]) || map[y * N + x] === WALL) continue; const qx = Math.max(x * T, Math.min(u.x, x * T + T)), qy = Math.max(y * T, Math.min(u.y, y * T + T)), dx = u.x - qx, dy = u.y - qy, d = Math.hypot(dx, dy);
      if (d === 0) { const mx = u.x - (x + .5) * T, my = u.y - (y + .5) * T; Math.abs(mx) > Math.abs(my) ? u.x = (x + .5) * T + Math.sign(mx) * 1.36 : u.y = (y + .5) * T + (Math.sign(my) || 1) * 1.36; } else if (d < .36) { u.x += dx / d * (.36 - d); u.y += dy / d * (.36 - d); }
    }
    u.x = Math.max(.4, Math.min(W - .4, u.x)); u.y = Math.max(.4, Math.min(W - .4, u.y)); collide(S, u);
  }

}
/* A battlefield is cut out of the world: the attackers, the garrison, anyone close by, and the land they stand on.
   Everything else waits until it is resolved. */
const FIELD = 30;
function engage(S, i) { const v = S.vil[i], me = capOf(S, 0); if (S.battle || !me || !enemy(S, v.o, 0) || Math.hypot(v.x - me.x, v.y - me.y) > 22) return; const q = squad(S, 0).length; S.battle = { v: i, x: v.x, y: v.y, sent: q, foes: defenders(S, v).length, k0: S.teams[0].kills, r: v.o, t: S.time }; S.seen[i] = S.time; S.ev.push({ e: 'battle', t: 0, v: i }); }
/* Walking up to a village starts the fight for it, no button needed */
function enter(S, me) { if (me.sea) return; const L = S.vil[S.left ?? -1]; if (L && Math.hypot(L.x - me.x, L.y - me.y) > 15) S.left = -1; for (const v of S.vil) if (v !== L && enemy(S, v.o, 0) && Math.hypot(v.x - me.x, v.y - me.y) < (v.hill ? 16.5 : v.fo ? 13.4 : S.goal === v.i ? 13 : 8.5) && squad(S, 0).length) return engage(S, v.i); }
function resolve(S, how) { // survivors, casualties, ownership, captured resources
  const b = S.battle, v = S.vil[b.v], win = how === 'won', o = S.teams[b.r], alive = S.units.filter(u => u.t === 0 && u.g < 0 && u.k !== 3).length; let loot = 0;
  if (win) { loot = 25 + 20 * lv(v); if (!o.wild) { const c = Math.floor(Math.min(90, o.gold * .4)); o.gold -= c; loot += c; } S.teams[0].gold += loot; }
  S.battle = null; S.goal = -1; S.seen[b.v] = S.time; S.ev.push({ e: 'report', t: 0, how, v: b.v, sent: b.sent, alive: Math.min(alive, b.sent), extra: Math.max(0, alive - b.sent), foes: S.teams[0].kills - b.k0, loot, secs: S.time - b.t });
  if (how === 'withdrew') S.left = b.v; // he walked away, and keeps walking wherever he likes
}
export { cheer, layout, strike, duel, truce, enter, turn, stance, hurt, aim, move, fight, jostle, FIELD, engage, resolve };
