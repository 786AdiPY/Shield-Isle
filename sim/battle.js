/* Shield Isles. Battle Engine: formations, movement, blows, missiles, and the battlefield cut out of the world. */
import { N, T, W, DT, WOOD, LINE, SHIELD, CHARGE, VOLLEY, KIND, solid, rng, land, tileOf, steer, trail, clearPath } from './world.js';
import { defenders, nearest } from './army.js';
import { post, capOf, at, squad, lv, step } from './state.js';

const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-m, Math.min(m, d)); };
const stance = (S, u) => u.g < 0 ? S.teams[u.t].stance : post(S, u.g).o !== u.t && Math.hypot(post(S, u.g).x - u.x, post(S, u.g).y - u.y) < 12 ? CHARGE : LINE;
function hurt(S, u, dmg, from, x, y, shot) {
  if (u.hp <= 0) return; const tm = S.teams[u.t], st = stance(S, u), dx = x - u.x, dy = y - u.y, l = Math.hypot(dx, dy) || 1, front = (Math.cos(u.a) * dx + Math.sin(u.a) * dy) / l > .25; let block = false;
  if (front && KIND[u.k].shield) { if (st === SHIELD) { dmg *= shot ? .1 : .34; block = true; } else if (st === LINE) { dmg *= shot ? .55 : .78; block = shot; } }
  if (u.g >= 0 && post(S, u.g).o === u.t) dmg *= 1 - .11 * post(S, u.g).w; // walls and camp stakes help the men behind them
  if (u.k === 5 && shot) dmg *= .55;
  dmg *= 1 - .1 * tm.arm; u.hp -= dmg; u.hurt = 0; S.ev.push({ e: block ? 'block' : 'hit', x: u.x, y: u.y, t: u.t });
  if (u.hp <= 0) {
    const o = S.teams[from]; o.kills++; tm.lostN++; o.gold += [3, 3, 3, 25, 12, 20][u.k]; S.ev.push({ e: 'die', x: u.x, y: u.y, t: u.t, k: u.k, a: u.a, fx: -dx / l, fy: -dy / l, by: from });
    if (u.k === 3) { tm.dead = 9; tm.ax = u.x; tm.ay = u.y; tm.stance = LINE; }
  }
}
// Closest enemy for everyone, once per step
function aim(S) {
  const units = S.units;
  for (const u of units) { let b = null, bd = u.k === 4 ? 300 : 196; for (const e of units) if (e.t !== u.t) { const dx = e.x - u.x, dy = e.y - u.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = e; } } u.foe = b; u.fd = Math.sqrt(bd); }
}
function move(S) {
  const { teams, map, units } = S;
  // Where each soldier belongs: a place in the squad, or a post at a village
  const goals = new Map();
  teams.forEach((tm, t) => {
    if (tm.wild) return; const own = units.filter(u => u.t === t && u.g < 0 && u.k !== 3), q = own.filter(u => u.k < 3).sort((a, b) => a.k - b.k || a.id - b.id), cols = q.length > 20 ? 7 : q.length > 14 ? 6 : q.length > 5 ? 5 : 3, gap = tm.stance === SHIELD ? .88 : 1.15, cf = Math.cos(tm.af), sf = Math.sin(tm.af), mid = cols >> 1;
    for (let i = 0, slot = 0; i < q.length;) { const row = slot / cols | 0, col = slot % cols; slot++; if (row === 1 && col === mid) continue; const last = Math.min(cols, q.length - i + col), off = row ? col - mid : col - (last - 1) / 2, ah = (1 - row) * gap * 1.02, sd = off * gap; let x = tm.ax + cf * ah - sf * sd, y = tm.ay + sf * ah + cf * sd; if (solid(map[tileOf(x, y)])) { x = tm.ax; y = tm.ay; } goals.set(q[i++].id, [x, y, tm.af]); }
    // Giants lead the line, catapults roll behind it
    const rows = Math.ceil((q.length + 1) / cols); for (const [k, ah, w] of [[5, q.length ? gap + 1.7 : 1.7, 1.9], [4, (1 - rows) * gap - .9, 2.1]]) { const l = own.filter(u => u.k === k); l.forEach((u, i) => { const sd = k === 4 ? [-3.1, 3.1, 0][i % 3] : (i - (l.length - 1) / 2) * w; let x = tm.ax + cf * ah - sf * sd, y = tm.ay + sf * ah + cf * sd; if (solid(map[tileOf(x, y)])) { x = tm.ax; y = tm.ay; } goals.set(u.id, [x, y, tm.af]); }); }
  });
  const posts = {}; for (const u of units) if (u.g >= 0) (posts[u.t + '.' + u.g] ||= []).push(u);
  for (const k in posts) { const l = posts[k].sort((a, b) => (a.k === 4) - (b.k === 4)), v = post(S, l[0].g); l.forEach((u, i) => { const ring = i < 10 ? 0 : 1, n = ring ? l.length - 10 : Math.min(10, l.length), a = (ring ? i - 10 : i) / n * Math.PI * 2 + .78 + ring * .3, r = v.camp && u.k === 4 ? 1.1 : ring ? 4 : v.camp && l.length < 7 ? 2.2 : 2.9; let x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r; if (solid(map[tileOf(x, y)])) { x = v.x; y = v.y + 2.6; } goals.set(u.id, [x, y, a]); }); }
  for (const u of units) {
    if (u.k === 3) continue; const G = goals.get(u.id); if (!G) continue; const [gx, gy, ga] = G, st = stance(S, u), d = Math.hypot(gx - u.x, gy - u.y), foe = u.foe, fd = u.fd; let dx = 0, dy = 0, sp = 0, face = ga;
    const range = u.g < 0 ? st === CHARGE ? 13 : 2.8 : S.battle && u.hurt < 5 ? 15 : 7, leash = u.g < 0 ? st === CHARGE ? 15 : 3.5 : post(S, u.g).o === u.t ? S.battle && u.hurt < 5 ? 14 : 8 : 99, hunt = foe && (u.k < 2 || u.k === 5) && fd < range && d < leash && (st === CHARGE || st === LINE);
    if (hunt) { if (fd > KIND[u.k].reach * .8) { [dx, dy] = clearPath(map, u.x, u.y, foe.x, foe.y) ? [(foe.x - u.x) / fd, (foe.y - u.y) / fd] : steer(map, u.x, u.y, foe.x, foe.y); sp = st === CHARGE ? 6.3 : 3.8; } face = Math.atan2(foe.y - u.y, foe.x - u.x); u.ch = st === CHARGE && sp ? u.ch + DT : 0; }
    else { u.ch = 0; if (d > .12) { [dx, dy] = d > 3 && !clearPath(map, u.x, u.y, gx, gy) ? steer(map, u.x, u.y, gx, gy) : [(gx - u.x) / d, (gy - u.y) / d]; sp = Math.min(d > 2.5 ? 6.2 : 5.4, d * 6); if (d > 2.5) face = Math.atan2(dy, dx); } if (foe && fd < (u.g < 0 ? 2.4 : 9) && st !== SHIELD && d < 2.5) face = Math.atan2(foe.y - u.y, foe.x - u.x); }
    if (map[tileOf(u.x, u.y)] === WOOD) sp *= .8; if (u.k === 4) sp = Math.min(4.3, sp); if (u.k === 5) sp = Math.min(5.2, sp); u.x += dx * sp * DT; u.y += dy * sp * DT; u.v = sp; u.a = turn(u.a, face, 11 * DT);
  }

}
function fight(S) {
  const { teams, map, units } = S;
  for (const u of units) {
    const tm = teams[u.t], K = KIND[u.k], st = stance(S, u); u.cd -= DT; u.hurt += DT; u.sw = Math.max(0, u.sw - DT * 4); if (u.cd > 0 || u.hp <= 0) continue;
    if (u.k === 4) { siege(S, u, up0(tm)); continue; }
    const foe = u.foe; if (!foe || foe.hp <= 0) continue; const fd = Math.hypot(foe.x - u.x, foe.y - u.y), up = 1 + .13 * tm.atk;
    if (fd <= K.reach + .25) {
      let dmg = K.dmg * up * (st === SHIELD ? .7 : 1);
      if (u.ch > .5 && u.k !== 3) { const dot = Math.cos(foe.a) * (u.x - foe.x) + Math.sin(foe.a) * (u.y - foe.y); if (dot > 0 && stance(S, foe) === SHIELD) { if (foe.k === 1) hurt(S, u, 16, foe.t, foe.x, foe.y); } else { dmg *= u.k === 5 ? 1.6 : 2.3; const kb = foe.k > 3 ? 2 : 7; foe.kx += (foe.x - u.x) / fd * kb; foe.ky += (foe.y - u.y) / fd * kb; } u.ch = 0; }
      hurt(S, foe, dmg, u.t, u.x, u.y); if (u.k === 5) { S.ev.push({ e: 'slam', x: foe.x, y: foe.y }); for (const e of units) if (e !== foe && e.t !== u.t && e.hp > 0 && Math.hypot(e.x - foe.x, e.y - foe.y) < 1.7) { hurt(S, e, dmg * .55, u.t, u.x, u.y); const d = Math.hypot(e.x - u.x, e.y - u.y) || 1; if (e.k < 4) { e.kx += (e.x - u.x) / d * 6; e.ky += (e.y - u.y) / d * 6; } } } u.cd = K.rate * (.85 + rng(S) * .3); u.sw = 1;
    } else if (u.k < 3 && fd > 2.5 && (u.k === 2 && st !== CHARGE || u.k === 2 && u.g >= 0 || st === VOLLEY && u.am > 0) && fd < (u.k === 2 ? 13 : 9.5)) {
      const pool = units.filter(e => e.t !== u.t && Math.abs(e.x - u.x) < fd + 2.5 && Math.hypot(e.x - u.x, e.y - u.y) < fd + 2.5), e = pool[rng(S) * pool.length | 0], d = Math.hypot(e.x - u.x, e.y - u.y);
      S.shots.push({ x: u.x, y: u.y, gx: e.x + (rng(S) - .5) * 1.2, gy: e.y + (rng(S) - .5) * 1.2, p: 0, life: d / 15 + .15, t: u.t, k: u.k, dmg: (u.k === 2 ? 13 : 17) * up }); if (u.k !== 2) u.am--; u.cd = (u.k === 2 ? st === VOLLEY ? 1.5 : 2.3 : 2) * (.8 + rng(S) * .4); u.sw = 1; S.ev.push({ e: 'shot', x: u.x, y: u.y, t: u.t });
    }
  }
  for (const s of S.shots) if ((s.p += DT / s.life) >= 1) { if (s.k === 4) { crash(S, s); continue; } let hit = null, hd = .8; for (const u of units) if (u.t !== s.t && u.hp > 0) { const d = Math.hypot(u.x - s.gx, u.y - s.gy); if (d < hd) { hd = d; hit = u; } } if (hit) hurt(S, hit, s.dmg * (map[tileOf(hit.x, hit.y)] === WOOD ? .5 : 1), s.t, s.x, s.y, true); }
  S.shots = S.shots.filter(s => s.p < 1); for (const u of units) { delete u.foe; delete u.fd; } S.units = S.units.filter(u => u.hp > 0);

}
const up0 = tm => 1 + .13 * tm.atk;
function siege(S, u, up) { // a catapult has to stand still to throw, and can't reach anyone right next to it
  if (u.v > .7) return; const f = u.foe && u.foe.hp > 0 && u.fd > 4.5 ? u.foe : null, v = S.vil.find(v => v.o !== u.t && v.w > 0 && Math.hypot(v.x - u.x, v.y - u.y) < 17 && (S.battle ? S.battle.v === v.i : f && f.g === v.i)); if (!f && !v) return;
  let x, y; if (v && (!f || rng(S) < .5)) { const a = Math.atan2(u.y - v.y, u.x - v.x) + (rng(S) - .5); x = v.x + Math.cos(a) * 4; y = v.y + Math.sin(a) * 4; } else { x = f.x + (rng(S) - .5) * 1.6; y = f.y + (rng(S) - .5) * 1.6; }
  u.a = Math.atan2(y - u.y, x - u.x); S.shots.push({ x: u.x, y: u.y, gx: x, gy: y, p: 0, life: Math.hypot(x - u.x, y - u.y) / 12 + .35, t: u.t, k: 4, dmg: KIND[4].dmg * up }); u.cd = KIND[4].rate * (.9 + rng(S) * .2); u.sw = 1; S.ev.push({ e: 'fling', x: u.x, y: u.y });
}
function crash(S, s) { // boulder lands: everyone close is hit, four hits knock a village's walls down a level
  S.ev.push({ e: 'boom', x: s.gx, y: s.gy }); for (const u of S.units) if (u.t !== s.t && u.hp > 0) { const d = Math.hypot(u.x - s.gx, u.y - s.gy); if (d < 2.2) { hurt(S, u, s.dmg * (1 - d / 4), s.t, s.x, s.y); if (u.k < 4) { u.kx += (u.x - s.gx) / (d || 1) * 4; u.ky += (u.y - s.gy) / (d || 1) * 4; } } }
  for (const v of S.vil) if (v.o !== s.t && v.w > 0 && Math.hypot(v.x - s.gx, v.y - s.gy) < 6 && (v.hit = (v.hit || 0) + 1) > 3) { v.hit = 0; v.w--; S.ev.push({ e: 'breach', t: s.t, v: v.i, x: s.gx, y: s.gy }); }
}
const BULK = [.37, .37, .37, .37, .8, .72];
function jostle(S) {
  const { map } = S, U = S.units;
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) { const a = U[i], b = U[j], dx = b.x - a.x; if (dx > 2.1 || dx < -2.1) continue; const dy = b.y - a.y; if (dy > 2.1 || dy < -2.1) continue; const d = Math.hypot(dx, dy) || .01, r = (BULK[a.k] + BULK[b.k]) * (a.t === b.t ? 1 : 1.28); if (d < r) { const p = (r - d) / d * .4, wa = a.k > 2 ? .15 : 1, wb = b.k > 2 ? .15 : 1; a.x -= dx * p * wa; a.y -= dy * p * wa; b.x += dx * p * wb; b.y += dy * p * wb; } }
  for (const u of U) {
    u.x += u.kx * DT; u.y += u.ky * DT; u.kx *= .86; u.ky *= .86; const cx = u.x / T | 0, cy = u.y / T | 0;
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (x < 0 || y < 0 || x >= N || y >= N || !solid(map[y * N + x])) continue; const qx = Math.max(x * T, Math.min(u.x, x * T + T)), qy = Math.max(y * T, Math.min(u.y, y * T + T)), dx = u.x - qx, dy = u.y - qy, d = Math.hypot(dx, dy);
      if (d === 0) { const mx = u.x - (x + .5) * T, my = u.y - (y + .5) * T; Math.abs(mx) > Math.abs(my) ? u.x = (x + .5) * T + Math.sign(mx) * 1.36 : u.y = (y + .5) * T + (Math.sign(my) || 1) * 1.36; } else if (d < .36) { u.x += dx / d * (.36 - d); u.y += dy / d * (.36 - d); }
    }
    u.x = Math.max(.4, Math.min(W - .4, u.x)); u.y = Math.max(.4, Math.min(W - .4, u.y));
  }

}
/* A battlefield is cut out of the world: the attackers, the garrison, anyone close by, and the land they stand on.
   Everything else waits until it is resolved. */
const FIELD = 30;
function engage(S, i) { const v = S.vil[i], me = capOf(S, 0); if (S.battle || !me || v.o === 0 || Math.hypot(v.x - me.x, v.y - me.y) > 22) return; const q = squad(S, 0).length; S.battle = { v: i, x: v.x, y: v.y, sent: q, foes: defenders(S, v).length, k0: S.teams[0].kills, r: v.o, t: S.time }; S.seen[i] = S.time; S.ev.push({ e: 'battle', t: 0, v: i }); }
function resolve(S, how) { // survivors, casualties, ownership, captured resources
  const b = S.battle, v = S.vil[b.v], win = how === 'won', o = S.teams[b.r], alive = S.units.filter(u => u.t === 0 && u.g < 0 && u.k !== 3).length; let loot = 0;
  if (win) { loot = 25 + 20 * lv(v); if (!o.wild) { const c = Math.floor(Math.min(90, o.gold * .4)); o.gold -= c; loot += c; } S.teams[0].gold += loot; }
  S.battle = null; S.goal = -1; S.seen[b.v] = S.time; S.ev.push({ e: 'report', t: 0, how, v: b.v, sent: b.sent, alive: Math.min(alive, b.sent), extra: Math.max(0, alive - b.sent), foes: S.teams[0].kills - b.k0, loot, secs: S.time - b.t });
  if (how === 'withdrew') { const me = capOf(S, 0), h = me && nearest(S, me.x, me.y, 0); if (h) S.march = { v: h.i, flee: 1, path: trail(S.map, me.x, me.y, h.x, h.y + 2.6), i: 0 }; }
}
export { turn, stance, hurt, aim, move, fight, jostle, FIELD, engage, resolve };
