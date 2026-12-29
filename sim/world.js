/* Shield Isles. World Manager: the land, villages, distances, routes and approaches. */
import { nearest } from './army.js';
import { capOf, rate } from './state.js';

const N = 56, T = 2, W = N * T, DT = 1 / 30, SQUAD = 24, GRASS = 0, WOOD = 1, ROCK = 2, HOUSE = 3, RIVER = 4, BRIDGE = 5, CLIFF = 6;
const LINE = 0, SHIELD = 1, CHARGE = 2, VOLLEY = 3, REACH = 4.6; // REACH: how close counts as being in a village
/* How hard rivals play. Everyone starts with the same village, coins and troops; this only sets how fast bots act.
   first: seconds before they leave home. peace: before they attack another ruler. home: before they may touch your home.
   ahead: villages they may hold beyond yours. army: how big an army may get next to yours. soft: damage they do to you. */
const BOT = [
  { income: .45, react: 2.8, first: 100, peace: 420, home: 720, ahead: 0, army: .8, soft: .65, leader: .22 },
  { income: .55, react: 2.4, first: 75, peace: 360, home: 540, ahead: 0, army: .85, soft: .75, leader: .28 },
  { income: .95, react: 1, first: 25, peace: 150, home: 210, ahead: 4, army: 1.6, soft: 1, leader: .6 }], PEACE = BOT.map(b => b.peace);
const KIND = [
  { n: 'Sword', cost: 12, hp: 62, dmg: 13, reach: 1.25, rate: .85, shield: 1, time: 2.2 },
  { n: 'Spear', cost: 16, hp: 50, dmg: 14, reach: 2.0, rate: 1.1, shield: 1, time: 2.8 },
  { n: 'Bow', cost: 20, hp: 34, dmg: 6, reach: 1.1, rate: 1.0, shield: 0, time: 3.2 },
  { n: 'Captain', cost: 0, hp: 340, dmg: 21, reach: 1.45, rate: .7, shield: 1, time: 0 },
  { n: 'Catapult', cost: 60, hp: 95, dmg: 36, reach: -1, rate: 4.2, shield: 0, time: 8, max: 3, need: 1 }, // lobs boulders, breaks walls, helpless up close
  { n: 'Giant', cost: 90, hp: 430, dmg: 40, reach: 1.7, rate: 1.5, shield: 0, time: 12, max: 2, need: 2 },
  { n: 'Mage', cost: 35, hp: 38, dmg: 25, reach: -1, rate: 2.9, shield: 0, time: 5, max: 6, need: 1 }];
const TYPES = [
  { id: 'dry', n: 'Drylands', d: 'Wide open, fast marches', biome: 2, wood: .06, rock: .04 },
  { id: 'wild', n: 'Wildwood', d: 'Forest slows troops and stops arrows', biome: 1, wood: .34, rock: .03 },
  { id: 'high', n: 'Highlands', d: 'Mountains make narrow passes', biome: 3, wood: .1, rock: .17 },
  { id: 'cross', n: 'Crossroads', d: 'Ridges split the land, gaps decide it', biome: 0, wood: .12, rock: .03, ridge: 1 }];
const HOMES = [[47, 47], [8, 8], [47, 8], [8, 47]]; // team 0 starts nearest the camera
const ORBIT = [[27, 12], [17, 18]], NAMES = ['Crownhill', 'Mossford', 'Redleaf', 'Oakrest', 'Saltmere', 'Elmwick', 'Barrowby', 'Thornby', 'Drybrook', 'Ashby', 'Fernhill', 'Longmere'];
const solid = t => t === ROCK || t === HOUSE || t === CLIFF;
function rng(S) { S.r = (S.r + 0x6D2B79F5) | 0; let t = Math.imul(S.r ^ S.r >>> 15, 1 | S.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

/* Land: a quarter is drawn and turned four times, so every start is equal */
function spots() { const o = HOMES.map(([x, y]) => [x, y]); o.push([27, 27]); for (let [x, y] of ORBIT) for (let k = 0; k < 4; k++) { o.push([x, y]); [x, y] = [N - 1 - y, x]; } return o; }
function land(type, seed) {
  const ty = TYPES.find(t => t.id === type) || TYPES[0];
  for (let k = 0; k < 80; k++) {
    const R = { r: seed * 7919 + k }, r = () => rng(R), m = new Array(N * N).fill(GRASS), h = N / 2, put = (x, y, v) => { for (let i = 0; i < 4; i++) { m[y * N + x] = v; [x, y] = [N - 1 - y, x]; } };
    const blob = (v, share) => { let left = Math.round(share * h * h); while (left > 0) { let x = r() * h | 0, y = r() * h | 0; for (let n = 3 + r() * 6 | 0; n-- && left > 0; left--) { if (x >= 0 && y >= 0 && x < h && y < h) put(x, y, v); r() < .5 ? x += r() < .5 ? 1 : -1 : y += r() < .5 ? 1 : -1; } } };
    blob(WOOD, ty.wood); blob(ROCK, ty.rock);
    if (ty.ridge) for (let y = 0; y < 27; y++) { const gap = y > 5 && y < 13; if (!gap) { put(20, y, ROCK); if (r() < .7) put(19, y, ROCK); } else if (r() < .4) put(20, y, WOOD); }
    { const x = 15 + r() * 6, y = 3 + r() * 7, q = 1.7 + r() * .8; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b) < q && x + a >= 0 && y + b >= 0) put(x + a | 0, y + b | 0, ROCK); } // one real mountain in every quarter
    const sp = spots(); sp.forEach(([cx, cy], i) => { const c = i < 4 ? 4 : 3; for (let y = cy - c; y <= cy + c; y++) for (let x = cx - c; x <= cx + c; x++) if (x >= 0 && y >= 0 && x < N && y < N && Math.hypot(x - cx, y - cy) < c + .5) m[y * N + x] = GRASS; });
    hills().forEach(H => { for (let i = 0; i < N * N; i++) { const x = (i % N + .5) * T - H.x, y = ((i / N | 0) + .5) * T - H.y, d = Math.hypot(x, y); if (d > 18) continue; m[i] = d > HILL.r + .4 && d < HILL.R && !H.ramps.some(a => Math.cos(a) * x + Math.sin(a) * y > 0 && Math.abs(Math.cos(a) * y - Math.sin(a) * x) < 2.6) ? CLIFF : GRASS; } });
    sp.forEach(([cx, cy], i) => { m[cy * N + cx] = HOUSE; for (const [a, b] of huts(i)) m[(cy + b) * N + cx + a] = HOUSE; });
    const wet = rivers(type, seed); for (const p of wet) for (const [x, y] of p) { const c = x / T | 0, d = y / T | 0; for (let b = d - 1; b <= d + 1; b++) for (let a = c - 1; a <= c + 1; a++) if (a >= 0 && b >= 0 && a < N && b < N && m[b * N + a] !== HOUSE && Math.hypot((a + .5) * T - x, (b + .5) * T - y) < 1.35) m[b * N + a] = RIVER; }
    for (const { x, y, a, l } of bridges(type, seed)) for (let i = -l / 2; i <= l / 2; i += .5) for (const j of [-.6, .6]) { const n = tileOf(x + Math.cos(a) * i - Math.sin(a) * j, y + Math.sin(a) * i + Math.cos(a) * j); if (m[n] !== HOUSE) m[n] = m[n] === RIVER || m[n] === BRIDGE ? BRIDGE : GRASS; }
    const f = flood(m, 31 * N + 27); if (sp.every(([x, y]) => f[(y + 1) * N + x] < 9999) && m.filter((t, i) => !solid(t) && f[i] === 9999).length < 60) return m;
  }
}
/* Mountain villages stand on a rock plateau. The only way up is a ramp. */
const HILL = { r: 8.8, R: 14, foot: 15.5, h: 4.2 }, HILLS = { 4: [0, 1.5708, 3.1416, 4.7124], 5: [0, 3.1416], 7: [0, 3.1416] };
const hills = () => { const sp = spots(); return Object.entries(HILLS).map(([i, ramps]) => ({ i: +i, x: (sp[i][0] + .5) * T, y: (sp[i][1] + .5) * T, ramps })); }, HL = [];
function height(x, y) { // how high the ground is at a spot
  if (!HL.length) HL.push(...hills()); for (const H of HL) { const dx = x - H.x, dy = y - H.y, d = Math.hypot(dx, dy); if (d > HILL.foot) continue; if (d <= HILL.r) return HILL.h; const slope = Math.min(1, (HILL.foot - d) / (HILL.foot - HILL.r)); for (const a of H.ramps) { const l = Math.cos(a) * dx + Math.sin(a) * dy, s = Math.abs(Math.cos(a) * dy - Math.sin(a) * dx); if (l > 0 && s < 3) return HILL.h * slope; } return HILL.h * Math.max(0, Math.min(1, (HILL.R - d) / 2.6)); } return 0;
}
/* Rivers run from edge to edge and bend round every village. Shallow enough to wade, slowly. Bridges carry the roads. */
let wetKey = '', wetL = [], brL = [];
function water(type, seed) {
  const key = type + seed; if (key === wetKey) return; wetKey = key; const R = { r: seed * 1301 + 77 }, r = () => rng(R), sp = spots(), cost = new Float32Array(N * N), n1 = r() * 6, n2 = r() * 6, n3 = r() * 6;
  for (let i = 0; i < N * N; i++) { const x = i % N, y = i / N | 0; let c = 1 + 2.2 * (1 + Math.sin(x * .42 + n1) * Math.cos(y * .37 + n2)) + 1.4 * (1 + Math.sin((x + y) * .27 + n3)) + r() * 1.5; sp.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y), q = HILLS[i] ? 9 : 4.6; if (d < q) c += (q + .2 - d) * 30; }); const e = Math.min(x, y, N - 1 - x, N - 1 - y); if (e < 7) c += (7 - e) * 2.2; cost[i] = c; }
  const run = (from, to) => { const d = new Float32Array(N * N).fill(1e9), back = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N); d[from] = 0; for (;;) { let c = -1, b = 1e9; for (let i = 0; i < N * N; i++) if (!done[i] && d[i] < b) { b = d[i]; c = i; } if (c < 0 || to(c)) { const p = []; while (c >= 0) { p.unshift(c); c = back[c]; } return p; } done[c] = 1; const x = c % N, y = c / N | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const u = x + p, v = y + q, n = v * N + u; if (u < 0 || v < 0 || u >= N || v >= N) continue; const e = d[c] + cost[n] * (p && q ? 1.42 : 1); if (e < d[n]) { d[n] = e; back[n] = c; } } } };
  const smooth = (p, out) => { let l = p.map(i => [(i % N + .5) * T, ((i / N | 0) + .5) * T]); const a = l[0], z = l[l.length - 1], push = ([x, y]) => [x < 2 ? -9 : x > W - 2 ? W + 9 : x, y < 2 ? -9 : y > W - 2 ? W + 9 : y]; l.unshift(push(a)); if (out) l.push(push(z)); for (let k = 0; k < 3; k++) { const o = [l[0]]; for (let i = 0; i < l.length - 1; i++) { const [x, y] = l[i], [u, v] = l[i + 1]; o.push([x * .75 + u * .25, y * .75 + v * .25], [x * .25 + u * .75, y * .25 + v * .75]); } o.push(l[l.length - 1]); l = o; } const o = [l[0]]; for (const q of l) if (Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) > .8) o.push(q); if (o[o.length - 1] !== l[l.length - 1]) o.push(l[l.length - 1]); return o; };
  const at = 16 + r() * 5 | 0, flip = r() < .5, up = r() < .5; const start = flip ? (up ? at : N - 1 - at) * N : (up ? at : N - 1 - at), main = run(start, c => flip ? c % N === N - 1 : c >= N * N - N); wetL = [smooth(main, true)];
  const s2 = flip ? (r() < .5 ? at + 17 : N - at - 17) : (r() < .5 ? at + 17 : N - at - 17) * N, set = new Set(main); if (!set.has(s2)) wetL.push(smooth(run(s2, c => set.has(c)), false)); // a stream that joins it
  // Bridges where the straight way between neighbours meets the water
  brL = []; const V = sp.map(([x, y]) => [(x + .5) * T, (y + .5) * T]); V.forEach((v, i) => V.map((w, j) => [Math.hypot(w[0] - v[0], w[1] - v[1]), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(([, j]) => { const w = V[j]; for (const p of wetL) for (let k = 2; k < p.length - 2; k++) { const [x, y] = p[k], t = ((x - v[0]) * (w[0] - v[0]) + (y - v[1]) * (w[1] - v[1])) / ((w[0] - v[0]) ** 2 + (w[1] - v[1]) ** 2); if (t < .1 || t > .9 || x < 3 || y < 3 || x > W - 3 || y > W - 3 || Math.hypot(v[0] + (w[0] - v[0]) * t - x, v[1] + (w[1] - v[1]) * t - y) > 1.1) continue; if (V.some(q => Math.hypot(q[0] - x, q[1] - y) < 7) || brL.some(b => Math.hypot(b.x - x, b.y - y) < 9)) break; brL.push({ x, y, a: Math.atan2(p[k + 2][1] - p[k - 2][1], p[k + 2][0] - p[k - 2][0]) + Math.PI / 2, l: 5.4 }); break; } }));
}
const rivers = (type, seed) => (water(type, seed), wetL), bridges = (type, seed) => (water(type, seed), brL);
const huts = i => i < 4 ? [[-2, -2], [2, -2], [-2, 2], [2, 2]] : [[-2, -1], [1, -2]]; // extra buildings around the hall

function flood(m, goal) {
  const d = new Uint16Array(N * N).fill(9999), Q = [[goal]]; d[goal] = 0; // wading costs three steps, so routes look for a bridge
  for (let k = 0; k < Q.length; k++) for (const c of Q[k] || []) { if (d[c] !== k) continue; const x = c % N, v = k + (m[c] === RIVER ? 3 : 1); const go = n => { if (!solid(m[n]) && d[n] > v) { d[n] = v; (Q[v] ||= []).push(n); } }; if (x) go(c - 1); if (x < N - 1) go(c + 1); if (c >= N) go(c - N); if (c < N * N - N) go(c + N); }
  return d;
}
let cacheMap = null, cache = new Map();
function field(m, goal) { if (cacheMap !== m) { cacheMap = m; cache = new Map(); } let f = cache.get(goal); if (!f) { if (cache.size > 500) cache.clear(); cache.set(goal, f = flood(m, goal)); } return f; }
const tileOf = (x, y) => Math.min(N - 1, Math.max(0, y / T | 0)) * N + Math.min(N - 1, Math.max(0, x / T | 0));
function steer(m, x, y, gx, gy) {
  const from = tileOf(x, y), goal = tileOf(gx, gy);
  if (from !== goal) {
    const d = field(m, goal), cx = from % N, cy = from / N | 0; let best = d[from], bx = 0, by = 0;
    if (best < 9999) {
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = cx + a, v = cy + b; if ((!a && !b) || u < 0 || v < 0 || u >= N || v >= N) continue; if (a && b && (d[cy * N + u] === 9999 || d[v * N + cx] === 9999)) continue; if (d[v * N + u] < best) { best = d[v * N + u]; bx = a; by = b; } }
      if (bx || by) { gx = (cx + bx + .5) * T; gy = (cy + by + .5) * T; }
    }
  }
  const l = Math.hypot(gx - x, gy - y) || 1; return [(gx - x) / l, (gy - y) / l];
}
function trail(m, x, y, gx, gy) { const p = []; for (let i = 0; i < 400; i++) { const d = steer(m, x, y, gx, gy); x += d[0]; y += d[1]; const n = tileOf(x, y); if (p[p.length - 1] !== n) p.push(n); if (Math.hypot(gx - x, gy - y) < 1.2) break; } return p; }
function clearPath(m, x, y, gx, gy) { const n = Math.ceil(Math.hypot(gx - x, gy - y) / .7); for (let i = 1; i <= n; i++) if (solid(m[tileOf(x + (gx - x) * i / n, y + (gy - y) * i / n)])) return false; return true; }

// The four sides a settlement can be attacked from, with a route that keeps clear of its guards
const SIDES = [[-1, 0], [0, -1], [0, 1], [1, 0]];
function plan(S, i) {
  const v = S.vil[i], me = capOf(S, 0); if (!me) return []; const m = S.map.slice(), from = tileOf(me.x, me.y), near = (n, r) => Math.hypot((n % N + .5) * T - v.x, ((n / N | 0) + .5) * T - v.y) < r;
  const up = HILLS[i], keep = up ? 14.5 : 9; if (!near(from, keep)) for (let n = 0; n < N * N; n++) if (near(n, keep)) m[n] = HOUSE; for (const o of S.vil) if (o !== v && S.teams[o.o].side !== S.teams[0].side) for (let n = 0; n < N * N; n++) if (!solid(m[n]) && Math.hypot((n % N + .5) * T - o.x, ((n / N | 0) + .5) * T - o.y) < 9.5) m[n] = RIVER; /* keep clear of other people's villages */ const d = flood(m, from);
  return SIDES.map(([a, b], side) => {
    let goal = -1, gd = 1e9; const out = up ? 17.5 : 11; if (up && !up.some(q => Math.abs(Math.cos(q) - a) + Math.abs(Math.sin(q) - b) < .1)) return { side, ok: false, cliff: 1 }; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const px = v.x + a * out + x * T, py = v.y + b * out + y * T; if (px < 0 || py < 0 || px >= W || py >= W) continue; const n = tileOf(px, py), far = Math.hypot(x, y); if (d[n] < 9999 && far < gd) { gd = far; goal = n; } }
    if (goal < 0) return { side, ok: false }; const path = [goal]; let c = goal; while (c !== from) { const x = c % N, y = c / N | 0; let b = c; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, w = y + dy, n = w * N + u; if (u < 0 || w < 0 || u >= N || w >= N || d[n] >= d[b] || dx && dy && (d[y * N + u] === 9999 || d[w * N + x] === 9999)) continue; b = n; } if (b === c) break; c = b; path.unshift(c); }
    let wood = 0, all = 0; for (let k = 2; k < 9; k++) for (let j = -2; j <= 2; j++) { const px = v.x + a * k * T * .7 + b * j * T, py = v.y + b * k * T * .7 + a * j * T; if (px > 0 && py > 0 && px < W && py < W) { all++; if (S.map[tileOf(px, py)] === WOOD) wood++; } }
    return { side, ok: true, path, tiles: path.length - 1, forest: wood / all > .28 };
  });
}
export { N, T, W, DT, SQUAD, GRASS, WOOD, ROCK, HOUSE, CLIFF, HILL, HILLS, hills, height, RIVER, BRIDGE, rivers, bridges, LINE, SHIELD, CHARGE, VOLLEY, REACH, PEACE, BOT, KIND, TYPES, HOMES, ORBIT, NAMES, solid, rng, spots, land, huts, flood, field, tileOf, steer, trail, clearPath, SIDES, plan };
