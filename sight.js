/* Shield Isles. What the commander sees, and what is left out because he cannot see it.

   1. The camera moves first, then its view cone (FR) is cut, then everything else is drawn. So nothing is a frame late when you turn fast.
   2. Outside the cone: trees, rocks, men, villagers, castles (in quarters), ivy, grass, flowers and sparks are skipped.
   3. Behind something solid: men, trees and castles behind a mountain or a castle wall are skipped.
   4. In the way: a tree or a rock between the camera and the leader, or right in front of the lens, melts away down to its foot, and its leaves are not drawn at all.
      A castle wall never melts. It brings the camera in closer, or up over the top, instead.
   The time this saves goes into thicker grass, further out, and more detail on what is in view. */
const saw = { men: 0, menOut: 0, menHid: 0, sparks: 0, sparksOut: 0, parts: 0, partsOut: 0, veiled: 0, draws: 0, tris: 0 }; let beatN = 0;
function aim(me, al, dt) {
  camera(me, al, dt); cam.updateMatrixWorld(); M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(M4); beatN++; for (const k in saw) if (k !== 'draws' && k !== 'tris') saw[k] = 0;
}
const inView = (x, y, z, r) => { BS.center.set(x, y, z); BS.radius = r; return !dev.cull || FR.intersectsSphere(BS); };

/* ---------- Castle walls as things that hide ---------- */
const blocks = new Map(); // for each plan: solid pieces from the ground up, thick and tall enough to hide a man
function blocksOf(tier) { let l = blocks.get(tier); if (!l) blocks.set(tier, l = War.built(tier).list.filter(c => c.y0 < .06 && c.y1 > 1.7 && Math.min(c.x1 - c.x0, c.z1 - c.z0) > .2 && Math.max(c.x1 - c.x0, c.z1 - c.z0) > 1.2).map(c => ({ ...c, top: c.walk || c.rad ? c.y1 : c.y1 - .35 }))); return l; }
function through(c, a, b) { // how far along the line from a to b it meets this block, or 2 if it does not
  let ax = a[0], az = a[2], dx = b[0] - ax, dz = b[2] - az, t0 = 0, t1 = 1; const dy = b[1] - a[1];
  if (c.rad) { const X = ax - (c.x0 + c.x1) / 2, Z = az - (c.z0 + c.z1) / 2, A = dx * dx + dz * dz, B0 = X * dx + Z * dz, q0 = B0 * B0 - A * (X * X + Z * Z - c.rad * c.rad); if (q0 <= 0 || !A) return 2; const s = Math.sqrt(q0); t0 = Math.max(0, (-B0 - s) / A); t1 = Math.min(1, (-B0 + s) / A); if (t0 >= t1) return 2; }
  else { let x0 = c.x0, x1 = c.x1, z0 = c.z0, z1 = c.z1; if (c.hx) { const X = ax - c.cx, Z = az - c.cz, u = dx, w = dz; ax = X * c.k - Z * c.n; az = X * c.n + Z * c.k; dx = u * c.k - w * c.n; dz = u * c.n + w * c.k; x0 = -c.hx; x1 = c.hx; z0 = -c.hz; z1 = c.hz; }
    for (const [p, d, lo, hi] of [[ax, dx, x0, x1], [az, dz, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return 2; continue; } const u = (lo - p) / d, w = (hi - p) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); if (t0 >= t1) return 2; } }
  const y = Math.max(a[1] + dy * t0, a[1] + dy * t1), low = Math.min(a[1] + dy * t0, a[1] + dy * t1); if (low >= c.top) return 2; if (y < c.top) return t0; return dy ? Math.max(t0, Math.min(t1, (c.top - a[1]) / dy)) : 2;
}
const V3A = [0, 0, 0], V3B = [0, 0, 0];
function wallAt(v, x0, y0, z0, x1, y1, z1, thick = 0) { // the first wall of this castle on the line, 2 if none
  const g = gy(v.x, v.y); [V3A[0], V3A[2]] = War.fortIn(v, x0, z0); [V3B[0], V3B[2]] = War.fortIn(v, x1, z1); V3A[1] = y0 - g; V3B[1] = y1 - g; let t = 2; for (const c of blocksOf(War.fort(v))) { if (thick && Math.min(c.x1 - c.x0, c.z1 - c.z0) < thick) continue; const k = through(c, V3A, V3B); if (k < t) { t = k; if (!thick) return t; } } return t;
}
function walled(x, z, top, half) { // wholly behind one castle's walls: the head, saw from the camera, and both shoulders
  const C = cam.position, L = Math.hypot(x - C.x, z - C.z) || 1, sx = -(z - C.z) / L * half, sz = (x - C.x) / L * half; if (L < 9) return false;
  for (const v of FORTS.shown) { const k = Math.max(0, Math.min(1, ((v.x - C.x) * (x - C.x) + (v.y - C.z) * (z - C.z)) / (L * L))); if (Math.hypot(C.x + (x - C.x) * k - v.x, C.z + (z - C.z) * k - v.y) > v.fe * 1.45) continue; if ([0, -1, 1].every(e => wallAt(v, C.x, C.y, C.z, x + sx * e, top, z + sz * e) < .985)) return true; } return false;
}
/* A man is checked for walls and mountains every few frames, each in his turn */
function hidden(u, x, z, d) { if (!dev.cull || d < 12) return u.unseen = false; if ((beatN + u.id) % 6 === 0 || u.unseen == null) u.unseen = d > 24 && behindRock(x, z, (u.gy || 0) + 1.8, .5) || walled(x, z, (u.gy || 0) + (u.k > 3 ? 3.6 : 2.3), .55); return u.unseen; }
/* One of his own standing right between the lens and him is left out, he would only see that man's back */
function inLine(u, x, z) { if (over || u.t || u.g >= 0 || inDuel() || mode !== 'play') return u.line = false; const C = cam.position, ax = look.x - C.x, az = look.z - C.z, L = ax * ax + az * az, k = ((x - C.x) * ax + (z - C.z) * az) / L, off = Math.hypot(x - C.x - ax * k, z - C.z - az * k); return u.line = k > -.05 && L * k * k < (u.line ? 1.7 : 1.2) && off < .8; }

/* A villager, a hen: in view, not against the lens, not behind a wall */
function sees(f, x, y, z) { if (!dev.cull) return true; saw.men++; if (!FR.containsPoint(V.set(x, y, z))) { saw.menOut++; return false; } const d = Math.hypot(x - cam.position.x, z - cam.position.z); if ((beatN + f.c * 3 + (f.hen ? 1 : 0)) % 8 === 0) f.off = walled(x, z, y + .8, .4); if (d < 2 || f.off && d > 9) { saw.menHid++; return false; } return true; }

/* ---------- Things in the way ---------- */
/* t: a tree or a rock. Its middle, its size. It fades while it stands between the lens and the leader, or fills the lens. */
function veil(t, y, r, d, dt) {
  let want = 0; if (d < r + 13 && mode === 'play' && view.mix < .3) { const E0 = cam.position, M0 = manU.value, ax = M0.x - E0.x, ay = M0.y - E0.y, az = M0.z - E0.z, bx = t.x - E0.x, by = y - E0.y, bz = t.z - E0.z, k = Math.max(0, Math.min(1.02, (bx * ax + by * ay + bz * az) / (ax * ax + ay * ay + az * az))), off = Math.hypot(bx - ax * k, by - ay * k, bz - az * k), away = Math.hypot(bx, by, bz), slack = t.go > .5 ? 1.15 : 1;
    if (k < 1 && off < (r * .86 + .55) * slack || d < r * 2.5 * slack && (bx * ax + bz * az) / (Math.hypot(bx, bz) * Math.hypot(ax, az) || 1) > .3 || away < r * 1.15 * slack) want = 1; }
  const go = t.go || 0; if (go === want) return go; t.go = Math.abs(want - go) < .03 ? want : go + (want - go) * (1 - Math.exp(-dt * (want ? 11 : 5))); return t.go;
}
/* Castle walls are solid: the camera never looks through one. It hangs on a boom from his head. If a wall, a floor or a roof is in the way
   the boom swings upwards to look over it, and is drawn in as far as it must be. Quick to come, slow to leave, so it never jitters. */
const roomFor = () => S.vil.filter(v => Math.hypot(v.x - look.x, v.y - look.z) < (v.fe || 8) * 1.45 + 10).map(v => [v, FORTS.blocks9(v)]).filter(p => p[1]);
function boom(l, hx, hy, hz, x, y, z) { // how much of the boom is free, 1 if all of it. Checked with a little room to all sides
  const L = Math.hypot(x - hx, y - hy, z - hz) || 1, nx = -(z - hz) / L, nz = (x - hx) / L; let t = 1; for (const [s, e] of [[-.28, 0], [.28, 0], [0, .24], [0, -.24]]) for (const [v, b] of l) { const g = gy(v.x, v.y), fo = v.fo, a = fo ? War.fortIn(v, hx + nx * s * .4, hz + nz * s * .4) : [hx + nx * s * .4 - v.x, hz + nz * s * .4 - v.y], c = fo ? War.fortIn(v, x + nx * s, z + nz * s) : [x + nx * s - v.x, z + nz * s - v.y], y0 = hy - g, y1 = y + e - g; let open = false; for (let d = .35; d < L * t; d += .14) { const k = d / L; if (!b.full(a[0] + (c[0] - a[0]) * k, y0 + (y1 - y0) * k, a[1] + (c[1] - a[1]) * k)) open = true; else if (open || d > .9) { t = Math.min(t, k); break; } } }
  return t < 1 ? Math.max(.12, t - .24 / L) : 1;
}
/* Is there something solid at this spot? Is there a roof over his head, and does the floor he stands on end just ahead? */
const hard9 = (l, x, y, z) => l.some(([v, b]) => { const g = y - gy(v.x, v.y), a = v.fo ? War.fortIn(v, x, z) : [x - v.x, z - v.y]; return b.full(a[0], g, a[1]); });
const roof9 = (l, x, y, z) => { let n = 0; for (const [a, c] of [[0, 0], [.75, 0], [-.75, 0], [0, .75], [0, -.75]]) for (let h = 2.2; h < 5.4; h += .27) if (hard9(l, x + a, y + h, z + c)) { n++; break; } return n / 5; };
const brink9 = (l, x, y, z, fx, fz) => { for (const d of [1, 1.6, 2.3, 3]) { let deck = false; for (const h of [.3, .05, -.2, -.45]) if (hard9(l, x + fx * d, y + h, z + fz * d)) { deck = true; break; } if (!deck) return y - War.height(x + fx * d, z + fz * d) > 1.4 ? 1 : 0; } return 0; };
/* Under a roof up in a tower, or where the walls leave the camera no room, you look through his own eyes */
const den = { x: 0, z: 0, y: 0, a: 9, n: 0, want: 0, edge: 0, tall: 1.8 };
function indoors(me, x, z, dt) {
  const on = me && !view.sea && !over && mode === 'play' && !inDuel(), up = (me?.h || 0) > 1, y = view.g; if (!on) { den.want = den.edge = 0; den.a = 9; }
  else if (++den.n > 7 || Math.hypot(x - den.x, z - den.z) > .22 || Math.abs(y - den.y) > .2 || Math.abs(Math.sin((view.yaw - den.a) / 2)) > .12) { // looked up again only when he has moved or turned
    den.x = x; den.z = z; den.y = y; den.a = view.yaw; den.n = 0; den.want = den.edge = 0; den.tall = 1.8; const l = roomFor(); if (l.length) { /* under low beams he stoops a little */ for (let h = 1.3; h < 2.5; h += .12) { let c = 0; for (const [a, b] of [[0, 0], [.45, 0], [-.45, 0], [0, .45], [0, -.45]]) if (hard9(l, x + a, y + h, z + b)) c++; if (c > 2) { den.tall = Math.max(1.3, Math.min(1.8, h - .38)); break; } }
      const free = (view.arm ?? 1) * Math.hypot(view.d, view.h), roof = roof9(l, x, y, z); den.want = roof >= .6 && (up || free < (view.fpOn ? 3 : 2.2)) || free < (view.fpOn ? 1.9 : 1.25) ? 1 : 0; if (up) den.edge = brink9(l, x, y, z, Math.cos(view.yaw), Math.sin(view.yaw)); } }
  view.stand = (view.stand ?? 1.8) + (den.tall - (view.stand ?? 1.8)) * (1 - Math.exp(-dt * 8)); view.room = Math.max(0, Math.min(.3, (view.room || 0) + (den.want ? dt : -dt))); if (view.room >= .16 && den.want) view.fpOn = 1; else if (view.room <= .02) view.fpOn = 0; const t = view.fpOn ? 1 : 0; view.fp = (view.fp || 0) + (t - (view.fp || 0)) * (1 - Math.exp(-dt * 11)); if (Math.abs(t - view.fp) < .015) view.fp = t; view.edge = (view.edge || 0) + (den.edge - (view.edge || 0)) * (1 - Math.exp(-dt * 4)); view.high = (view.high || 0) + ((up ? 1 : 0) - (view.high || 0)) * (1 - Math.exp(-dt * 3));
}
let reelT = 0, reelN = 0;
function reel(hx, hy, hz, p, dt) {
  if (view.fp === 1) { reelT += dt; if (++reelN % 6) return; dt = Math.min(.2, reelT); } reelT = 0; // while he looks through his own eyes, the room behind him is only checked now and then
  const l = view.sea ? [] : roomFor(), dx = p.x - hx, dy = p.y - hy, dz = p.z - hz, R = Math.hypot(dx, dy, dz) || 1, D = Math.hypot(dx, dz) || 1, e0 = Math.atan2(dy, D), at = up => { const e = Math.min(Math.max(.95, e0), e0 + up), c = Math.cos(e) * R / D; return [hx + dx * c, hy + Math.sin(e) * R, hz + dz * c]; };
  let best = 0, up = 0; if (l.length) for (const u of [0, .2, .4]) { const t = boom(l, hx, hy, hz, ...at(u)), q = t - u * .22 + (Math.abs(u - (view.up || 0)) < .16 ? .07 : 0); if (q > best) { best = q; up = u; } if (t > .97 && !u) break; } const now = view.up || 0; view.up = now + (up - now) * (1 - Math.exp(-dt * (up > now ? 6 : 2)));
  const q9 = view.up > .004 ? at(view.up) : [p.x, p.y, p.z], want = l.length ? boom(l, hx, hy, hz, ...q9) : 1, a = view.arm ?? 1; view.arm = want < a ? Math.min(a, want + (a - want) * Math.exp(-dt * 16)) : a + (want - a) * (1 - Math.exp(-dt * 2)); if (view.arm > .997 && view.up < .004) return; p.set(hx + (q9[0] - hx) * view.arm, hy + (q9[1] - hy) * view.arm, hz + (q9[2] - hz) * view.arm);
  // close in, it looks past his shoulder on the side that has room, so his helmet does not fill the screen
  const k = Math.max(0, Math.min(1, (.62 - view.arm) / .35)), rx = dz / D, rz = -dx / D; let side = 0; if (k > 0) for (const s of [1.05, -1.05, .7, -.7]) if (boom(l, hx, hy + .1, hz, p.x + rx * s * 1.2, p.y + .12, p.z + rz * s * 1.2) === 1) { side = Math.sign(s) * Math.min(Math.abs(s), view.arm * R * .75) * k; break; } view.sd = (view.sd || 0) + (side - (view.sd || 0)) * (1 - Math.exp(-dt * 6)); p.x += rx * view.sd; p.z += rz * view.sd; p.y += .12 * Math.abs(view.sd);
}

/* ---------- Grass and flowers: patches of meadow, each made once and kept ---------- */
/* Every blade has a rank. Close by all of them stand, further out only the first few, and each grows in or sinks away by itself. */
const CH = 8, BLADES = 250, PETALS = 34, plots = new Map(), rankG = new THREE.InstancedBufferAttribute(new Float32Array(GRASS), 1), rankF = new THREE.InstancedBufferAttribute(new Float32Array(FLOW), 1); let plotKey = '';
grassI.geometry.setAttribute('gone', rankG); flowI.geometry.setAttribute('gone', rankF);
const thin = (d, V = reachU.value) => { const s = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; return V.y * (1 - .6 * s(V.z, V.w, d)) * (1 - s(V.x - 9, V.x, d)); };
function plot(ci, cj) {
  const key = ci + ',' + cj; let p = plots.get(key); if (p) return p; const x0 = ci * CH, z0 = cj * CH, G = [], F = [], fl = biome().flowers, H0 = War.hills(); let top = 0;
  const at = (a, c) => { const i = (Math.min(255, Math.max(0, (c + PAD) / SPAN * 256 | 0)) * 256 + Math.min(255, Math.max(0, (a + PAD) / SPAN * 256 | 0))) * 4; return [grainOf[i], grainOf[i + 1], grainOf[i + 2]]; };
  for (let n = 0; n < BLADES; n++) { const h = hash(ci * 977 + n, cj * 613 - n), a = x0 + hash(n * 7 + ci * 131, cj + 5) * CH, c = z0 + hash(n * 13 + cj * 171, ci + 9) * CH; if (a < -PAD || c < -PAD || a > W + PAD || c > W + PAD) continue; const tl = S.map[Math.min(N - 1, Math.max(0, c / T | 0)) * N + Math.min(N - 1, Math.max(0, a / T | 0))], gh = War.height(a, c), px = at(a, c); if (tl === War.RIVER || tl === War.BRIDGE || tl === War.CLIFF || tl >= War.SEA || War.zone(S, a, c, 2.7) || !(S.gen > 3) && gh > 0 && (gh < War.HILL.h || H0.some(H => Math.hypot(H.x - a, H.y - c) < 5.4)) || (S.gen > 3 || !gh) && px[0] > px[1] * 1.1) continue;
    const s = .75 + h * .7; top = Math.max(top, gh); G.push([M4.compose(V.set(a, gh, c), Q.setFromAxisAngle(V2.set(0, 1, 0), h * 6.28), V2.set(s * 1.25, s, s * 1.25)).elements.slice(), COL.setRGB(px[0] / 255, px[1] / 255, px[2] / 255).convertSRGBToLinear().toArray()]);
    if (F.length < PETALS && Math.sin(a * .21 + 1.3) + Math.sin(c * .27) + Math.sin((a + c) * .13) > .5 && hash(n + 31, ci * 3 + cj * 11) < .3) F.push([M4.compose(V.set(a + .2, gh, c + .2), Q.setFromAxisAngle(V2.set(0, 1, 0), h * 6.28), V2.set(s * 1.25, s * 1.15, s * 1.25)).elements.slice(), lin(fl[(Math.floor(a / 7) * 3 + Math.floor(c / 9) + (h < .2) + 90) % fl.length]).toArray()]); }
  const pack2 = (l, max) => ({ n: l.length, m: Float32Array.from(l.flatMap(q => q[0])), c: Float32Array.from(l.flatMap(q => q[1])), r: Float32Array.from(l, (_, i) => i / max) }); p = { x: x0 + CH / 2, z: z0 + CH / 2, y: top, g: pack2(G, BLADES), f: pack2(F, PETALS) }; if (plots.size > 220) for (const k of plots.keys()) { plots.delete(k); if (plots.size < 170) break; } plots.set(key, p); return p;
}
function meadow(x, z, on) {
  grassI.visible = flowI.visible = on; if (!on) return; const C = cam.position; if (near0[0] > 1e8) { plots.clear(); plotKey = ''; near0 = [x, z, q]; } reachU.value.set(...[[46, 1, 15, 34], [40, .95, 13, 30], [32, .72, 10, 24], [24, .5, 8, 18], [16, .3, 6, 13]][q]); const R = reachU.value.x, l = []; let made = 0, key = q + '', skip = false;
  for (let j = Math.floor((C.z - R) / CH); j <= (C.z + R) / CH; j++) for (let i = Math.floor((C.x - R) / CH); i <= (C.x + R) / CH; i++) { const a = (i + .5) * CH, c = (j + .5) * CH, d = Math.max(0, Math.hypot(a - C.x, c - C.z) - CH * .71); if (d > R) continue; if (!inView(a, 1, c, CH * .71 + .8)) continue; if (!plots.has(i + ',' + j) && plots.size > 12 && made++ > 2) { skip = true; continue; } /* a few new patches a frame, so walking never stutters */ const p = plot(i, j); if (dev.cull && p.y > 0 && !inView(a, p.y, c, CH)) continue; const k = Math.ceil(thin(d) * 12) / 12; if (!k) continue; l.push([d, p, k]); key += '|' + i + ',' + j + ',' + k; }
  if (key === plotKey) return; plotKey = skip ? '' : key; l.sort((a, b) => a[0] - b[0]); let n = 0, f = 0; const lay = (m, r, o, at, k, max, cap) => { const c = Math.min(cap - at, Math.min(o.n, Math.ceil(max * k))); if (c <= 0) return at; m.instanceMatrix.array.set(o.m.subarray(0, c * 16), at * 16); m.instanceColor.array.set(o.c.subarray(0, c * 3), at * 3); r.array.set(o.r.subarray(0, c), at); return at + c; };
  for (const [, p, k] of l) { n = lay(grassI, rankG, p.g, n, k, BLADES, GRASS); f = lay(flowI, rankF, p.f, f, k, PETALS, FLOW); } for (const [m, r, c] of [[grassI, rankG, n], [flowI, rankF, f]]) { m.count = c; m.instanceMatrix.updateRange.count = c * 16; m.instanceColor.updateRange.count = c * 3; r.updateRange.count = c; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = r.needsUpdate = true; } grassN = n;
}

/* ---------- The proof: a second camera high above, looking at what the first one asked for ---------- */
const TOPC = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400), CONE = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)), new THREE.LineBasicMaterial({ color: '#ffd45e', fog: false, depthTest: false })); CONE.frustumCulled = false; CONE.visible = false; CONE.renderOrder = 9; scene.add(CONE);
function peek() {
  if (!S?.arena || !dev.peek || over || mode !== 'play') return; const w = Math.min(wpx * .46, 330), h = Math.min(w, hpx * .36), k = 52, p = CONE.geometry.attributes.position, y = (view.g || 0) + 1, tn = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, a = [Math.cos(view.yaw), Math.sin(view.yaw)], C = cam.position; let i = 0; for (const s of [-1, 1]) { p.setXYZ(i++, C.x, y, C.z); p.setXYZ(i++, C.x + (a[0] - a[1] * s * tn) * 90, y, C.z + (a[1] + a[0] * s * tn) * 90); } p.setXYZ(i++, look.x - 1, y, look.z); p.setXYZ(i++, look.x + 1, y, look.z); p.setXYZ(i++, look.x, y, look.z - 1); p.setXYZ(i++, look.x, y, look.z + 1); p.needsUpdate = true; CONE.visible = true;
  TOPC.left = -k; TOPC.right = k; TOPC.top = k * h / w; TOPC.bottom = -k * h / w; TOPC.position.set(look.x + a[0] * 26, 200, look.z + a[1] * 26); TOPC.up.set(a[0], 0, a[1]); TOPC.lookAt(TOPC.position.x, 0, TOPC.position.z); TOPC.updateProjectionMatrix(); const f = scene.fog, c = clearU.value; scene.fog = null; clearU.value = 0; sky.visible = false; const X = wpx - w - 10, Y = hpx * .5 - h / 2; gl.setScissorTest(true); gl.setScissor(X, Y, w, h); gl.setViewport(X, Y, w, h); gl.clearDepth(); gl.render(scene, TOPC); gl.setScissorTest(false); gl.setViewport(0, 0, wpx, hpx); scene.fog = f; clearU.value = c; sky.visible = true; CONE.visible = false;
}
