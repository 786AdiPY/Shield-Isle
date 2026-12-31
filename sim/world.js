/* Shield Isles. World Manager: the land, villages, distances, routes and approaches. */
import { nearest } from './army.js';
import { capOf, rate } from './state.js';
import { footing } from './fort.js';

/* N tiles a side: 84. The first maps had 56, and an old war keeps the size it was saved with. */
let N = 56, W = 112; const T = 2, DT = 1 / 30, SQUAD = 24, GRASS = 0, WOOD = 1, ROCK = 2, HOUSE = 3, RIVER = 4, BRIDGE = 5, CLIFF = 6, SEA = 7, SAND = 8, WALL = 9; // WALL: ground an outpost is built on. Long routes go round it, the outpost's own floors decide who can stand there (fort.js)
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
  { n: 'Mage', cost: 35, hp: 38, dmg: 25, reach: -1, rate: 2.9, shield: 0, time: 5, max: 6, need: 1 },
  { n: 'Rider', cost: 38, hp: 92, dmg: 16, reach: 1.7, rate: 1, shield: 0, time: 5, max: 8, need: 1 }]; // cavalry: rides on the wings, breaks archers and swords, dies on spears
const TYPES = [
  { id: 'dry', n: 'Drylands', d: 'Wide open, fast marches', biome: 2, wood: .06, rock: .04 },
  { id: 'wild', n: 'Wildwood', d: 'Forest slows troops and stops arrows', biome: 1, wood: .34, rock: .03 },
  { id: 'high', n: 'Highlands', d: 'Mountains make narrow passes', biome: 3, wood: .1, rock: .17 },
  { id: 'cross', n: 'Crossroads', d: 'Ridges split the land, gaps decide it', biome: 0, wood: .12, rock: .03, ridge: 1 },
  { id: 'isles', n: 'Shattered Isles', d: 'Every kingdom on its own island. Ships decide it', biome: 0, wood: .07, rock: .012, sea: 1 },
  { id: 'lake', n: 'The Great Lake', d: 'A castle on an island, ports all around it', biome: 1, wood: .1, rock: .02, sea: 1 }];
const HOMES = [[47, 47], [8, 8], [47, 8], [8, 47]], HOMES2 = { land: [[73, 73], [10, 10], [73, 10], [10, 73]], isles: [[73, 73], [10, 10], [73, 10], [10, 73]], lake: [[69, 69], [14, 14], [69, 14], [14, 69]] }; // team 0 starts nearest the camera
const ORBIT = [[27, 12], [17, 18]], NAMES = ['Crownhill', 'Mossford', 'Redleaf', 'Oakrest', 'Saltmere', 'Elmwick', 'Barrowby', 'Thornby', 'Drybrook', 'Ashby', 'Fernhill', 'Longmere', 'Gullrock', 'Saltwick', 'Windhaven', 'Foamcrest', 'Greyharbour'];
const solid = t => t === ROCK || t === HOUSE || t === CLIFF || t === SEA || t === WALL;
function rng(S) { S.r = (S.r + 0x6D2B79F5) | 0; let t = Math.imul(S.r ^ S.r >>> 15, 1 | S.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

/* The coast: how far inside the land a spot is, in steps. Above 0 is dry, below 0 is water. The same curve is used by the rules and by the drawing. */
const coasts = new Map();
function coastOf(type, seed) {
  if (!SEAT[type]) return null; const key = type + seed + '.' + N + '.' + gen; let f = coasts.get(key); if (f) return f; const R = { r: seed * 517 + 11 }, p = [0, 1, 2, 3, 4].map(() => rng(R) * 6.28), M = W / 2, wob = (x, y) => 1.3 * Math.sin(x * .19 + p[0]) * Math.sin(y * .17 + p[1]) + .8 * Math.sin(x * .37 + y * .29 + p[2]) + .45 * Math.sin(x * .8 - y * .6 + p[3]);
  if (N > 56) { const c = spots(type).map(([x, y], i) => [(x + .5) * T, (y + .5) * T, i === 4 ? 18.8 : i < 4 ? gen > 1 && type === 'isles' ? 17.4 : 15 : i < 9 ? gen > 1 && type === 'isles' ? 13.6 : 10.4 : i < 13 ? 9.4 : 9.2]), M = 83, rocks = turned([[41, 23], [58, 8]]).map(([x, y], i) => [(x + .5) * T, (y + .5) * T, i < 4 ? 4.9 : 4.3]);
    if (type === 'lake') { const s = c.slice(13); f = (x, y) => { const d = Math.hypot(x - M, y - M); let v = Math.max(d - 60, 18.6 - d); for (const [a, b] of s) v = Math.max(v, 8.6 - Math.hypot(x - a, y - b)); return v + wob(x, y) * .75; }; }
    else { c.push(...rocks); f = (x, y) => { let s = 0; for (const [a, b, r] of c) { const d = r - Math.hypot(x - a, y - b); if (d > -30) s += Math.exp(d * .55); } return Math.log(s + 1e-9) / .55 + wob(x, y) * .75; }; } }
  else if (type === 'lake') f = (x, y) => { const d = Math.hypot(x - 55, y - 55); return Math.max(d - 30.4, 18.6 - d) + wob(x, y) * .8; };
  else { const c = spots('isles').map(([x, y], i) => [(x + .5) * T, (y + .5) * T, i === 4 ? 18.8 : i < 4 ? 14.2 : i < 9 ? 8.8 : 9.2]); f = (x, y) => { let s = 0; for (const [a, b, r] of c) { const d = r - Math.hypot(x - a, y - b); if (d > -30) s += Math.exp(d * .55); } return Math.log(s + 1e-9) / .55 + wob(x, y) * .75; }; }
  if (coasts.size > 8) coasts.clear(); coasts.set(key, f); return f;
}
const coast = (x, y) => { const f = coastOf(now, nowSeed); return f ? f(x, y) : 99; };
/* Land: a quarter is drawn and turned four times, so every start is equal */
const SEAT = { isles: [[30, 7], [17, 8]], lake: [[27, 7], [17, 10]] }, SEAT2 = { land: [[33, 10], [21, 30]], isles: [[42, 9], [20, 9], [24, 26]], lake: [[41, 7], [23, 11], [41, 23]] }; // where the ring of villages stands. On land every village is at least 22 tiles from the next.
let now = 'dry', nowSeed = 0, gen = 1; /* gen 4: mountains are real hills, with room for a fortress on top and roads that climb them. gen 2: lands drawn with room for outposts, rivers further from villages and wider islands. Older wars keep the land they began on. */ // the land in play. Hills and coast follow it.
const sizeOf = () => 84, turned = l => l.flatMap(([x, y]) => [0, 1, 2, 3].map(() => { const o = [x, y]; [x, y] = [N - 1 - y, x]; return o; }));
function use(S) { const n = S.map ? Math.round(Math.sqrt(S.map.length)) : sizeOf(S.type), g = S.map ? S.gen || 1 : 4; if (S.type !== now || S.seed !== nowSeed || n !== N || g !== gen) { gen = g; now = S.type; nowSeed = S.seed; N = n; W = n * T; HL.length = 0; } }
function spots(type = now) { return N > 56 ? [...(HOMES2[type] || HOMES2.land).map(p => [...p]), [41, 41], ...turned(SEAT2[type] || SEAT2.land)] : [...HOMES.map(p => [...p]), [27, 27], ...turned(SEAT[type] || ORBIT)]; }
function land(type, seed) { // drawn at its own size, whatever war is being played right now
  const was = [N, W, gen]; N = sizeOf(type); W = N * T; gen = 4; HL.length = 0; try { return draw(type, seed); } finally { [N, W, gen] = was; HL.length = 0; }
}
function draw(type, seed) {
  const ty = TYPES.find(t => t.id === type) || TYPES[0];
  for (let k = 0; k < 80; k++) {
    const R = { r: seed * 7919 + k }, r = () => rng(R), m = new Array(N * N).fill(GRASS), h = N / 2, put = (x, y, v) => { for (let i = 0; i < 4; i++) { m[y * N + x] = v; [x, y] = [N - 1 - y, x]; } };
    const blob = (v, share) => { let left = Math.round(share * h * h); while (left > 0) { let x = r() * h | 0, y = r() * h | 0; for (let n = 3 + r() * 6 | 0; n-- && left > 0; left--) { if (x >= 0 && y >= 0 && x < h && y < h) put(x, y, v); r() < .5 ? x += r() < .5 ? 1 : -1 : y += r() < .5 ? 1 : -1; } } };
    blob(WOOD, ty.wood); blob(ROCK, ty.rock);
    const dry = coastOf(type, seed); if (ty.ridge) { const e = N / 56, c = Math.round(20 * e) - (N > 56 ? 3 : 0); for (let y = 0; y < h - 1; y++) { const gap = y > 5 * e && y < 13 * e || N > 56 && y > 27 && y < 34; if (!gap) { put(c, y, ROCK); if (r() < .7) put(c - 1, y, ROCK); } else if (r() < .4) put(c, y, WOOD); } }
    if (!dry) for (let n = N > 56 ? 3 : 1; n--;) { const x = N > 56 ? [22, 34, 12][n] + r() * 6 : 15 + r() * 6, y = N > 56 ? [3, 21, 18][n] + r() * 6 : 3 + r() * 7, q = 1.7 + r() * .8; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b) < q && x + a >= 0 && y + b >= 0) put(x + a | 0, y + b | 0, ROCK); } // real mountains in every quarter
    const sp = spots(type); sp.forEach(([cx, cy], i) => { const c = i < 4 ? 4 : 3; for (let y = cy - c; y <= cy + c; y++) for (let x = cx - c; x <= cx + c; x++) if (x >= 0 && y >= 0 && x < N && y < N && Math.hypot(x - cx, y - cy) < c + .5) m[y * N + x] = GRASS; });
    if (dry) for (let i = 0; i < N * N; i++) { const c = dry((i % N + .5) * T, ((i / N | 0) + .5) * T); if (c < .3) m[i] = SEA; else if (c < 2.8) m[i] = SAND; }
    if (gen > 3) hills(type).forEach(H => { for (let i = 0; i < N * N; i++) { const x = (i % N + .5) * T, y = ((i / N | 0) + .5) * T, t = climb(H, x, y); if (t >= 1.05 || m[i] === SEA) continue; if (t > .3 && t < .74 && !H.ramps.some(a => onRoad(H, a, x, y) < 5.2)) m[i] = CLIFF; else if (t < .34 || m[i] !== WOOD || H.ramps.some(a => onRoad(H, a, x, y) < 5)) m[i] = m[i] === SAND ? SAND : t > .5 && t < .98 && r() < .3 && !H.ramps.some(a => onRoad(H, a, x, y) < 5) ? WOOD : GRASS; } });
    else hills(type).forEach(H => { for (let i = 0; i < N * N; i++) { const x = (i % N + .5) * T - H.x, y = ((i / N | 0) + .5) * T - H.y, d = Math.hypot(x, y); if (d > 18 || m[i] === SEA || m[i] === SAND && d > HILL.foot + 1) continue; m[i] = d > HILL.r + .4 && d < HILL.R && !H.ramps.some(a => Math.cos(a) * x + Math.sin(a) * y > 0 && Math.abs(Math.cos(a) * y - Math.sin(a) * x) < 2.6) ? CLIFF : GRASS; } });
    if (!dry) sp.forEach(([cx, cy], i) => { if (!HILLS[i]) for (let y = cy - 9; y <= cy + 9; y++) for (let x = cx - 9; x <= cx + 9; x++) if (x >= 0 && y >= 0 && x < N && y < N && Math.abs(x - cx) + Math.abs(y - cy) < 14) m[y * N + x] = GRASS; }); // room for walls
    sp.forEach(([cx, cy], i) => { m[cy * N + cx] = HOUSE; for (const [a, b] of huts(i)) m[(cy + b) * N + cx + a] = HOUSE; });
    const wet = rivers(type, seed); for (const p of wet) for (const [x, y] of p) { const c = x / T | 0, d = y / T | 0; for (let b = d - 1; b <= d + 1; b++) for (let a = c - 1; a <= c + 1; a++) if (a >= 0 && b >= 0 && a < N && b < N && m[b * N + a] !== HOUSE && Math.hypot((a + .5) * T - x, (b + .5) * T - y) < 1.35) m[b * N + a] = RIVER; }
    for (const { x, y, a, l } of bridges(type, seed)) for (let i = -l / 2; i <= l / 2; i += .5) for (const j of [-.6, .6]) { const n = tileOf(x + Math.cos(a) * i - Math.sin(a) * j, y + Math.sin(a) * i + Math.cos(a) * j); if (m[n] !== HOUSE) m[n] = m[n] === RIVER || m[n] === BRIDGE ? BRIDGE : GRASS; }
    if (dry) { const ok = (a, b) => flood(m, (sp[a][1] + 1) * N + sp[a][0])[(sp[b][1] + 1) * N + sp[b][0]] < 9999; if (type === 'lake' ? [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12].every(i => ok(0, i)) : [[0, 11], [1, 9], [2, 10], [3, 12]].every(([a, b]) => ok(a, b))) return m; continue; }
    const mid = N / 2 - 1, f = flood(m, (mid + 4) * N + mid); if (sp.every(([x, y]) => f[(y + 1) * N + x] < 9999) && m.filter((t, i) => !solid(t) && f[i] === 9999).length < 60 * N * N / 3136) return m;
  }
}
/* Mountain villages stand on a rock plateau. The only way up is a ramp. */
const HILL = { r: 8.8, R: 14, foot: 15.5, h: 4.2 }, HILLS = { 4: [0, 1.5708, 3.1416, 4.7124], 5: [0, 3.1416], 7: [0, 3.1416] }, hillsAt = (type = now) => SEAT[type] ? { 4: HILLS[4] } : HILLS;
const hills = (type = now) => { const sp = spots(type); return Object.entries(hillsAt(type)).map(([i, ramps]) => ({ i: +i, type, x: (sp[i][0] + .5) * T, y: (sp[i][1] + .5) * T, ramps, near: sp.map(([a, b]) => [(a + .5) * T, (b + .5) * T]).filter(([a, b], j) => j !== +i && Math.hypot(a - (sp[i][0] + .5) * T, b - (sp[i][1] + .5) * T) < 56) })); }, HL = [];
/* A hill of the fourth kind: a flat top the size of a castle, slopes down to the plain, and a road that winds up from each open side */
const TOR = { flat: 15.6, foot: 28.6, h: 6.4 }, TOR2 = { flat: 11.6, foot: 17.6, h: 3.8 }, torOf = () => SEAT[now] ? TOR2 : TOR;
const climb = (H, x, y) => { const L = SEAT[H.type || now] ? TOR2 : TOR, dx = Math.abs(x - H.x), dy = Math.abs(y - H.y); if (dx > L.foot + 2 || dy > L.foot + 2) return 9; const a = (dx ** 4 + dy ** 4) ** .25, d = Math.hypot(dx, dy), F = L.flat * 1.13; return Math.max((a - L.flat) / (L.foot - L.flat), (d - F) / (L.foot - F)); }; // 0 at the brink of the top, 1 where the plain begins
const onRoad = (H, a, x, y) => { const L = SEAT[H.type || now] ? TOR2 : TOR, dx = x - H.x, dy = y - H.y, c = Math.cos(a), s = Math.sin(a), l = c * dx + s * dy; if (l < 0) return 99; return Math.abs(c * dy - s * dx - Math.sin(Math.max(0, l - L.flat) / (L.foot - L.flat) * 4.4) * (L === TOR ? 2.4 : .6)); };
function tor(H, x, y) {
  const t = climb(H, x, y); if (t >= 1) return 0; const L = torOf(); if (t <= 0) return L.h; let k = 1 - t * t * (3 - 2 * t), road = 0; for (const a of H.ramps) { const w = Math.max(0, Math.min(1, (6 - onRoad(H, a, x, y)) / 2.6)); if (w > road) road = w; } const m = 4 * t * (1 - t), wob = (Math.sin(x * .43 + H.i) * Math.sin(y * .39 + H.i * 2) * .55 + Math.sin(x * .97 - y * .71 + H.i) * .28) * m * .12; k = (k + wob) * (1 - road) + (1 - t) * road;
  let h = L.h * Math.max(0, k); for (const [a, b] of H.near) { const d = Math.hypot(x - a, y - b); if (d < 23) h *= Math.max(0, Math.min(1, (d - 18) / 5)); } if (H.wet?.length && t > .3) { let d = 99; for (const [a, b] of H.wet) { const q = (x - a) ** 2 + (y - b) ** 2; if (q < d) d = q; } if (d < 64) h *= Math.max(0, Math.min(1, (Math.sqrt(d) - 2.4) / 5)); } return h; // the river keeps its valley
}
function height(x, y) { // how high the ground is at a spot
  if (gen > 3) { if (!HL.length) { HL.push(...hills()); if (!SEAT[now]) { const w = rivers(now, nowSeed).flat(); for (const H of HL) H.wet = w.filter(([a, b]) => Math.hypot(a - H.x, b - H.y) < 36); } } for (const H of HL) if (Math.abs(x - H.x) < 31 && Math.abs(y - H.y) < 31) { const h = tor(H, x, y); if (h > 0) return h; } return 0; }
  if (!HL.length) HL.push(...hills()); for (const H of HL) { const dx = x - H.x, dy = y - H.y, d = Math.hypot(dx, dy); if (d > HILL.foot) continue; if (d <= HILL.r) return HILL.h; const slope = Math.min(1, (HILL.foot - d) / (HILL.foot - HILL.r)); for (const a of H.ramps) { const l = Math.cos(a) * dx + Math.sin(a) * dy, s = Math.abs(Math.cos(a) * dy - Math.sin(a) * dx); if (l > 0 && s < 3) return HILL.h * slope; } return HILL.h * Math.max(0, Math.min(1, (HILL.R - d) / 2.6)); } return 0;
}
/* Rivers run from edge to edge and bend round every village. Shallow enough to wade, slowly. Bridges carry the roads. */
let wetKey = '', wetL = [], brL = [];
function water(type, seed) {
  const key = type + seed + '.' + N + '.' + gen; if (key === wetKey) return; wetKey = key; const R = { r: seed * 1301 + 77 }, r = () => rng(R), sp = spots(type), cost = new Float32Array(N * N), n1 = r() * 6, n2 = r() * 6, n3 = r() * 6; if (SEAT[type]) { wetL = []; brL = []; return; }
  for (let i = 0; i < N * N; i++) { const x = i % N, y = i / N | 0; let c = 1 + 2.2 * (1 + Math.sin(x * .42 + n1) * Math.cos(y * .37 + n2)) + 1.4 * (1 + Math.sin((x + y) * .27 + n3)) + r() * 1.5; sp.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y), q = HILLS[i] ? gen > 3 ? 14.5 : 9 : gen > 2 ? 10 : gen > 1 ? 7.6 : 4.6; if (d < q) c += (q + .2 - d) * 30; }); const e = Math.min(x, y, N - 1 - x, N - 1 - y); if (e < 7) c += (7 - e) * 2.2; cost[i] = c; }
  const run = (from, to) => { const d = new Float32Array(N * N).fill(1e9), back = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N); const Q = [[0, from]], put = q => { let i = Q.length; Q.push(q); while (i) { const p = i - 1 >> 1; if (Q[p][0] <= q[0]) break; Q[i] = Q[p]; i = p; } Q[i] = q; }, pop = () => { const t = Q[0], q = Q.pop(); if (Q.length) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= Q.length) break; if (k + 1 < Q.length && Q[k + 1][0] < Q[k][0]) k++; if (Q[k][0] >= q[0]) break; Q[i] = Q[k]; i = k; } Q[i] = q; } return t; }; d[from] = 0; for (;;) { let c = -1; while (Q.length) { const q = pop()[1]; if (!done[q]) { c = q; break; } } if (c < 0 || to(c)) { const p = []; while (c >= 0) { p.unshift(c); c = back[c]; } return p; } done[c] = 1; const x = c % N, y = c / N | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const u = x + p, v = y + q, n = v * N + u; if (u < 0 || v < 0 || u >= N || v >= N) continue; const e = d[c] + cost[n] * (p && q ? 1.42 : 1); if (e < d[n]) { d[n] = e; back[n] = c; put([d[n], n]); } } } };
  const smooth = (p, out) => { let l = p.map(i => [(i % N + .5) * T, ((i / N | 0) + .5) * T]); const a = l[0], z = l[l.length - 1], push = ([x, y]) => [x < 2 ? -9 : x > W - 2 ? W + 9 : x, y < 2 ? -9 : y > W - 2 ? W + 9 : y]; l.unshift(push(a)); if (out) l.push(push(z)); for (let k = 0; k < 3; k++) { const o = [l[0]]; for (let i = 0; i < l.length - 1; i++) { const [x, y] = l[i], [u, v] = l[i + 1]; o.push([x * .75 + u * .25, y * .75 + v * .25], [x * .25 + u * .75, y * .25 + v * .75]); } o.push(l[l.length - 1]); l = o; } const o = [l[0]]; for (const q of l) if (Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) > .8) o.push(q); if (o[o.length - 1] !== l[l.length - 1]) o.push(l[l.length - 1]); return o; };
  const e = N / 56, at = (16 + r() * 5) * e | 0, far = Math.round(17 * e), flip = r() < .5, up = r() < .5; const start = flip ? (up ? at : N - 1 - at) * N : (up ? at : N - 1 - at), main = run(start, c => flip ? c % N === N - 1 : c >= N * N - N); wetL = [smooth(main, true)];
  const s2 = flip ? (r() < .5 ? at + far : N - at - far) : (r() < .5 ? at + far : N - at - far) * N, set = new Set(main); if (!set.has(s2)) wetL.push(smooth(run(s2, c => set.has(c)), false)); // a stream that joins it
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
const caches = new WeakMap();
function field(m, goal) { let cache = caches.get(m); if (!cache) caches.set(m, cache = new Map()); let f = cache.get(goal); if (!f) { if (cache.size > 500) cache.clear(); cache.set(goal, f = flood(m, goal)); } return f; }
const tileOf = (x, y) => Math.min(N - 1, Math.max(0, y / T | 0)) * N + Math.min(N - 1, Math.max(0, x / T | 0));
function steer(m, x, y, gx, gy) {
  const from = tileOf(x, y), goal = tileOf(gx, gy);
  if (from !== goal) {
    const d = field(m, goal), cx = from % N, cy = from / N | 0; let best = d[from], bx = 0, by = 0;
    if (best < 9999) {
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = cx + a, v = cy + b; if ((!a && !b) || u < 0 || v < 0 || u >= N || v >= N) continue; if (a && b && (d[cy * N + u] === 9999 || d[v * N + cx] === 9999)) continue; if (d[v * N + u] < best) { best = d[v * N + u]; bx = a; by = b; } }
      if (bx || by) { gx = (cx + bx + .5) * T; gy = (cy + by + .5) * T; }
    } else if (!solid(m[goal]) && !solid(m[from])) return [0, 0]; // no way on foot: another island
  }
  const l = Math.hypot(gx - x, gy - y) || 1; return [(gx - x) / l, (gy - y) / l];
}
function trail(m, x, y, gx, gy, max = 900) { const p = []; for (let i = 0; i < max; i++) { const d = steer(m, x, y, gx, gy); x += d[0]; y += d[1]; const n = tileOf(x, y); if (p[p.length - 1] !== n) p.push(n); if (Math.hypot(gx - x, gy - y) < 1.2) break; } return p; }
function clearPath(m, x, y, gx, gy) { const n = Math.ceil(Math.hypot(gx - x, gy - y) / .7); for (let i = 1; i <= n; i++) if (solid(m[tileOf(x + (gx - x) * i / n, y + (gy - y) * i / n)])) return false; return true; }

/* ---------- Water ---------- */
/* Which island a tile belongs to. 0 is no ground at all. */
const lands = new WeakMap();
function island(m, x, y) {
  let L = lands.get(m); if (!L) { L = new Uint8Array(N * N); let id = 0; for (let i = 0; i < N * N; i++) { if (solid(m[i]) || L[i]) continue; id = Math.min(255, id + 1); const q = [i]; L[i] = id; while (q.length) { const c = q.pop(), a = c % N; for (const [n, ok] of [[c - 1, a], [c + 1, a < N - 1], [c - N, c >= N], [c + N, c < N * N - N]]) if (ok && !solid(m[n]) && !L[n]) { L[n] = id; q.push(n); } } } lands.set(m, L); }
  const c = tileOf(x, y); if (L[c]) return L[c]; for (const n of [c - 1, c + 1, c - N, c + N, c + N + 1, c - N - 1, c + 2, c - 2, c + 2 * N, c - 2 * N]) if (L[n]) return L[n]; return 0;
}
/* The same map as ships see it: open water is easy, water along a coast is slow, land is rock */
const seas = new WeakMap();
function seaMap(m) { let s = seas.get(m); if (!s) { s = m.map((t, i) => { if (t !== SEA) return ROCK; const x = i % N, y = i / N | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < N && v < N && m[v * N + u] !== SEA) return RIVER; } return GRASS; }); seas.set(m, s); } return s; }
const hasSea = m => { let s = seas.get(m); return s ? s.sea ??= m.includes(SEA) : m.includes(SEA) && (seaMap(m).sea = true); };
/* The best place for ships near a spot on land: water to float in, and the beach next to it */
function berth(m, x, y, far = 11.5) {
  const s = seaMap(m), cx = x / T | 0, cy = y / T | 0; let b = null, bd = far; for (let v = Math.max(1, cy - 12); v <= Math.min(N - 2, cy + 12); v++) for (let u = Math.max(1, cx - 12); u <= Math.min(N - 2, cx + 12); u++) { if (s[v * N + u] !== GRASS) continue; const d = Math.hypot(u + .5 - x / T, v + .5 - y / T); if (d < bd) { bd = d; b = [(u + .5) * T, (v + .5) * T]; } }
  if (!b) return null; const a = Math.atan2(b[1] - y, b[0] - x); let l = bd * T; while (l > 0 && m[tileOf(x + Math.cos(a) * l, y + Math.sin(a) * l)] === SEA) l -= .4; return { x: b[0], y: b[1], lx: x + Math.cos(a) * (l - .6), ly: y + Math.sin(a) * (l - .6), a };
}
/* The closest ground to step onto from a ship */
function beach(m, x, y, far = 5) { const cx = x / T | 0, cy = y / T | 0, k = Math.ceil(far); let b = null, bd = far * T; for (let v = Math.max(0, cy - k); v <= Math.min(N - 1, cy + k); v++) for (let u = Math.max(0, cx - k); u <= Math.min(N - 1, cx + k); u++) { if (solid(m[v * N + u])) continue; const X = (u + .5) * T, Y = (v + .5) * T, d = Math.hypot(X - x, Y - y); if (d < bd) { bd = d; b = [X, Y]; } } return b; }

// The four sides a settlement can be attacked from, with a route that keeps clear of its guards
const SIDES = [[-1, 0], [0, -1], [0, 1], [1, 0]];
function plan(S, i) {
  const v = S.vil[i], me = capOf(S, 0); if (!me) return []; const m = S.map.slice(), from = tileOf(...footing(S, me)), near = (n, r) => Math.hypot((n % N + .5) * T - v.x, ((n / N | 0) + .5) * T - v.y) < r;
  const up = hillsAt()[i], keep = up && !v.fo ? 14.5 : v.fo ? v.fe + 3.1 : 9; if (!near(from, keep)) for (let n = 0; n < N * N; n++) if (near(n, keep)) m[n] = HOUSE; for (const o of S.vil) if (o !== v && S.teams[o.o].side !== S.teams[0].side) for (let n = 0; n < N * N; n++) if (!solid(m[n]) && Math.hypot((n % N + .5) * T - o.x, ((n / N | 0) + .5) * T - o.y) < (o.fo ? o.fe + 3.7 : 9.5)) m[n] = RIVER; /* keep clear of other people's villages */ const d = flood(m, from);
  return SIDES.map(([a, b], side) => {
    let goal = -1, gd = 1e9; const out = up && !v.fo ? 17.5 : v.fo ? v.fe + 4.7 : 11; if (up && !up.some(q => Math.abs(Math.cos(q) - a) + Math.abs(Math.sin(q) - b) < .1)) return { side, ok: false, cliff: 1 }; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const px = v.x + a * out + x * T, py = v.y + b * out + y * T; if (px < 0 || py < 0 || px >= W || py >= W) continue; const n = tileOf(px, py), far = Math.hypot(x, y); if (d[n] < 9999 && far < gd) { gd = far; goal = n; } }
    if (goal < 0) return { side, ok: false }; const path = [goal]; let c = goal; while (c !== from) { const x = c % N, y = c / N | 0; let b = c; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, w = y + dy, n = w * N + u; if (u < 0 || w < 0 || u >= N || w >= N || d[n] >= d[b] || dx && dy && (d[y * N + u] === 9999 || d[w * N + x] === 9999)) continue; b = n; } if (b === c) break; c = b; path.unshift(c); }
    let wood = 0, all = 0; for (let k = 2; k < 9; k++) for (let j = -2; j <= 2; j++) { const px = v.x + a * k * T * .7 + b * j * T, py = v.y + b * k * T * .7 + a * j * T; if (px > 0 && py > 0 && px < W && py < W) { all++; if (S.map[tileOf(px, py)] === WOOD) wood++; } }
    return { side, ok: true, path, tiles: path.length - 1, forest: wood / all > .28 };
  });
}
/* Walking uphill costs breath, downhill he goes a touch faster. x y: where he is, a: which way he walks */
const uphill = (x, y, a) => { const h = height(x, y); if (gen < 4 || !h && !height(x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2)) return 1; const g = (height(x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2) - h) / 1.2; return Math.max(.66, Math.min(1.06, 1 - g * .62)); };
const torNow = () => gen > 3 ? torOf() : null;
export { uphill, torNow, climb, onRoad, WALL, sizeOf, SEA, SAND, use, coast, coastOf, island, seaMap, hasSea, berth, beach, hillsAt, N, T, W, DT, SQUAD, GRASS, WOOD, ROCK, HOUSE, CLIFF, HILL, HILLS, hills, height, RIVER, BRIDGE, rivers, bridges, LINE, SHIELD, CHARGE, VOLLEY, REACH, PEACE, BOT, KIND, TYPES, HOMES, ORBIT, NAMES, solid, rng, spots, land, huts, flood, field, tileOf, steer, trail, clearPath, SIDES, plan };
