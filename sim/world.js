/* Shield Isles. World Manager: the land, villages, distances, routes and approaches. */
import { nearest } from './army.js';
import { capOf, rate } from './state.js';

const N = 40, T = 2, W = N * T, DT = 1 / 30, SQUAD = 24, GRASS = 0, WOOD = 1, ROCK = 2, HOUSE = 3;
const LINE = 0, SHIELD = 1, CHARGE = 2, VOLLEY = 3, REACH = 4.6; // REACH: how close counts as being in a village
const PEACE = [200, 130, 60]; // seconds before bots go for each other
const KIND = [
  { n: 'Sword', cost: 12, hp: 62, dmg: 13, reach: 1.25, rate: .85, shield: 1, time: 2.2 },
  { n: 'Spear', cost: 16, hp: 50, dmg: 14, reach: 2.0, rate: 1.1, shield: 1, time: 2.8 },
  { n: 'Bow', cost: 20, hp: 34, dmg: 6, reach: 1.1, rate: 1.0, shield: 0, time: 3.2 },
  { n: 'Captain', cost: 0, hp: 200, dmg: 21, reach: 1.45, rate: .7, shield: 1, time: 0 },
  { n: 'Catapult', cost: 60, hp: 95, dmg: 36, reach: -1, rate: 4.2, shield: 0, time: 8, max: 3, need: 1 }, // lobs boulders, breaks walls, helpless up close
  { n: 'Giant', cost: 90, hp: 430, dmg: 40, reach: 1.7, rate: 1.5, shield: 0, time: 12, max: 2, need: 2 }];
const TYPES = [
  { id: 'dry', n: 'Drylands', d: 'Wide open, fast marches', biome: 2, wood: .06, rock: .04 },
  { id: 'wild', n: 'Wildwood', d: 'Forest slows troops and stops arrows', biome: 1, wood: .34, rock: .03 },
  { id: 'high', n: 'Highlands', d: 'Mountains make narrow passes', biome: 3, wood: .1, rock: .17 },
  { id: 'cross', n: 'Crossroads', d: 'Ridges split the land, gaps decide it', biome: 0, wood: .12, rock: .03, ridge: 1 }];
const HOMES = [[33, 33], [6, 6], [33, 6], [6, 33]]; // team 0 starts nearest the camera
const ORBIT = [[19, 9], [12, 13]], NAMES = ['Crownhill', 'Mossford', 'Redleaf', 'Oakrest', 'Saltmere', 'Elmwick', 'Barrowby', 'Thornby', 'Drybrook', 'Ashby', 'Fernhill', 'Longmere'];
const solid = t => t >= ROCK;
function rng(S) { S.r = (S.r + 0x6D2B79F5) | 0; let t = Math.imul(S.r ^ S.r >>> 15, 1 | S.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

/* Land: a quarter is drawn and turned four times, so every start is equal */
function spots() { const o = HOMES.map(([x, y]) => [x, y]); o.push([19, 19]); for (let [x, y] of ORBIT) for (let k = 0; k < 4; k++) { o.push([x, y]); [x, y] = [N - 1 - y, x]; } return o; }
function land(type, seed) {
  const ty = TYPES.find(t => t.id === type) || TYPES[0];
  for (let k = 0; k < 80; k++) {
    const R = { r: seed * 7919 + k }, r = () => rng(R), m = new Array(N * N).fill(GRASS), h = N / 2, put = (x, y, v) => { for (let i = 0; i < 4; i++) { m[y * N + x] = v; [x, y] = [N - 1 - y, x]; } };
    const blob = (v, share) => { let left = Math.round(share * h * h); while (left > 0) { let x = r() * h | 0, y = r() * h | 0; for (let n = 3 + r() * 6 | 0; n-- && left > 0; left--) { if (x >= 0 && y >= 0 && x < h && y < h) put(x, y, v); r() < .5 ? x += r() < .5 ? 1 : -1 : y += r() < .5 ? 1 : -1; } } };
    blob(WOOD, ty.wood); blob(ROCK, ty.rock);
    if (ty.ridge) for (let y = 0; y < 17; y++) { const gap = y > 4 && y < 14; if (!gap) { put(18, y, ROCK); if (r() < .7) put(17, y, ROCK); } else if (r() < .4) put(18, y, WOOD); }
    const sp = spots(); sp.forEach(([cx, cy], i) => { const c = i < 4 ? 4 : 3; for (let y = cy - c; y <= cy + c; y++) for (let x = cx - c; x <= cx + c; x++) if (x >= 0 && y >= 0 && x < N && y < N && Math.hypot(x - cx, y - cy) < c + .5) m[y * N + x] = GRASS; });
    sp.forEach(([cx, cy], i) => { m[cy * N + cx] = HOUSE; for (const [a, b] of huts(i)) m[(cy + b) * N + cx + a] = HOUSE; });
    const f = flood(m, 23 * N + 19); if (sp.every(([x, y]) => f[(y + 1) * N + x] < 9999) && m.filter((t, i) => !solid(t) && f[i] === 9999).length < 30) return m;
  }
}
const huts = i => i < 4 ? [[-2, -2], [2, -2], [-2, 2], [2, 2]] : [[-2, -1], [1, -2]]; // extra buildings around the hall

function flood(m, goal) {
  const d = new Uint16Array(N * N).fill(9999), q = [goal]; d[goal] = 0;
  for (let i = 0; i < q.length; i++) { const c = q[i], x = c % N, v = d[c] + 1; const go = n => { if (!solid(m[n]) && d[n] > v) { d[n] = v; q.push(n); } }; if (x) go(c - 1); if (x < N - 1) go(c + 1); if (c >= N) go(c - N); if (c < N * N - N) go(c + N); }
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
  if (!near(from, 9)) for (let n = 0; n < N * N; n++) if (near(n, 9)) m[n] = HOUSE; const d = flood(m, from);
  return SIDES.map(([a, b], side) => {
    let goal = -1, gd = 1e9; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const px = v.x + a * 11 + x * T, py = v.y + b * 11 + y * T; if (px < 0 || py < 0 || px >= W || py >= W) continue; const n = tileOf(px, py), far = Math.hypot(x, y); if (d[n] < 9999 && far < gd) { gd = far; goal = n; } }
    if (goal < 0) return { side, ok: false }; const path = [goal]; let c = goal; while (c !== from) { const x = c % N, y = c / N | 0; let b = c; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, w = y + dy, n = w * N + u; if (u < 0 || w < 0 || u >= N || w >= N || d[n] >= d[b] || dx && dy && (d[y * N + u] === 9999 || d[w * N + x] === 9999)) continue; b = n; } if (b === c) break; c = b; path.unshift(c); }
    let wood = 0, all = 0; for (let k = 2; k < 9; k++) for (let j = -2; j <= 2; j++) { const px = v.x + a * k * T * .7 + b * j * T, py = v.y + b * k * T * .7 + a * j * T; if (px > 0 && py > 0 && px < W && py < W) { all++; if (S.map[tileOf(px, py)] === WOOD) wood++; } }
    return { side, ok: true, path, tiles: path.length - 1, forest: wood / all > .28 };
  });
}
export { N, T, W, DT, SQUAD, GRASS, WOOD, ROCK, HOUSE, LINE, SHIELD, CHARGE, VOLLEY, REACH, PEACE, KIND, TYPES, HOMES, ORBIT, NAMES, solid, rng, spots, land, huts, flood, field, tileOf, steer, trail, clearPath, SIDES, plan };
