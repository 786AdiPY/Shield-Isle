/* Shield Isles. Terrain: mountain plateaus, the far range, rivers with real current, bridges, and the castles that grow on top. */
/* ---------- How high things stand ---------- */
let spans = [];
function gy(x, z) { // ground under a pair of feet: up the mountain, down in the water, or on a bridge
  const h = War.height(x, z); if (h > (S.gen > 3 ? .02 : 0)) return h; if (coastal()) return bed(War.coast(x, z)); const t = S.map[Math.min(N - 1, Math.max(0, z / T | 0)) * N + Math.min(N - 1, Math.max(0, x / T | 0))]; if (t !== War.RIVER && t !== War.BRIDGE) return 0;
  for (const b of spans) { const dx = x - b.x, dz = z - b.y, a = Math.cos(b.a) * dx + Math.sin(b.a) * dz, s = Math.cos(b.a) * dz - Math.sin(b.a) * dx, k = a / b.l * 2; if (Math.abs(s) < 1.5 && Math.abs(k) < 1.05) return .1 + .42 * Math.max(0, 1 - k * k); }
  let d = 9; for (const p of War.rivers(S.type, S.seed)) for (let i = 0; i < p.length; i += 1) { const q = Math.hypot(p[i][0] - x, p[i][1] - z); if (q < d) d = q; } return d > 1.6 ? 0 : -.34 * Math.min(1, (1.6 - d) * 1.4);
}
/* ---------- Mountains under villages ---------- */
function plateau(H, b, r) {
  const L = War.HILL, A0 = 132, rad = [0, 3, 6, 8.2, 8.9, 9.5, 10.3, 11.3, 12.4, 13.4, 14.4, 15.5, 16.4], P = [], n1 = r() * 6, n2 = r() * 6, snow = War.TYPES.find(t => t.id === S.type).biome === 3;
  const ramp = a => { let best = 9; for (const q of H.ramps) { const d = Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))); if (d < best) best = d; } return best; };
  const at = (j, i) => { const a = i / A0 * 6.28319, q0 = rad[j], da = ramp(a), side = q0 * Math.sin(Math.min(1.5, da)), on = da < 1 && side < 2.9; let q = q0, y; if (j < 4) y = L.h; else if (on) y = L.h * Math.max(0, Math.min(1, (L.foot - q0) / (L.foot - L.r))) - (j > 11 ? .06 : 0); else { const k = (q0 - 8.9) / 6.3, bulge = Math.sin(a * 6 + n1) * .7 + Math.sin(a * 13 + n2 + j * .5) * .5 + Math.sin(a * 31 + j) * .34 + Math.sin(a * 47 + n1 + j * 2) * .2, step = [0, 0, 0, 0, 0, .1, .22, .5, .62, .86, .94, 1.02, 1.05][j]; y = L.h * (1 - step) + (j > 4 && j < 10 ? bulge * .5 : 0); q = q0 + (j > 4 ? bulge * .8 * (1 - k * .3) : 0) - (j > 5 && j < 10 ? .7 : 0); } return [H.x + Math.cos(a) * q, y, H.y + Math.sin(a) * q, on ? 1 : 0]; };
  const pos = [], col = [], cg = lin(b.base), cp = lin(b.path), cs = [lin('#a9a294'), lin('#8f897d'), lin('#b8ae98')], wh = lin('#f4f7fb'); const tri = (a, b2, c, j, i) => { const my = (a[1] + b2[1] + c[1]) / 3, on = (a[3] + b2[3] + c[3]) > 1; V.set(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]).cross(V2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(); const up = Math.abs(V.y);
    if (j < 3) COL.copy(cp); else if (j < 4) COL.copy(cg); else if (on) COL.copy(cp).multiplyScalar(.96); else { const an = i / A0 * 6.283, nz = Math.sin(an * 9 + my * .7 + n1) * .5 + Math.sin(an * 23 + my * 1.6 + n2) * .3 + Math.sin(an * 4 - my + n2) * .4; COL.copy(cs[1]).lerp(cs[nz > 0 ? 0 : 2], Math.min(1, Math.abs(nz))).multiplyScalar(.74 + my * .075); if (up > .76) COL.lerp(cg, Math.min(.5, (up - .76) * 3)); } if (snow && !on && j > 3) COL.lerp(wh, Math.max(0, Math.min(.75, (my - 2.2) * .4 + (up - .5) * .5))); COL.multiplyScalar(.94 + r() * .1); const base = COL.clone(); for (const p of [a, b2, c]) { pos.push(p[0], p[1], p[2]); if (j < 4) { const q = Math.hypot(p[0] - H.x, p[2] - H.y), an = Math.atan2(p[2] - H.y, p[0] - H.x), z = Math.sin(an * 5 + n1) * .9 + Math.sin(an * 11 + n2) * .6, k = Math.max(0, Math.min(1, (q + z - 4.4) / 3)); COL.copy(cp).lerp(cg, Math.min(1, p[3] && q > 7 ? k * .3 : k)).multiplyScalar(.95 + .05 * Math.sin(an * 17 + q * 3)); if (snow && q > 4) COL.lerp(wh, .8 * k); } else COL.copy(base); col.push(COL.r, COL.g, COL.b); } };
  for (let j = 0; j < rad.length - 1; j++) for (let i = 0; i < A0; i++) { const a = at(j, i), c = at(j, i + 1), d = at(j + 1, i), e = at(j + 1, i + 1); if (j) tri(a, c, d, j, i); tri(c, e, d, j, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
/* A hill you can walk up. It wears the same painted ground as the plain, so the roads run on without a seam */
function torMesh(H) {
  const L = War.torNow(), R1 = L.foot + 1.6, n = Math.ceil(R1 * 2 / .85), P = [], U = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = H.x - R1 + i / n * R1 * 2, z = H.y - R1 + j / n * R1 * 2, h = War.height(x, z); P.push(x, h > .02 ? h + .012 : -.12, z); U.push((x + PAD) / SPAN, 1 - (z + PAD) / SPAN); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1], P[d * 3 + 1]) < 0) continue; (i + j) % 2 ? ix.push(a, c, b, b, c, d) : ix.push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/* The far range: jagged peaks with snow, all in one mesh */
function range(b, r) { const isles = S.type === 'isles', M0 = isles ? 13 : 46;
  const pos = [], col = [], rock = lin(mixc('#8b8c93', b.haze, .25)), foot = lin(mixc(b.base, b.haze, .25)), wh = lin('#fbfcff'); for (let n = 0; n < M0; n++) {
    const a = n / M0 * 6.283 + r() * (isles ? .4 : .1), q = W * .76 + (isles ? 70 : 26) + r() * 62, X = W / 2 + Math.cos(a) * q, Z = W / 2 + Math.sin(a) * q, h = (20 + r() * 34 * (q > W * .76 + 50 ? 1.25 : .8)) * (isles ? .72 : 1), w = h * (.62 + r() * .35), M = 11, lv = [[0, 1], [.2, .72], [.45, .47], [.72, .22], [1, 0]], s = r() * 9; const P = lv.map(([y, k], j) => Array.from({ length: M }, (_, i) => { const t = i / M * 6.283, f = k * w * (1 + (j ? .22 : .1) * Math.sin(i * 2.3 + s + j)) + (j === 4 ? .2 : 0); return [X + Math.cos(t) * f, h * (y + (j && j < 4 ? .05 * Math.sin(i * 3.1 + s) : 0)) - 1.5, Z + Math.sin(t) * f]; }));
    const tri = (p, c, d) => { const y = (p[1] + c[1] + d[1]) / 3 / h; COL.copy(foot).lerp(rock, Math.min(1, y * 3)); if (y > .56 + Math.sin(p[0]) * .06 && h > 28) COL.lerp(wh, .9); COL.multiplyScalar(.9 + r() * .16); for (const v of [p, c, d]) { pos.push(...v); col.push(COL.r, COL.g, COL.b); } };
    for (let j = 0; j < 4; j++) for (let i = 0; i < M; i++) { const p = P[j][i], c = P[j][(i + 1) % M], d = P[j + 1][i], e = P[j + 1][(i + 1) % M]; tri(p, d, c); tri(c, d, e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}
/* ---------- Rivers ---------- */
const wetWidth = (i, s) => 1.75 + .32 * Math.sin(i * .21 + s) + .18 * Math.sin(i * .57);
function riverMesh(p, s) { // a ribbon along the bed, wide and narrow in turn. uv.x runs across, uv.y downstream.
  const l = p.map(q => [...q]), far = (a, b) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / d * 34, a[1] + (a[1] - b[1]) / d * 34]; }; if (Math.min(l[0][0], l[0][1]) < 0 || Math.max(l[0][0], l[0][1]) > W) l.unshift(far(l[0], l[1])); const z = l.length - 1; if (Math.min(...l[z]) < 0 || Math.max(...l[z]) > W) l.push(far(l[z], l[z - 1]));
  const pos = [], uv = [], ix = [], nor = []; let run = 0; l.forEach((q, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, w = wetWidth(i, s) + .35; if (i) run += Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]); for (const k of [-1, 0, 1]) { pos.push(q[0] + nx * w * k, .035, q[1] + nz * w * k); uv.push((k + 1) / 2, run); nor.push(0, 1, 0); } if (i) { const n = (i - 1) * 3; ix.push(n, n + 3, n + 1, n + 1, n + 3, n + 4, n + 1, n + 4, n + 2, n + 2, n + 4, n + 5); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, riverM); m.keepMat = 1; m.renderOrder = 1; return m;
}
const waterC = { value: new THREE.Color() }, riverM = patch(new THREE.MeshLambertMaterial({ map: detailT, transparent: true, side: THREE.DoubleSide }), { sun: 1, map: `
float e = abs( vUv.x - .5 ) * 2., flow = vUv.y; vec2 w1 = vec2( vUv.x * .9, flow * .17 - wind * .16 ), w2 = vec2( vUv.x * 1.6 + .3, flow * .31 - wind * .27 );
float n1 = texture2D( grainU, w1 ).r, n2 = texture2D( grainU, w2 ).r, rip = n1 * .6 + n2 * .4 - .5, shore = e + rip * .55 + .05 * sin( flow * 1.9 + wind * 1.1 );
vec3 deep = vec3( .035, .15, .2 ), mid = vec3( .1, .33, .36 ), sand = vec3( .42, .35, .22 ); vec3 bed = mix( deep, mid, smoothstep( .1, .7, e + rip * .25 ) ); bed = mix( bed, sand, smoothstep( .66, .95, e ) * .75 );
vec3 toEye = normalize( eyeU - wPos ); vec3 wn = normalize( vec3( rip * .9, 1., ( n2 - .5 ) * .9 ) ); float fr = .06 + .8 * pow( clamp( 1. - dot( toEye, wn ), .001, 1. ), 3. ); bed = mix( bed, vec3( .55, .75, .9 ), fr * .75 );
float foam = smoothstep( .78, .86, shore ) * ( 1. - smoothstep( .93, .99, shore ) ) * .75 + smoothstep( .22, .3, rip ) * smoothstep( .5, .2, e ) * .35; bed = mix( bed, vec3( .93, .96, .95 ), foam );
vec3 hv = normalize( toEye + normalize( vec3( ${SUN.x}., ${SUN.y}., ${SUN.z}. ) ) ); bed += vec3( 1., .95, .8 ) * pow( clamp( dot( hv, wn ), .001, 1. ), 90. ) * .9; diffuseColor.rgb = clamp( bed * 1.12, 0., 2. ); diffuseColor.a = 1. - smoothstep( .9, 1., e + rip * .12 );` });
/* A little arched bridge: stone feet, timber deck, rails */
function bridgeParts(b) {
  const o = [], n = 12, L = b.l; for (let i = 0; i < n; i++) { const k = (i + .5) / n * 2 - 1, y = .1 + .42 * (1 - k * k); o.push([box(L / n * .92, .1, 2.7), i % 3 ? '#a9683a' : '#8a5532', k * L / 2, y - .05, 0, 0, 0, -k * .3]); }
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const k = i / 4 * 1.8 - .9, y = .1 + .42 * (1 - k * k); o.push([box(.13, .8, .13), TIM, k * L / 2, y + .36, s * 1.28]); if (i < 4) { const k2 = k + .225, y2 = .1 + .42 * (1 - k2 * k2); o.push([box(L * .235, .09, .1), '#a77950', k2 * L / 2, y2 + .68, s * 1.28, 0, 0, -k2 * .32]); } } for (const e of [-1, 1]) o.push([box(.75, .5, .5), QU2, e * L / 2, .16, s * 1.22], [box(.55, .26, .4), QU, e * L / 2, .52, s * 1.22]); }
  return o;
}
function terrain(b, r) { // everything above, for one land
  const out = []; spans = S.map.includes(War.BRIDGE) ? War.bridges(S.type, S.seed) : []; hillG = []; if (S.gen > 3) for (const H of War.hills()) { const m = new THREE.Mesh(torMesh(H), isle.groundM); m.keepMat = 1; out.push(m); } else for (const H of War.hills()) { const m = new THREE.Mesh(plateau(H, b, r), landM); m.keepMat = 1; hillG.push(m); out.push(m); }
  out.push(rangeM = range(b, r)); if (S.map.includes(War.RIVER)) War.rivers(S.type, S.seed).forEach((p, i) => out.push(riverMesh(p, i * 2.3))); for (const s of spans) { const m = new THREE.Mesh(trimmed(bridgeParts(s)), wallM); m.position.set(s.x, 0, s.y); m.rotation.y = -s.a; out.push(m); } return out;
}
let hillG = [], rangeM = null;

/* ---------- From hamlet to castle ---------- */
const grow = (ps, k) => ps.map(([g, c, x = 0, y = 0, z = 0, ...a]) => { const h = g.clone(); h.parameters = g.parameters; h.scale(k, k, k); return [h, c, x * k, y * k, z * k, ...a]; });
const STONE1 = '#c9b48c', crenels = (q, y, n, w = .26) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283; o.push([box(w, .26, .2), i % 2 ? QU : QU2, Math.sin(a) * q, y + .13, Math.cos(a) * q, 0, a]); } return o; };
const slit = (q, y, a, h = .5) => [[box(.2, h, .08), TIM, Math.sin(a) * q, y, Math.cos(a) * q, 0, a], [box(.12, h * .82, .1), '#ffe3a1', Math.sin(a) * q, y, Math.cos(a) * q, 0, a]];
const terrace = (q, h) => [[cyl(q, q * 1.07, h, 26), STONE1, 0, h / 2, 0], [cyl(q * 1.04, q * 1.04, .12, 26), QU, 0, h - .04, 0], ...crenels(q * .97, h, Math.round(q * 9))];
const stair = (z, h) => Array.from({ length: 5 }, (_, i) => [box(1.05, h * (5 - i) / 5, .24), i % 2 ? QU : QU2, 0, h * (5 - i) / 10, z + i * .2]);
const spire = (q, h, c, r, top) => [...tower(q, h, c, r, top), ...[0, 1.57, 3.14, 4.71].flatMap(a => slit(q * 1.0, h * .8, a + .4, .46)), ...slit(q, h * .42, .2, .5)];
const turret = (q, h) => [[cyl(q, q * 1.06, h, 16), STONE1, 0, h / 2, 0], [cyl(q * 1.2, q * 1.02, .3, 16), QU2, 0, h - .1, 0], ...crenels(q * 1.1, h + .05, 9, .24), ...slit(q, h * .62, .4), ...slit(q, h * .62, 2.5)];
function arcade(c, r) { // the open gallery with a battlement above it
  const o = []; for (const x of [-.72, 0, .72]) o.push([box(.26, 1.5, .26), QU2, x, .75, .62], [box(.36, .14, .36), QU, x, 1.5, .62]); o.push([box(1.8, 1.5, .7), PLB, 0, .75, -.15], [box(1.9, .2, 1.6), QU, 0, 1.62, .1], ...door(0, .21), [box(1.7, .95, .9), PLA, 0, 2.15, -.25], ...pane(-.45, 2.15, .21), ...pane(.45, 2.15, .21), ...shift(shingles(1.95, .95, 1.15, c, r), 0, -.25, 2.62)); for (let i = 0; i < 5; i++) o.push([box(.24, .24, .16), i % 2 ? QU : QU2, -.78 + i * .39, 1.84, .84]); return o;
}
function keepOf(l, c, own, seed) {
  const r = rnd(seed * 7 + 3), home = own >= 0, core = home ? palace(own, c) : null;
  if (l < 2) return home ? grow(core, .8) : [...grow(cottage(c, seed + 40), 1.3), ...bush(1.5, 1, .28)];
  if (l === 2) return core || hall(1, c, false);
  if (l === 3) return [...terrace(1.95, .45), ...stair(1.95, .45), ...shift(home ? grow(core, .98) : hall(2, c, true), 0, 0, .45), ...(home ? shift(spire(.42, 2.6, c, r, 1.4), -1.55, -1.1) : [])];
  const k = l === 5 ? 1 : .8, H = l === 5 ? 1.15 : .8, o = [...terrace(2.25, H), ...stair(2.25, H)];
  if (home) o.push(...shift(grow(core, l === 5 ? 1.08 : .98), 0, 0, H)); else o.push(...shift(grow([...shift(spire(.86, 3.3, c, r, 2.5), .55, -.35), ...shift(arcade(c, r), -.85, .35)], l === 5 ? 1.12 : .95), 0, 0, H));
  for (const [x, z, q, h, t] of l === 5 ? [[-1.75, -1.35, .5, 4.6, 1.9], [1.8, 1.05, .46, 3.1, 1.5], [1.65, -1.5, .42, 0, 0], [-1.85, 1.2, .42, 0, 0]] : [[-1.7, -1.35, .46, 3.4, 1.6], [1.75, 1.15, .42, 0, 0]]) o.push(...shift(h ? spire(q, h, c, r, t) : turret(q, H + 1.5 * k), x, z)); if (l === 5) for (const s of [-1, 1]) o.push([box(.5, 1.5, .05), c, s * .95, .2 + H * .5, 2.31 - .06 * 1, -.05]); return o;
}
/* Ring wall: fence, low stone, high stone with towers, then a castle wall with gatehouses on all four roads */
function ringWall(w, l, c) {
  const o = []; if (!w) return o; const R = 4.25, n = 28; for (let i = 0; i < n; i++) { if (i % 7 === 0) continue; const a = i / n * 6.28319, x = Math.cos(a) * R, z = Math.sin(a) * R; if (l < 3) { o.push([cyl(.06, .07, .8, 6), TIM, x, .38, z], [box(.05, .09, .98), '#a77950', x, .32, z, 0, -a], [box(.05, .09, .98), '#a77950', x, .58, z, 0, -a]); continue; }
    const h = [0, .7, .85, 1.3, 1.6][w], gate = i % 7 === 1 || i % 7 === 6; o.push([box(.42, h, .99), i % 2 ? QU2 : STONE1, x, h / 2, z, 0, -a], [box(.54, .14, 1), QU, x, h + .03, z, 0, -a]); if (w > 2) { o.push([box(.16, .26, .42), QU, Math.cos(a) * (R + .2), h + .22, Math.sin(a) * (R + .2), 0, -a]); if (gate) o.push(...shift(w > 3 ? turret(.42, 2.3) : tower(.4, 1.7, c, rnd(i), .9), x, z)); } }
  if (w > 3) for (let k = 0; k < 4; k++) { const a = k * 1.5708, x = Math.cos(a) * R, z = Math.sin(a) * R; o.push([box(.5, .42, 1.3), STONE1, x, 2.35, z, 0, -a], [box(.6, .12, 1.4), QU, x, 2.6, z, 0, -a], [box(.05, .8, .5), c, Math.cos(a) * (R + .3), 2.05, Math.sin(a) * (R + .3), 0, -a]); } return o;
}
function settlement(v, i, c, own) {
  const l = Math.max(1, v.l), ham = FORTS.isHam(v), ps = ham ? [] : [...keepOf(l, c, own, i), ...ringWall(v.l ? Math.min(3, v.w + 1) : 0, v.l + (v.l > 1 ? 1 : 0), c)]; /* no walls round a village */ if (!ham) War.huts(i).forEach(([a, b], j) => ps.push(...shift(own === 3 ? ger(.92, c) : l > 2 ? townhouse(c, i * 5 + j + 2, j % 2 ? PLB : PLA) : cottage(c, i * 5 + j + 2, j % 2 ? PLB : PLA), a * T, b * T)));
for (const k in v.ft || {}) if (k !== 'port') ps.push(...feature(k, c, v)); return ps;
}
function townhouse(c, seed, wall) { const r = rnd(seed), h = 2.3 + r() * .4; return [[box(1.6, 1.1, 1.5), STONE1, 0, .55, 0], [box(1.78, h - 1.1, 1.68), wall, 0, 1.1 + (h - 1.1) / 2, 0], ...[-.8, -.27, .27, .8].map(x => [box(.09, h - 1.1, .06), TIM, x, 1.1 + (h - 1.1) / 2, .85]), [box(1.8, .1, .08), TIM, 0, 1.12, .85], [box(1.8, .1, .08), TIM, 0, h - .04, .85], ...shift(shingles(2.02, 1.35, 1.92, c, r), 0, 0, h), ...door(-.3, .76), ...pane(.42, .62, .76), ...pane(-.53, 1.72, .86), ...pane(.53, 1.72, .86), ...pane(.9, 1.7, 0, Math.PI / 2), [box(.32, 1.1, .32), QU2, .45, h + 1, -.4], ...bush(.95, 1, .26)]; }

/* The things you can build in a castle, and where each one stands around the hall */
const FSPOT = { farm: [0, 6.4], market: [6.4, -2.7], healer: [-1.3, -6.5], yard: [-6.3, -.2], tower: [6.1, 3.1] };
function feature(k, c, v) {
  const [X, Z] = FSPOT[k], o = [], awn = (x, z, col, turn) => { const p = [[box(1.5, .5, .7), '#a9683a', 0, .3, 0], [box(1.6, .08, .8), QU, 0, .58, 0]]; for (const a of [-.72, .72]) for (const b of [-.42, .42]) p.push([cyl(.04, .04, 1.5, 6), TIM, a, .75, b]); for (let i = 0; i < 6; i++) p.push([box(.27, .06, 1.15), i % 2 ? '#fff8e6' : col, -.68 + i * .272, 1.55, .04, .28]); for (let i = 0; i < 7; i++) p.push([new THREE.SphereGeometry(.09, 7, 5), ['#d8433b', '#e8a91f', '#7da25a'][i % 3], -.55 + i * .18, .7, .1 * (i % 2)]); return p.map(([g, q, a, b, d, ...r]) => [g, q, a + x, b, d + z, ...r]); };
  if (k === 'farm') { o.push(...shift(wheat(), 0, 0)); if (!v.hill) o.push(...shift(wheat(), 2.2, .1), ...shift(wheat(), -2.2, .1)); o.push([cyl(.05, .06, 1.3, 6), TIM, 1.1, .65, .9], [box(.9, .08, .08), TIM, 1.1, 1, .9], [new THREE.SphereGeometry(.17, 8, 6), '#e8c76a', 1.1, 1.36, .9], [cone(.26, .24, 9), TIM, 1.1, 1.55, .9]); }
  else if (k === 'market') o.push(...awn(0, -.9, c), ...awn(.2, 1, '#e8a91f'), [cyl(.22, .24, .5, 10), '#a9683a', -1.15, .25, 0], [cyl(.22, .24, .5, 10), '#8a5532', -1.2, .25, .55], [box(.45, .4, .45), '#a9683a', 1.15, .2, -.1, 0, .4]);
  else if (k === 'healer') o.push([box(1.7, 1.2, 1.4), PLA, 0, .6, 0], ...shift(shingles(1.95, .95, 1.65, '#7fae8a', rnd(5)), 0, 0, 1.2), ...door(-.35, .71), ...pane(.42, .7, .71), [box(.5, .5, .06), '#fffdf6', 0, 1.62, .86], [box(.36, .12, .08), '#d8433b', 0, 1.62, .87], [box(.12, .36, .08), '#d8433b', 0, 1.62, .87], [cyl(.42, .46, .5, 14), QU2, 1.6, .25, .3], [cyl(.34, .34, .06, 14), '#4f9fb5', 1.6, .5, .3], [cyl(.04, .04, 1.2, 6), TIM, 1.22, .75, .3], [cyl(.04, .04, 1.2, 6), TIM, 1.98, .75, .3], [cone(.62, .4, 4), '#7fae8a', 1.6, 1.5, .3, 0, .78], ...bush(-1.2, .5, .24));
  else if (k === 'yard') { for (const z of [-1.1, 0, 1.1]) o.push([cyl(.05, .06, 1, 6), TIM, 0, .5, z], [box(.09, .09, .6), TIM, 0, .68, z], [new THREE.SphereGeometry(.17, 8, 6), '#e8c76a', 0, 1.08, z]); for (const z of [-1.9, 1.9]) o.push([cyl(.5, .5, .1, 18), '#fff8e6', .1, .85, z, 0, 0, 1.45], [cyl(.32, .32, .12, 16), '#d8433b', .11, .85, z, 0, 0, 1.45], [cyl(.13, .13, .14, 12), '#ffc52e', .12, .85, z, 0, 0, 1.45], [box(.07, 1, .07), TIM, -.15, .45, z - .3, 0, 0, .2], [box(.07, 1, .07), TIM, -.15, .45, z + .3, 0, 0, .2]); }
  else for (const [x, z] of [[0, 0], [-12.1, .2]]) o.push(...shift([...turret(.62, 2.6), ...[0, 1.57, 3.14, 4.71].map(a => [cyl(.05, .05, 1, 6), TIM, Math.sin(a + .78) * .5, 3.2, Math.cos(a + .78) * .5]), [cone(.95, .9, 12), c, 0, 4.1, 0], [cone(.05, .28, 8), gold, 0, 4.66, 0]], x, z));
  return shift(o, X, Z);
}
