/* Shield Isles. Fortifications: the modular plan of an outpost, its collision shapes, the floors people walk on,
   and the paths that lead up to them. Nothing here draws. kit.js holds the matching pictures, piece by piece.

   Measures. One module is 2 steps, the same as one map tile, and every piece snaps to it.
   Floors: ground 0, rampart 2.0, high deck 2.9 (towers, gatehouse, keep roof), lookout 4.5.
   Pieces are laid out with x to the right and z towards the gate, and turn in quarter circles. */
import { N, T, DT, solid, tileOf, clearPath, steer, GRASS, WOOD, ROCK, HOUSE, WALL, CLIFF, SEA, RIVER, BRIDGE, huts } from './world.js';
import { foe } from './state.js';

const RAMP = 2, DECK = 2.9, LOOK = 4.5, STEP = .55, TALL = 1.25, GIRTH = .34, EDGE = 9.3, ZONE = 11.5;

/* ---------- Collision, piece by piece ---------- */
/* B: a solid block, x0 x1 z0 z1 y0 y1. walk: people can stand on it. R: a slope along x or z, from height a to height b. */
const B = (x0, x1, z0, z1, y0, y1, walk = 0) => ({ x0, x1, z0, z1, y0, y1, walk }), R = (x0, x1, z0, z1, ax, a, b, y0 = 0) => ({ x0, x1, z0, z1, y0, y1: Math.max(a, b), walk: 1, ax, a, b });
const rise = s => { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; return [B(-1, 1, .7, 1.3, 0, 4, 0), B(...X(-1, -.7), -1, .7, 1.8, RAMP, 1), R(...X(-.7, .9), -1, .7, 'x', s > 0 ? RAMP : DECK, s > 0 ? DECK : RAMP, 1.8), B(...X(.9, 1), -1, .7, 1.8, DECK, 1), B(-1, 1, -1, -.9, 1.8, 3.55)]; };
/* A room: four walls h high with one doorway in the side that faces +z, and a roof nobody climbs */
const room = (w, d, h, roof) => [B(-w, w, -d, -d + .22, 0, h), B(-w, -w + .22, -d, d, 0, h), B(w - .22, w, -d, d, 0, h), B(-w, -.62, d - .22, d, 0, h), B(.62, w, d - .22, d, 0, h), B(-w - .1, w + .1, -d - .1, d + .1, h, roof)];
const SHAPE = {
  wall: [B(-1, 1, .7, 1.3, 0, 3.05), B(-1, 1, -1, .7, 1.8, RAMP, 1), B(-1, 1, -1, -.9, 1.8, 2.62)],
  wallopen: [B(-1, 1, .7, 1.3, 0, 3.05), B(-1, 1, -1, .7, 1.8, RAMP, 1)],
  riseR: rise(1), riseL: rise(-1),
  tower: [B(-1.15, 1.3, -1.15, 1.3, 0, 2.6), B(-1.15, 1.3, -1.15, 1.3, 2.6, DECK, 1), B(1.08, 1.35, -1.2, 1.35, DECK, 3.65), B(-1.2, 1.35, 1.08, 1.35, DECK, 3.65), B(-1.2, -1.05, .75, 1.3, DECK, 3.65), B(.75, 1.3, -1.2, -1.05, DECK, 3.65), B(-1.5, 1.5, -1.5, 1.5, 4.8, 6)],
  gatehouse: [B(-3, -1.3, -1.2, 1.5, 0, 2.5), B(1.3, 3, -1.2, 1.5, 0, 2.5), B(-3, 3, -1.2, 1.5, 2.5, DECK, 1), B(-3, 3, 1.1, 1.5, DECK, 3.9), B(-3, 3, -1.2, -1.05, DECK, 3.6)],
  gate: [B(-1.3, 1.3, .6, 1.3, 0, 2.5)],
  keep: [B(-3, 3, -3.3, -2.95, 0, 2.6), B(-3, -2.65, -3.3, 3, 0, 2.6), B(2.65, 3, -3.3, 3, 0, 2.6), B(-3, .35, 2.65, 3, 0, 2.6), B(1.65, 3, 2.65, 3, 0, 2.6), B(.35, 1.65, 2.65, 3, 1.9, 2.6), B(-3, 3, -3.3, 3, 2.6, DECK, 1),
    B(-3, 3, -3.3, -2.95, DECK, 3.65), B(-3, 3, 2.72, 3, DECK, 3.65), B(-3, -2.72, -1, 3, DECK, 3.65), B(2.72, 3, -1, 3, DECK, 3.65),
    B(-3, -.4, .2, 3, DECK, 4.3), B(-3, -.4, .2, 3, 4.3, LOOK, 1), B(-3, -2.75, .2, 3, LOOK, 5.25), B(-3, -.4, 2.75, 3, LOOK, 5.25), B(-3, -.4, .2, .42, LOOK, 5.25), B(-.62, -.4, 1.9, 3, LOOK, 5.25),
    R(-.4, .8, -1.9, .5, 'z', DECK, LOOK, DECK), B(-.4, .8, .5, 1.9, DECK, LOOK, 1), B(.8, .9, -1.2, 2, DECK, 5.1), B(-.4, .9, 1.9, 2.02, DECK, 5.2),
    B(-1.9, .1, -1.35, -.35, 0, .62), B(-2.6, -2, .9, 2.5, 0, .8), B(1.75, 2.6, -2.9, -2.1, 0, .8)],
  barracks: [...room(1.8, 1.8, 1.9, 3.3), B(-1.55, -.75, -1.5, .2, 0, .6), B(.75, 1.55, -1.5, .2, 0, .6)],
  storehouse: [...room(1.7, 1.6, 1.9, 3.1), B(-1.45, -.7, -1.35, .3, 0, .9), B(.8, 1.45, -1.35, -.2, 0, .9)],
  cottage: [...room(1.5, 1.4, 1.75, 3), B(-1.25, -.55, -1.15, .1, 0, .6), B(.7, 1.25, -1.15, -.55, 0, .8)],
  stairs: [R(-2.5, .9, -.55, .55, 'x', 0, RAMP), B(.9, 2, -.55, .55, 0, RAMP, 1)],
  stall: [B(-1, 1, -.5, .1, 0, .75), B(-1.05, -.95, -.6, -.5, 0, 1.8), B(.95, 1.05, -.6, -.5, 0, 1.8), B(-1.05, -.95, .6, .7, 0, 1.6), B(.95, 1.05, .6, .7, 0, 1.6)],
  table: [B(-.75, .75, -.4, .4, 0, .62)], crates: [B(-.45, .75, -.4, .4, 0, .75)], barrels: [B(-.45, .5, -.35, .35, 0, .7)], cart: [B(-.6, .6, -1, .85, 0, .85)], hay: [B(-.6, .6, -.6, .6, 0, .9)], logs: [B(-.75, .75, -.4, .4, 0, .7)],
  brazier: [B(-.22, .22, -.22, .22, 0, .9)], lamp: [B(-.1, .1, -.1, .1, 0, 2)], well: [B(-.55, .55, -.55, .55, 0, .8)], fence: [B(-1, 1, -.08, .08, 0, .8)], ramp: [R(-1, 1, -1, 1, 'z', 1, 0)],
  // Spare parts, used by themselves in the exported kit
  door: [B(-.86, -.62, -.2, .2, 0, 1.9), B(.62, .86, -.2, .2, 0, 1.9), B(-.86, .86, -.2, .2, 1.9, 2.25)], doorwood: [B(-.86, -.62, -.2, .2, 0, 1.8), B(.62, .86, -.2, .2, 0, 1.8), B(-.86, .86, -.2, .2, 1.8, 2)], arch: [B(-1.5, -1.3, 0, .6, 0, 2.9), B(1.3, 1.5, 0, .6, 0, 2.9), B(-1.5, 1.5, 0, .6, 2.45, 2.9)], stepswood: [R(-1.1, 1.1, -.5, .5, 'x', 0, 1.2)], drawbridge: [B(-1.25, 1.25, 0, 2.7, -.05, .17, 1)], shed: [B(-1.07, -.93, -.77, -.63, 0, 1.7), B(.93, 1.07, -.77, -.63, 0, 1.7), B(-1.07, -.93, .63, .77, 0, 1.7), B(.93, 1.07, .63, .77, 0, 1.7), B(-1, 1, -.7, .7, .4, .5, 1)] };
SHAPE.towerstone = SHAPE.tower; SHAPE.wallstone = SHAPE.wall;

/* ---------- Plans ----------
   Level 1 stands here. Fortress, Citadel, Royal Bastion and Imperial Stronghold get their own entry in TIERS later:
   a list of pieces from the same kit, a table of blocked tiles, and posts. Until then upTo says how far the outpost serves. */
const p = (id, x, z, r = 0, y = 0) => ({ id, x, z, r, y });
const OUTPOST = {
  id: 'outpost', n: 'Outpost', upTo: 2,
  plan: [
    p('tower', 8, 8, 0), p('tower', 8, -8, 1), p('tower', -8, -8, 2), p('tower', -8, 8, 3), p('gatehouse', 0, 8), p('keep', 0, -6),
    p('riseL', -6, 8), p('riseR', -4, 8), p('riseL', 4, 8), p('riseR', 6, 8), // front
    p('riseL', 8, 6, 1), p('wall', 8, 4, 1), p('wallopen', 8, 2, 1), p('wall', 8, 0, 1), p('wall', 8, -2, 1), p('wall', 8, -4, 1), p('riseR', 8, -6, 1), // right
    p('riseR', -6, -8, 2), p('riseL', -4, -8, 2), p('riseR', 4, -8, 2), p('riseL', 6, -8, 2), // back
    p('riseR', -8, 6, 3), p('wall', -8, 4, 3), p('wallopen', -8, 2, 3), p('wall', -8, 0, 3), p('wall', -8, -2, 3), p('wall', -8, -4, 3), p('riseL', -8, -6, 3), // left
    p('stairs', -6.4, 3.9, 1), p('stairs', 6.4, 3.9, 1), p('barracks', -5.1, -.05, 1), p('storehouse', -5.2, -5.3), p('cottage', 5.4, -5.5), p('cottage', 5.5, -.8, 3),
    p('stall', -4.3, 3.6, 0), p('table', -4.3, 5.6, 0), p('barrels', -5.4, 6.4, 0), p('cart', 4.6, 3.6, 0), p('hay', 4.5, 5.7, 0), p('crates', 3.3, -3.9, 1), p('brazier', 3.2, 6.5), p('brazier', -3.3, 6.5), p('logs', -3.7, -3.35, 0)],
  // One letter a tile, back row first. # is built over, everything else is open yard. The gate is the gap in the last row.
  tiles: ['#########', '#########', '#########', '###...###', '###...###', '###....##', '###...###', '###...###', '####.####'],
  hold: [-1.9, 1.9, -1.6, 5], // the open yard, where men wait while their leader is up on a wall
  yard: [5.4, 4.45, 3.5, 2.55, 1.6, .65, -.3, -1.25, -2.2].flatMap(z => [[-1.75, z], [1.75, z], [-2.6, z], [2.6, z]]),
  posts: [[-2.3, 8.45, DECK, 0], [2.3, 8.45, DECK, 0], [-.75, 8.45, DECK, 0], [.75, 8.45, DECK, 0], [8.3, 8.55, DECK, 0], [-8.3, 8.55, DECK, 0], [-2.2, -4.4, LOOK, 0], [-1.2, -4.0, LOOK, 0], [8.55, 7.5, DECK, 1], [-8.55, 7.5, DECK, 3], [8.2, 4, RAMP, 1], [-8.2, 4, RAMP, 3], [8.2, 1.3, RAMP, 1], [-8.2, 1.3, RAMP, 3], [8.2, -1.6, RAMP, 1], [-8.2, -1.6, RAMP, 3], [8.4, -8.4, DECK, 2], [-8.4, -8.4, DECK, 2], [8.2, -4, RAMP, 1], [-8.2, -4, RAMP, 3], [1.6, -8.4, DECK, 2], [-1.6, -8.4, DECK, 2]] };
const TIERS = { 1: OUTPOST, 2: null, 3: null, 4: null, 5: null };
const tierOf = v => { for (let l = v.l; l > 0; l--) { const t = TIERS[l]; if (t) return v.l <= t.upTo ? t : null; } return null; }, fort = v => v?.fo ? tierOf(v) || OUTPOST : null;

/* Quarter turns, plan to land and back */
const spin = (r, x, z) => r === 1 ? [z, -x] : r === 2 ? [-x, -z] : r === 3 ? [-z, x] : [x, z], out = (v, x, z) => { const q = spin(v.fr || 0, x, z); return [v.x + q[0], v.y + q[1]]; }, inn = (v, x, y) => spin((4 - (v.fr || 0)) % 4, x - v.x, y - v.y);
function placed(c, q) { const a = spin(q.r, c.x0, c.z0), b = spin(q.r, c.x1, c.z1), o = { x0: Math.min(a[0], b[0]) + q.x, x1: Math.max(a[0], b[0]) + q.x, z0: Math.min(a[1], b[1]) + q.z, z1: Math.max(a[1], b[1]) + q.z, y0: c.y0 + q.y, y1: c.y1 + q.y, walk: c.walk };
  if (c.ax) { const d = spin(q.r, c.ax === 'x' ? 1 : 0, c.ax === 'z' ? 1 : 0), back = d[0] + d[1] < 0; o.ax = Math.abs(d[0]) > .5 ? 'x' : 'z'; o.a = (back ? c.b : c.a) + q.y; o.b = (back ? c.a : c.b) + q.y; } return o; }
const topAt = (c, x, z) => !c.ax ? c.y1 : c.a + (c.b - c.a) * Math.max(0, Math.min(1, c.ax === 'x' ? (x - c.x0) / (c.x1 - c.x0) : (z - c.z0) / (c.z1 - c.z0)));

/* ---------- Everything worked out once for a plan: bins for collision, a walkable graph for finding the way ---------- */
const CELL = .5, G = 48, HALF = G * CELL / 2, ready = new Map(), DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
function built(tier) {
  let K = ready.get(tier); if (K) return K; const list = []; for (const q of tier.plan) for (const c of SHAPE[q.id] || []) list.push(placed(c, q)); const gate = placed(SHAPE.gate[0], tier.plan.find(q => q.id === 'gatehouse'));
  const bins = Array.from({ length: 169 }, () => []); for (const c of list) for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) { const x = i * 2 - 13, z = j * 2 - 13; if (c.x1 > x - .5 && c.x0 < x + 2.5 && c.z1 > z - .5 && c.z0 < z + 2.5) bins[j * 13 + i].push(c); }
  const H = [], X = [], Z = [], first = new Int32Array(G * G + 1); // floors of every cell, one after the other
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    first[j * G + i] = H.length; const x = (i + .5) * CELL - HALF, z = (j + .5) * CELL - HALF, near = list.filter(c => x > c.x0 - .3 && x < c.x1 + .3 && z > c.z0 - .3 && z < c.z1 + .3), at = [0]; for (const c of near) if (c.walk && x > c.x0 - .01 && x < c.x1 + .01 && z > c.z0 - .01 && z < c.z1 + .01) at.push(topAt(c, x, z));
    at.sort((a, b) => a - b); at.forEach((h, k) => { if (at[k + 1] - h < STEP) return; /* the step above carries him */ for (const c of near) { const qx = Math.max(c.x0, Math.min(x, c.x1)), qz = Math.max(c.z0, Math.min(z, c.z1)); if (Math.hypot(qx - x, qz - z) < .3 && topAt(c, qx, qz) > h + STEP - .02 && c.y0 < h + TALL) return; } H.push(h); X.push(x); Z.push(z); });
  } first[G * G] = H.length;
  const n = H.length, cell = new Int32Array(n), next = new Int32Array(n * 8).fill(-1); for (let c = 0; c < G * G; c++) for (let k = first[c]; k < first[c + 1]; k++) cell[k] = c;
  const to = (k, d) => { const c = cell[k], i = c % G + DX[d], j = (c / G | 0) + DZ[d]; if (i < 0 || j < 0 || i >= G || j >= G) return -1; const e = j * G + i; let b = -1, bd = .36; for (let m = first[e]; m < first[e + 1]; m++) { const q = Math.abs(H[m] - H[k]); if (q < bd) { bd = q; b = m; } } return b; };
  for (let k = 0; k < n; k++) { for (let d = 0; d < 4; d++) next[k * 8 + d] = to(k, d); for (let d = 4; d < 8; d++) if (next[k * 8 + (DX[d] > 0 ? 0 : 1)] >= 0 && next[k * 8 + (DZ[d] > 0 ? 2 : 3)] >= 0) next[k * 8 + d] = to(k, d); }
  ready.set(tier, K = { tier, list, bins, gate, H, X, Z, first, cell, next, n, floods: new Map() }); return K;
}
function spotOn(K, x, z, h) { // the walkable cell someone at this place is on, or the closest one
  const ci = Math.max(0, Math.min(G - 1, (x + HALF) / CELL | 0)), cj = Math.max(0, Math.min(G - 1, (z + HALF) / CELL | 0)); let b = -1, bd = 1e9; for (let r = 0; r < 4; r++) { for (let j = Math.max(0, cj - r); j <= Math.min(G - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(G - 1, ci + r); i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue; const e = j * G + i; for (let k = K.first[e]; k < K.first[e + 1]; k++) { const d = Math.hypot(K.X[k] - x, K.Z[k] - z) + Math.abs(K.H[k] - h) * 2; if (d < bd) { bd = d; b = k; } } } if (b >= 0 && bd < 1.1 + r * .5) return b; } return b; }
function flow(K, goal) { // steps to the goal from everywhere, straight 5, slanted 7
  let D = K.floods.get(goal); if (D) return D; if (K.floods.size > 500) K.floods.clear(); D = new Uint16Array(K.n).fill(65535); D[goal] = 0; const Q = [[goal]]; for (let c = 0; c < Q.length; c++) { const l = Q[c]; if (!l) continue; for (const k of l) { if (D[k] !== c) continue; for (let d = 0; d < 8; d++) { const m = K.next[k * 8 + d], v = c + (d < 4 ? 5 : 7); if (m >= 0 && D[m] > v) { D[m] = v; (Q[v] ||= []).push(m); } } } } K.floods.set(goal, D); return D; }
function direct(K, a, b) { // can you walk straight from one cell to the other
  const n = Math.ceil(Math.hypot(K.X[b] - K.X[a], K.Z[b] - K.Z[a]) / .22); let h = K.H[a]; for (let i = 1; i <= n; i++) { const x = K.X[a] + (K.X[b] - K.X[a]) * i / n, z = K.Z[a] + (K.Z[b] - K.Z[a]) * i / n, e = ((z + HALF) / CELL | 0) * G + ((x + HALF) / CELL | 0); let ok = false; for (let k = K.first[e]; k < K.first[e + 1]; k++) if (Math.abs(K.H[k] - h) < .36) { h = K.H[k]; ok = true; break; } if (!ok) return false; } return Math.abs(h - K.H[b]) < .3; }

/* ---------- Where outposts stand on a land ---------- */
const lists = new WeakMap(), forts = S => lists.get(S.map) || [], zone = (S, x, y, r = ZONE) => { for (const v of forts(S)) if (Math.abs(x - v.x) < r && Math.abs(y - v.y) < r) return v; return null; };
const inside = (v, x, y, r = EDGE) => Math.abs(x - v.x) < r && Math.abs(y - v.y) < r;
/* Is there room for the walls, and which way can the gate look? Towards the bottom of the map first. 0: no room. */
function site(S, v) {
  if (v.hill) return 0; const cx = v.x / T | 0, cy = v.y / T | 0, at = (a, b) => { const x = cx + a, y = cy + b; return x < 0 || y < 0 || x >= N || y >= N ? SEA : S.map[y * N + x]; }, bad = t => t === SEA || t === RIVER || t === BRIDGE || t === CLIFF;
  if (S.vil.some(o => o !== v && Math.max(Math.abs(o.x - v.x), Math.abs(o.y - v.y)) < 26 && (o.i < v.i || o.hill))) return 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (Math.abs(a) + Math.abs(b) < 8 && bad(at(a, b))) return 0;
  for (const r of [0, 1, 3, 2]) { let ok = true; for (let k = 5; k < 8 && ok; k++) for (let j = -1; j <= 1; j++) { const [a, b] = spin(r, j, k); if (bad(at(a, b))) ok = false; } if (ok) return r + 1; } return 0;
}
/* Keeps the map in step with what stands on it. The rest of the game reads built-over tiles as solid, so long routes go through the gate. */
function works(S) {
  if (!S.map || !S.vil) return false; let m = null; const put = (v, a, b, t) => { const x = (v.x / T | 0) + a, y = (v.y / T | 0) + b; if (x >= 0 && y >= 0 && x < N && y < N) (m ||= S.map.slice())[y * N + x] = t; }, get = (v, a, b) => (m || S.map)[((v.y / T | 0) + b) * N + (v.x / T | 0) + a];
  for (const v of S.vil) {
    if (v.fit == null) { v.fit = site(S, v); if (v.fit) { v.fr = v.fit - 1; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const t = get(v, a, b); if ((t === ROCK || t === WOOD) && Math.abs(a) + Math.abs(b) < 11) put(v, a, b, GRASS); } } }
    const want = v.fit && tierOf(v) ? 1 : 0; if (want === (v.fo || 0)) continue; v.fo = want; v.shut = 0; v.gp = 0;
    if (want) { const g = tierOf(v).tiles; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const [x, y] = spin(v.fr, a, b); put(v, x, y, g[b + 4][a + 4] === '#' ? WALL : GRASS); } }
    else { for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (get(v, a, b) === WALL) put(v, a, b, GRASS); put(v, 0, 0, HOUSE); for (const [a, b] of huts(v.i)) put(v, a, b, HOUSE); }
  }
  if (m) S.map = m; if (!lists.has(S.map)) lists.set(S.map, S.vil.filter(v => v.fo)); return !!m;
}

/* ---------- Bodies ---------- */
/* Keeps a body out of the walls and on the right floor. u.h is how high he stands above the land. */
function collide(S, u) {
  const v = zone(S, u.x, u.y, 12.4); if (!v) { if (u.h) u.h = 0; return; } const K = built(fort(v)); let [x, z] = inn(v, u.x, u.y), h = u.h || 0; const x0 = x, z0 = z;
  for (let turn = 0; turn < 2; turn++) { const L = K.bins[Math.max(0, Math.min(12, (z + 13) / 2 | 0)) * 13 + Math.max(0, Math.min(12, (x + 13) / 2 | 0))], shut = (v.gp || 0) > .4 && Math.abs(x) < 2 && z > 7; let hit = false;
    for (let i = shut ? -1 : 0; i < L.length; i++) { const c = i < 0 ? K.gate : L[i]; if (c.y0 >= h + TALL || c.y1 <= h + STEP) continue; const qx = Math.max(c.x0, Math.min(x, c.x1)), qz = Math.max(c.z0, Math.min(z, c.z1)), dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz); if (d >= GIRTH || topAt(c, qx, qz) <= h + STEP) continue; hit = true;
      if (d > .001) { x = qx + dx / d * GIRTH; z = qz + dz / d * GIRTH; } else { const a = x - c.x0, b = c.x1 - x, e = z - c.z0, f = c.z1 - z, m = Math.min(a, b, e, f); if (m === a) x = c.x0 - GIRTH; else if (m === b) x = c.x1 + GIRTH; else if (m === e) z = c.z0 - GIRTH; else z = c.z1 + GIRTH; } }
    if (!hit) break; }
  let f = 0; for (const c of K.bins[Math.max(0, Math.min(12, (z + 13) / 2 | 0)) * 13 + Math.max(0, Math.min(12, (x + 13) / 2 | 0))]) if (c.walk && x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) { const t = topAt(c, x, z); if (t > f && t <= h + STEP) f = t; }
  u.h = f >= h ? f : Math.max(f, h - 8 * DT); if (x !== x0 || z !== z0) [u.x, u.y] = out(v, x, z);
}
const perched = u => (u.h || 0) > .3;

/* ---------- Finding the way ---------- */
/* Which way to walk next. Returns null when no outpost is involved and the ordinary map route will do. */
function way(S, u, gx, gy, gh = 0) {
  const v = zone(S, u.x, u.y); if (!v) return null; const within = inside(v, u.x, u.y, EDGE + .3) || perched(u), g = zone(S, gx, gy) === v; if (!g && !within) return null; if (g && !within && !inside(v, gx, gy)) return null;
  const K = built(fort(v)), [x, z] = inn(v, u.x, u.y), a = spotOn(K, x, z, u.h || 0); let q; if (g) q = inn(v, gx, gy); else { q = [0, 11.3]; gh = 0; } let b = spotOn(K, q[0], q[1], gh); if (a < 0 || b < 0) return null; const D = flow(K, b); if (D[a] === 65535) return null;
  let tx = q[0], tz = q[1]; if (a !== b) { const l = [a]; let k = a; for (let i = 0; i < 9 && k !== b; i++) { let m = -1, d = D[k]; for (let e = 0; e < 8; e++) { const o = K.next[k * 8 + e]; if (o >= 0 && D[o] < d) { d = D[o]; m = o; } } if (m < 0) break; l.push(k = m); } let i = l.length - 1; while (i > 1 && !direct(K, a, l[i])) i--; if (l[i] !== b) { tx = K.X[l[i]]; tz = K.Z[l[i]]; } }
  const p = out(v, tx, tz), dx = p[0] - u.x, dy = p[1] - u.y, d = Math.hypot(dx, dy); return d < .02 ? [0, 0] : [dx / d, dy / d];
}
const head = (S, u, gx, gy, gh = 0) => way(S, u, gx, gy, gh) || steer(S.map, u.x, u.y, gx, gy);
function sight(S, u, gx, gy, gh = 0) { // nothing in the way, he can walk straight there
  const v = zone(S, u.x, u.y), g = zone(S, gx, gy); if (!v && !g) return clearPath(S.map, u.x, u.y, gx, gy); if (v && v === g && (inside(v, u.x, u.y, EDGE + .3) || inside(v, gx, gy, EDGE + .3))) { const K = built(fort(v)), a = spotOn(K, ...inn(v, u.x, u.y), u.h || 0), b = spotOn(K, ...inn(v, gx, gy), gh); return a >= 0 && b >= 0 && direct(K, a, b); }
  return !perched(u) && clearPath(S.map, u.x, u.y, gx, gy);
}
/* A blow cannot pass a wall, or reach someone a floor above */
function parted(S, a, b) {
  if (Math.abs((a.h || 0) - (b.h || 0)) > 1.05) return true; const v = zone(S, a.x, a.y); if (!v) return false; const i = inside(v, a.x, a.y, 8.9), j = inside(v, b.x, b.y, 8.9); if (i === j || (a.h || 0) > 1.4) return false; const p = inn(v, a.x, a.y), q = inn(v, b.x, b.y); return !((v.gp || 0) < .4 && Math.abs(p[0]) < 1.7 && Math.abs(q[0]) < 1.7 && p[1] > 0 && q[1] > 0);
}
/* Where a man waits below while his leader is up on a wall or in a house */
function below(S, x, y, h) { const v = zone(S, x, y); if (!v || !inside(v, x, y) || !(h > .3) && !solid(S.map[tileOf(x, y)])) return null; const [a, b] = inn(v, x, y), q = fort(v).hold; return out(v, Math.max(q[0], Math.min(q[1], a)), Math.max(q[2], Math.min(q[3], b))); }
/* Where a long route starts for somebody who stands on a wall or in a house: the yard beside him */
const footing = (S, u) => below(S, u.x, u.y, u.h || 0) || [u.x, u.y];
const TURN = [Math.PI / 2, 0, -Math.PI / 2, Math.PI], faceOf = (v, r) => TURN[(r + (v.fr || 0)) % 4];
/* The i-th place on the walls, and the i-th place in the yard: [x, y, facing, height] */
const postAt = (v, i) => { const q = fort(v).posts[i]; return q ? [...out(v, q[0], q[1]), faceOf(v, q[3]), q[2]] : null; }, yardAt = (v, i) => { const l = fort(v).yard, q = l[i % l.length]; return [...out(v, q[0], q[1] + (i / l.length | 0) * .45), faceOf(v, 0), 0]; };

/* ---------- The gate ---------- */
const GATE = 1800, gateAt = v => out(v, 0, 8.8);
function gates(S, U) {
  for (const v of forts(S)) {
    v.brk = Math.max(0, (v.brk || 0) - DT); if (!v.shut && !(v.gp > 0)) continue; const [x, y] = gateAt(v); let friend = 0, danger = 0;
    if (v.shut) for (const u of U) { if (u.sea) continue; const d = Math.hypot(u.x - x, u.y - y); if (d < 2.8 && !foe(S, u.t, v.o) && (u.h || 0) < 1) friend = 1; else if (d < 7 && foe(S, u.t, v.o)) danger = 1; }
    const down = v.shut && (!friend || danger), was = v.gp || 0; v.gp = Math.max(0, Math.min(1, was + (down ? 1 : -1) * DT / 1.1)); if (v.shut && !danger && !(v.alarm > 0)) v.gh = Math.min(GATE, (v.gh ?? GATE) + 40 * DT);
  }
}
function batter(S, v, dmg, by) { v.gh = (v.gh ?? GATE) - dmg; const [x, y] = gateAt(v); S.ev.push({ e: 'thud', x, y, v: v.i, t: by }); if (v.gh > 0) return; v.shut = 0; v.gp = 0; v.brk = 25; v.gh = GATE; S.ev.push({ e: 'gatebroke', x, y, v: v.i, t: v.o, by }); }
/* The barred gate somebody stands in front of, if it is an enemy's */
function barred(S, u) { const v = zone(S, u.x, u.y, 12.4); if (!v || !((v.gp || 0) > .4) || !foe(S, v.o, u.t)) return null; const [x, z] = inn(v, u.x, u.y); return Math.abs(x) < 2.1 && z > 9 && z < 11.9 ? v : null; }

export { SHAPE, TIERS, OUTPOST, tierOf, fort, forts, zone, inside, works, built, placed, topAt, collide, perched, way, head, sight, parted, below, footing, postAt, yardAt, gates, gateAt, batter, barred, out as fortOut, inn as fortIn, spotOn, flow, GATE };
