/* Shield Isles: scene, characters, land and village models, sound */
const $ = s => document.querySelector(s), { N, T, W, KIND } = War;
const TEAM = [{ n: 'You', c: '#2f6bff' }, { n: 'Boars', c: '#f0443e' }, { n: 'Hornets', c: '#ffb51f' }, { n: 'Ravens', c: '#8d4be0' }, { n: 'Locals', c: '#b98a5a' }, { n: 'Bandits', c: '#4a4a5e' }];
const BIOME = [
  { sky: '#8fd6e8', g: ['#8ccf4d', '#82c645'], leaf: ['#2f9e57', '#3db267'], rock: '#9aa3b5', cap: '#ffffff', water: '#3fa9e0', earth: '#b97a4b', tree: 0 },
  { sky: '#f6cf9a', g: ['#dcb648', '#d2a93e'], leaf: ['#e06a2c', '#c9432c'], rock: '#a08f86', cap: '#d9c7b4', water: '#3d9bb8', earth: '#8f5a3c', tree: 1 },
  { sky: '#ffd9a8', g: ['#f3d48b', '#edca7b'], leaf: ['#4fa364', '#3c9159'], rock: '#d18a5a', cap: '#e9ad78', water: '#2fbfc4', earth: '#cf9356', tree: 2 },
  { sky: '#a9c4ee', g: ['#eef4fb', '#e2ebf6'], leaf: ['#3f8f8b', '#5aa9a0'], rock: '#7f90b3', cap: '#ffffff', water: '#5fc3ee', earth: '#7d88a8', tree: 0 },
  { sky: '#e58a78', g: ['#6d5a6b', '#645162'], leaf: ['#d9503c', '#b83b3a'], rock: '#43394d', cap: '#ff8a3c', water: '#ff7a2b', earth: '#3b3040', tree: 0 }];
const ICON = {
  line: '<g fill="currentColor"><path d="M2 9h8v7l-4 5-4-5zM12 9h8v7l-4 5-4-5zM22 9h8v7l-4 5-4-5z"/></g>',
  wall: '<path d="M4 6l12-3 12 3v11c0 6-6 10-12 13C10 27 4 23 4 17z" fill="currentColor"/><path d="M16 8v16M9 14h14" stroke="#ffc52e" stroke-width="3.4"/>',
  charge: '<path d="M3 11h13V4l13 12-13 12v-7H3z" fill="currentColor"/>',
  volley: '<g stroke="currentColor" stroke-width="3" fill="none"><path d="M3 27L22 8M10 29L28 11"/></g><path d="M18 5l9-2-2 9zM24 12l7-3-2 8z" fill="currentColor"/>',
  squad: '<g fill="#2f6bff"><circle cx="8" cy="10" r="4"/><path d="M2 26v-6a6 6 0 0112 0v6z"/><circle cx="24" cy="10" r="4"/><path d="M18 26v-6a6 6 0 0112 0v6z"/></g><circle cx="16" cy="12" r="5" fill="#1b43ad"/><path d="M8 30v-6a8 8 0 0116 0v6z" fill="#1b43ad"/>',
  hold: '<path d="M7 3v26" stroke="currentColor" stroke-width="4"/><path d="M9 4h18l-5 6 5 6H9z" fill="currentColor"/>',
  sword: '<path d="M26 3l3 3-15 17-5-5z" fill="#8fa0b8"/><path d="M29 6L14 23l-2-2L28 5z" fill="#62728c"/><path d="M6 15l11 11-2 2L4 17zM8 22l3 3-5 5-3-3z" fill="#8a4f2a"/>',
  spear: '<path d="M4 28L22 10" stroke="#8a4f2a" stroke-width="4"/><path d="M29 3l-3 12-9-9z" fill="#8fa0b8"/><path d="M29 3l-3 12-4.500-4.500z" fill="#62728c"/>',
  bow: '<path d="M8 3c18 2 21 14 21 21" stroke="#8a4f2a" stroke-width="4" fill="none"/><path d="M8 3l21 21M4 28L20 12" stroke="#62728c" stroke-width="2"/><path d="M24 8l-2 8-6-6z" fill="#62728c"/>',
  atk: '<path d="M16 3l11 12h-7v14h-8V15H5z" fill="#f0443e"/>',
  arm: '<path d="M4 6l12-3 12 3v11c0 6-6 10-12 13C10 27 4 23 4 17z" fill="#8fa0b8"/><path d="M16 3l12 3v11c0 6-6 10-12 13z" fill="#62728c"/>'
};
const svg = k => `<svg viewBox="0 0 32 32" aria-hidden="true">${ICON[k]}</svg>`;
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Scene ---------- */
let gl;
try { gl = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }) } catch (e) { $('#play').textContent = 'This browser cannot draw 3D'; $('#play').disabled = true; throw e }
gl.outputEncoding = THREE.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 5, 220), YAW = Math.PI / 4;
scene.add(new THREE.HemisphereLight('#ffffff', '#b9a6c9', .72));
const sun = new THREE.DirectionalLight('#fff3d6', .72); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.001; sun.shadow.normalBias = .06; gl.shadowMap.autoUpdate = false;
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 130 }); scene.add(sun, sun.target);
// Ground shadows are drawn once for the area around the camera, then again only after it has moved on
const shadowAt = { x: 1e9, z: 1e9, r: 0 };
function bake(x, z, r, force) { if (!force && r === shadowAt.r && Math.abs(x - shadowAt.x) + Math.abs(z - shadowAt.z) < 11) return; Object.assign(shadowAt, { x, z, r }); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.far = 190; c.updateProjectionMatrix(); sun.position.set(x + 34, 82, z - 24); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld(); gl.shadowMap.needsUpdate = true; }

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), COL = new THREE.Color();
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cone = (r, h, n) => new THREE.ConeGeometry(r, h, n), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
// One flat-shaded geometry from [shape, color, x, y, z, rx, ry, rz] parts
function build(parts) {
  const pos = [], col = [];
  for (const [g, c, x = 0, y = 0, z = 0, a = 0, b = 0, d = 0] of parts) {
    const h = g.index ? g.toNonIndexed() : g; M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(a, b, d)), V2.set(1, 1, 1));
    const p = h.attributes.position.clone().applyMatrix4(M4); COL.set(c).convertSRGBToLinear();
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(COL.r, COL.g, COL.b); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.computeVertexNormals(); return o;
}
THREE.ColorManagement && (THREE.ColorManagement.legacyMode = true);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const teamCol = TEAM.map(t => new THREE.Color(t.c).convertSRGBToLinear()), WHITE = new THREE.Color(1, 1, 1), HURT = new THREE.Color(2.4, 2.2, 2.2);

/* Characters face +z. Part A takes the team colour, part B keeps its own. */
const w = '#ffffff', w2 = '#d4d4de', skin = '#f2b98a', steel = '#c9d3e2', steel2 = '#8e9bb3', wood = '#8a5532', dark = '#3a2c33', gold = '#ffc52e';
const helm = (y, s = 1) => [[box(.44 * s, .2 * s, .44 * s), steel, 0, y, 0], [box(.48 * s, .07, .5 * s), steel2, 0, y - .09, .02], [box(.09, .26, .06), steel2, .2 * s, y - .2, .2 * s], [box(.09, .26, .06), steel2, -.2 * s, y - .2, .2 * s]];
const face = y => [[box(.38, .34, .36), skin, 0, y, 0], [box(.055, .08, .02), dark, .09, y + .02, .185], [box(.055, .08, .02), dark, -.09, y + .02, .185]];
const BODY = [
  { a: [[box(.5, .42, .34), w, 0, .52, 0], [box(.56, .16, .4), w2, 0, .32, 0], [box(.09, .2, .5), w, 0, 1.34, 0]], b: [...face(.92), ...helm(1.14), [box(.52, .1, .36), wood, 0, .44, 0]] },
  { a: [[box(.48, .42, .34), w, 0, .52, 0], [box(.54, .16, .4), w2, 0, .32, 0], [box(.3, .1, .3), w, 0, 1.16, 0]], b: [...face(.92), [cone(.32, .42, 6), steel, 0, 1.28, 0], [cyl(.33, .33, .06, 6), wood, 0, 1.08, 0]] },
  { a: [[box(.44, .42, .3), w, 0, .52, 0], [box(.5, .18, .36), w2, 0, .32, 0], [cone(.36, .46, 5), w, 0, 1.24, -.03, -.12], [box(.44, .3, .16), w2, 0, .92, -.16]], b: [...face(.92), [cyl(.1, .08, .5, 6), wood, .14, .62, -.25, .2, 0, .3], [box(.05, .16, .05), w, .2, .92, -.27]] },
  { a: [[box(.56, .46, .38), w, 0, .56, 0], [box(.62, .18, .44), w2, 0, .34, 0], [box(.62, .78, .06), w, 0, .46, -.27, .16], [box(.12, .3, .62), w, 0, 1.46, -.02], [box(.12, .3, .14), w2, 0, 1.2, -.34]], b: [...face(1), [box(.46, .22, .46), gold, 0, 1.22, 0], [box(.5, .07, .52), '#e09a00', 0, 1.12, .02], [box(.6, .1, .42), gold, 0, .76, 0]] },
  { a: [[box(.44, .42, .3), w, 0, .52, 0], [box(.5, .2, .36), w2, 0, .3, 0]], b: [...face(.92), [cyl(.34, .38, .06, 7), '#e8c76a', 0, 1.1, 0], [cone(.22, .22, 7), '#d9b455', 0, 1.22, 0]] }];
const WEAPON = [
  [[box(.09, .62, .05), steel, 0, .42, 0], [box(.26, .06, .08), gold, 0, .1, 0], [box(.07, .18, .07), wood, 0, 0, 0]],
  [[box(.06, 2.1, .06), wood, 0, .45, 0], [cone(.1, .34, 4), steel, 0, 1.64, 0]],
  [[box(.06, .4, .07), wood, 0, 0, .1], [box(.06, .4, .06), wood, 0, .33, -.02, -.6], [box(.06, .4, .06), wood, 0, -.33, -.02, .6], [box(.015, .95, .015), w, 0, 0, -.13]],
  [[box(.12, .8, .06), '#eef3fa', 0, .52, 0], [box(.34, .08, .1), gold, 0, .1, 0], [box(.08, .2, .08), wood, 0, 0, 0]]];
const MAXU = 240, live = new THREE.Group(); scene.add(live);
const inst = (parts, n = MAXU, sh = false) => { const m = new THREE.InstancedMesh(build(parts), mat, n); m.count = 0; m.castShadow = sh; m.frustumCulled = false; m.setColorAt(0, WHITE); live.add(m); return m; };
const BA = BODY.map(b => inst(b.a)), BB = BODY.map(b => inst(b.b)), WP = WEAPON.map(b => inst(b));
const LEG = inst([[box(.17, .3, .18), '#5a4034', 0, -.13, 0], [box(.18, .09, .26), dark, 0, -.25, .04]], MAXU * 2);
const SHA = inst([[box(.56, .66, .07), w], [box(.4, .16, .07), w, 0, -.38, 0], [box(.3, .5, .02), w2, 0, 0, .045]]), SHB = inst([[box(.62, .07, .09), steel, 0, .33, 0], [box(.07, .7, .09), steel, .29, 0, 0], [box(.07, .7, .09), steel, -.29, 0, 0], [cone(.13, .14, 6), gold, 0, 0, .1, Math.PI / 2]]);
const DISC = new THREE.InstancedMesh(new THREE.CircleGeometry(.42, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1b1830', transparent: true, opacity: .26, depthWrite: false }), MAXU * 2); DISC.count = 0; DISC.frustumCulled = false; DISC.setColorAt(0, WHITE); live.add(DISC);
const JAV = inst([[box(.05, .05, 1.1), wood], [cone(.08, .26, 4), steel, 0, 0, .65, Math.PI / 2]], 160), BIT = inst([[box(.16, .16, .16), w]], 260);
const put = (m, mx, c) => { const i = m.count++; if (i >= m.instanceMatrix.count) { m.count--; return; } m.setMatrixAt(i, mx); m.setColorAt(i, c); };
const A = new THREE.Matrix4(), B = new THREE.Matrix4(), P = new THREE.Matrix4();
const local = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { B.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V2.set(s, s, s)); return P.multiplyMatrices(A, B); };

const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
// One natural tile: ground into P0 (flat), trees and rocks into Pz (standing)
function terrain(P0, Pz, t, x, y, b, r) {
    const X = (x + .5) * T, Z = (y + .5) * T;
    P0.push([new THREE.PlaneGeometry(T, T).rotateX(-Math.PI / 2), shade(b.g[(x + y) % 2], .97 + r() * .05), X, 0, Z]);
    if (t === War.WOOD) for (let i = 0, n = 2 + r() * 2 | 0; i < n; i++) {
      const u = X + (r() - .5) * 1.5, v = Z + (r() - .5) * 1.5, h = .8 + r() * .5, c = b.leaf[r() < .5 ? 0 : 1];
      if (b.tree === 0) Pz.push([cyl(.1, .13, .5, 5), wood, u, .25, v], [cone(.62 * h, 1 * h, 6), c, u, .8 * h + .2, v, 0, r() * 3], [cone(.46 * h, .85 * h, 6), shade(c, 1.12), u, 1.4 * h + .2, v, 0, r() * 3]);
      else if (b.tree === 1) Pz.push([cyl(.1, .14, .8, 5), wood, u, .4, v], [new THREE.IcosahedronGeometry(.62 * h, 0), c, u, 1.2, v, r(), r()], [new THREE.IcosahedronGeometry(.4 * h, 0), shade(c, 1.14), u + .2, 1.7, v, r(), r()]);
      else Pz.push([cyl(.2, .22, 1.2 * h, 6), c, u, .6 * h, v], [box(.5, .2, .2), c, u + .3, .6, v], [box(.18, .5, .18), shade(c, 1.1), u + .5, .8, v]);
    }
    else if (t === War.ROCK) {
      const h = 1.7 + r() * 1.3, a = r() * 2; Pz.push([cone(1.35, h, 5), b.rock, X, h / 2 - .05, Z, 0, a], [cone(.52, h * .385, 5), b.cap, X, h * .82 - .05, Z, 0, a]);
      if (r() < .6) Pz.push([cone(.7, h * .55, 5), shade(b.rock, .9), X + .55, h * .27, Z + .5, 0, a + 1]);
    }
    else if (t === War.GRASS && r() < .13) {
      const u = X + r() - .5, v = Z + r() - .5; r() < .5 ? P0.push([box(.3, .16, .26), b.rock, u, .06, v, 0, r() * 3]) : Pz.push([cone(.09, .3, 4), b.leaf[0], u, .14, v], [cone(.08, .24, 4), b.leaf[1], u + .14, .1, v + .08]);
    }
}

const M = new THREE.Matrix4();
function soldier(k, t, x, z, a, o) { // t is a colour number
  A.compose(V.set(x, o.y || 0, z), Q.setFromEuler(E.set(o.rx || 0, Math.PI / 2 - a, 0, 'YXZ')), V2.setScalar(k === 3 ? 1.22 : k === 4 ? .85 : 1)); E.order = 'XYZ'; M.copy(A); B.makeTranslation(x, .045, z); put(DISC, B, WHITE);
  const c = o.flash ? HURT : teamCol[t], n = o.flash ? HURT : WHITE, bob = Math.abs(Math.sin(o.walk)) * .07 * o.run, sw = Math.sin(o.walk) * .8 * o.run;
  A.copy(M); put(LEG, local(.13, .3, 0, sw), n); put(LEG, local(-.13, .3, 0, -sw), n);
  put(BA[k], local(0, bob, 0, o.run * .1), c); put(BB[k], local(0, bob, 0, o.run * .1), n);
  const hit = o.sw > 0 ? Math.sin(o.sw * Math.PI) : 0;
  if (k === 0 || k === 3) put(WP[k], local(.36, .58 + bob, .16 + hit * .35, .35 + hit * 1.5), n);
  else if (k === 1) put(WP[1], local(.36, .62 + bob, .1 + hit * .5, o.brace ? 1.35 : .12 + hit * 1.3), n);
  else if (k === 2) put(WP[2], local(-.3, .66 + bob, .3), n);
  if (KIND[k]?.shield) { const up = o.brace; put(SHA, local(up ? 0 : -.3, (up ? .72 : .58) + bob, up ? .42 : .26, 0, up ? 0 : -.35), c); put(SHB, local(up ? 0 : -.3, (up ? .72 : .58) + bob, up ? .42 : .26, 0, up ? 0 : -.35), n); }
}

/* Villages */
const PL = '#f4e6cc', PL2 = '#dfcdac', ST = '#cfc3b2', ST2 = '#a99d8d';
function gable(w, h, d) { // a pitched roof along z
  const a = w / 2, z = d / 2, p = [-a, 0, z, a, 0, z, 0, h, z, a, 0, -z, -a, 0, -z, 0, h, -z, a, 0, z, a, 0, -z, 0, h, -z, a, 0, z, 0, h, -z, 0, h, z, -a, 0, -z, -a, 0, z, 0, h, z, -a, 0, -z, 0, h, z, 0, h, -z];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
}
const shift = (ps, X, Z, Y = 0) => ps.map(([g, c, x = 0, y = 0, z = 0, ...r]) => [g, c, x + X, y + Y, z + Z, ...r]);
const hut = (w, h, d, roof, wall = PL) => [[box(w, h, d), wall, 0, h / 2, 0], [box(w + .04, .12, d + .04), wood, 0, .06, 0], [gable(w + .26, w * .62, d + .24), roof, 0, h, 0], [box(.28, h * .62, .06), dark, 0, h * .31, d / 2 + .02], [box(.06, .22, .22), '#ffd97a', w / 2 + .01, h * .6, 0]];
const hall = (l, c, home) => { const k = home ? 1.12 : .95, o = [[box(1.95, .3, 1.95), ST2, 0, .15, 0], [box(1.2 * k, 1.5 * k, 1.2 * k), ST, 0, .3 + .75 * k, 0], [box(1.34 * k, .14, 1.34 * k), wood, 0, .3 + 1.5 * k, 0], [cone(1.14 * k, 1.1 * k, 4), c, 0, .3 + 2.1 * k, 0, 0, Math.PI / 4], [box(.4, .66, .06), dark, 0, .62, .61 * k], [box(.06, .66, .4), dark, .61 * k, .62, 0], [cone(.1, .3, 4), gold, 0, .3 + 2.75 * k, 0]];
  [[1, 1], [-1, -1], [1, -1], [-1, 1]].slice(0, l > 2 ? 4 : l * 2).forEach(([x, z]) => o.push([box(.46, 1.3 + l * .1, .46), ST, x * .76, .75, z * .76], [cone(.4, .6, 4), c, x * .76, 1.62 + l * .05, z * .76, 0, Math.PI / 4]));   return o; };
// Walls grow from a fence to stone with towers; every side keeps a gate
const walls = (l, c) => { const o = []; if (!l) return o; const R = 4.1, h = [0, .5, .8, 1.1][l]; for (let i = 0; i < 24; i++) { if (i % 6 === 0) continue; const a = i / 24 * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R; o.push([box(l > 1 ? .34 : .12, h, 1), l > 1 ? '#b9ad9d' : '#a9683a', x, h / 2, z, 0, -a]); if (l > 1) o.push([box(.42, .16, .4), '#d9cfc0', x, h + .08, z, 0, -a]); if (l > 2 && (i % 6 === 1 || i % 6 === 5)) o.push([cyl(.36, .42, 1.6, 6), ST, x, .8, z], [cone(.5, .6, 6), c, x, 1.9, z]); } return o; };
const wheat = () => { const o = [[box(1.8, .08, 1.8), '#94613a', 0, .04, 0]]; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) o.push([box(.24, .3 + (i + j) % 2 * .1, .18), '#f0bf3a', -.7 + j * .35, .24, -.6 + i * .4]); return o; };
const HUT = [ // around a home: barracks, forge, farm, store; around others: plain huts
  c => [...shift(hut(1.3, .8, 1.1, c), 0, -.2), [cyl(.05, .06, .9, 5), wood, .75, .45, .65], [box(.5, .1, .1), wood, .75, .62, .65], [new THREE.IcosahedronGeometry(.17, 0), '#e8c76a', .75, .98, .65]],
  c => [...shift(hut(1.15, .75, 1, c, ST), 0, -.2), [box(.34, 1.4, .34), ST2, -.55, .7, -.5], [box(.22, .1, .22), '#ff7a2b', -.55, 1.45, -.5], [box(.46, .16, .2), '#5a6380', .55, .42, .65], [box(.2, .34, .2), '#454d66', .55, .17, .65]],
  c => [...wheat(), ...shift(hut(.7, .5, .65, c), .45, -.45)],
  c => [...shift(hut(1.25, .7, 1.25, c, '#c98e58'), 0, -.1), [box(.32, .32, .32), '#a9683a', .75, .16, .75], [box(.28, .28, .28), '#bd7a47', .4, .14, .8, 0, .4]]];
const GEM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l5 7-11 12L1 10z" fill="#a56bff"/><path d="M12 22L7 10h10z" fill="#d9c2ff"/><path d="M17 10l1-7 5 7-11 12z" fill="#7a3fe0"/></svg>';

/* ---------- Sound ---------- */
let ac = null, mute = mem.get('si-mute', false), lastS = {};
function snd(k) {
  if (mute || !ac || !S) return; const n = ac.currentTime; if (n - (lastS[k] || 0) < .06) return; lastS[k] = n;
  const tone = (f, f2, d, type, v, w0 = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, n + w0); o.frequency.exponentialRampToValueAtTime(f2, n + w0 + d); g.gain.setValueAtTime(v, n + w0); g.gain.exponentialRampToValueAtTime(.001, n + w0 + d); o.connect(g).connect(ac.destination); o.start(n + w0); o.stop(n + w0 + d); };
  const j = .9 + Math.random() * .2;
  ({ hit: () => tone(190 * j, 70, .09, 'square', .035), block: () => tone(900 * j, 420, .07, 'triangle', .06), die: () => tone(260 * j, 60, .22, 'sawtooth', .04), shot: () => tone(700 * j, 240, .1, 'sine', .035), buy: () => { tone(620, 640, .08, 'triangle', .09); tone(930, 940, .12, 'triangle', .09, .07) }, order: () => tone(240, 330, .16, 'sawtooth', .05), horn: () => { tone(165, 220, .4, 'sawtooth', .07); tone(247, 330, .4, 'sawtooth', .05) }, flag: () => [392, 523, 659].forEach((f, i) => tone(f, f, .2, 'triangle', .1, i * .1)), lost: () => [392, 311].forEach((f, i) => tone(f, f, .25, 'triangle', .09, i * .13)), win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f, .32, 'triangle', .12, i * .13)), lose: () => [330, 262, 196].forEach((f, i) => tone(f, f * .97, .4, 'triangle', .11, i * .22)) })[k]?.();
}


