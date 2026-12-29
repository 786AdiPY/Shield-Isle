/* Shield Isles: renderer, quantized meshes, characters and weapons */
const $ = s => document.querySelector(s), { N, T, W, KIND, EMPIRES, COMMANDERS } = War;
const TEAM = [...EMPIRES.map(e => ({ n: e.who, c: e.c })), { n: 'Locals', c: '#a07f52' }]; // index 5 is the free villages
const BIOME = [ // soft meadow palettes: spring, autumn, golden, highland
  { sky: '#5fa9d8', haze: '#cfe4ea', base: '#93b053', trees: [0, 1, 2, 0, 2], g: ['#9dba58', '#89a84c'], leaf: ['#94b46c', '#edbfae', '#f0d09c', '#7dab84'], flowers: ['#f5b5c2', '#ffffff', '#f5b5c2', '#a694e0'], path: '#cfa06a' },
  { sky: '#6cabd0', haze: '#ecdcc4', base: '#a8a654', trees: [0, 2, 1, 6, 2], g: ['#b5ad58', '#9b9c4c'], leaf: ['#e6a064', '#dd8659', '#efc878', '#b9ab60'], flowers: ['#f8d37c', '#f3a681', '#ffffff'], path: '#bd8d5c' },
  { sky: '#69b3d9', haze: '#f1e3c2', base: '#bdb45c', trees: [4, 5, 5, 1, 2], g: ['#cabd64', '#adaa54'], leaf: ['#a8b468', '#e0c67e', '#8bab70'], flowers: ['#fbe38e', '#ec9a75', '#ffffff'], path: '#d6ad74' },
  { sky: '#74a9d6', haze: '#d5e3ee', base: '#84a673', trees: [6, 6, 6, 1, 4], g: ['#8fb07b', '#77996a'], leaf: ['#5d9c86', '#79af94', '#b0caa6'], flowers: ['#bfa5e8', '#ffffff', '#a8cbf2'], path: '#b9a07c' }];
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
gl.outputEncoding = THREE.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; // shadows are only used while baking the light map
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .4, 720), YAW = Math.PI / 4;
const SUN = new THREE.Vector3(58, 66, -30), lamps = () => { const s = new THREE.DirectionalLight('#ffe7bd', .9); s.position.copy(SUN); return [new THREE.HemisphereLight('#e9f3ff', '#b7b487', .7), s]; }; scene.add(...lamps());

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), COL = new THREE.Color();
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cone = (r, h, n) => new THREE.ConeGeometry(r, h, n), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
// One geometry from [shape, color, x, y, z, rx, ry, rz] parts. Round shapes stay smooth, the rest is faceted.
const isRound = g => g.type === 'SphereGeometry' || g.type === 'TorusGeometry' || g.type === 'CapsuleGeometry' || (g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') && g.parameters.radialSegments > 7;
const N3 = new THREE.Matrix3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
function build(parts, raw) {
  const pos = [], col = [], nor = [];
  for (const [g, c, x = 0, y = 0, z = 0, a = 0, b = 0, d = 0] of parts) {
    const round = isRound(g), h = g.index ? g.toNonIndexed() : g; M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(a, b, d)), V2.set(1, 1, 1)); N3.setFromMatrix4(M4); const p = h.attributes.position, n = h.attributes.normal; COL.set(c).convertSRGBToLinear();
    for (let i = 0; i < p.count; i += 3) { va.fromBufferAttribute(p, i).applyMatrix4(M4); vb.fromBufferAttribute(p, i + 1).applyMatrix4(M4); vc.fromBufferAttribute(p, i + 2).applyMatrix4(M4); pos.push(va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z);
      if (round) for (let k = 0; k < 3; k++) { V.fromBufferAttribute(n, i + k).applyMatrix3(N3); nor.push(V.x, V.y, V.z); } else { vb.sub(va); vc.sub(va); vb.cross(vc).normalize(); for (let k = 0; k < 3; k++) nor.push(vb.x, vb.y, vb.z); } for (let k = 0; k < 3; k++) col.push(COL.r, COL.g, COL.b); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return raw ? o : pack(o);
}
/* Mesh quantization: half-float positions, byte normals and colours. 20 bytes a corner instead of 36. */
const GL2 = gl.capabilities.isWebGL2, half = THREE.DataUtils.toHalfFloat;
function pack(o) {
  o.computeBoundingSphere(); if (!GL2) return o; const n = o.attributes.position.count, p = o.attributes.position.array, m = o.attributes.normal.array, c = o.attributes.color?.array, P = new Uint16Array(n * 4), M = new Int8Array(n * 4), C = new Uint8Array(n * 4), b = x => Math.max(-127, Math.min(127, Math.round(x * 127))), u = x => Math.max(0, Math.min(255, Math.round(x * 255)));
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 4 + k] = half(p[i * 3 + k]); M[i * 4 + k] = b(m[i * 3 + k]); if (c) C[i * 4 + k] = u(c[i * 3 + k]); } P[i * 4 + 3] = 15360; C[i * 4 + 3] = 255; }
  o.setAttribute('position', new THREE.Float16BufferAttribute(P, 4)); o.setAttribute('normal', new THREE.BufferAttribute(M, 4, true)); if (c) o.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); return o;
}
THREE.ColorManagement && (THREE.ColorManagement.legacyMode = true);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const teamCol = TEAM.map(t => new THREE.Color(t.c).convertSRGBToLinear()), WHITE = new THREE.Color(1, 1, 1), HURT = new THREE.Color(2.4, 2.2, 2.2);

/* Characters face +z. Part A takes the team colour, part B keeps its own. */
const w = '#ffffff', w2 = '#d4d4de', skin = '#f2b98a', steel = '#c9d3e2', steel2 = '#8e9bb3', wood = '#8a5532', dark = '#3a2c33', gold = '#ffc52e';
const ball = (q, w = 12, h = 9) => new THREE.SphereGeometry(q, w, h), cap = (q, l) => new THREE.CapsuleGeometry(q, l, 3, 9), bowl = q => new THREE.SphereGeometry(q, 14, 7, 0, Math.PI * 2, 0, Math.PI * .56), brush = (q, t, l = 3.3) => new THREE.TorusGeometry(q, t, 7, 14, l);
const face = (y, c = skin) => [[ball(.205), c, 0, y, 0], [ball(.03, 6, 5), dark, .075, y + .03, .185], [ball(.03, 6, 5), dark, -.075, y + .03, .185], [ball(.035, 6, 5), shade0(c, .92), 0, y - .03, .2]], arms = (c, y = .62, x = .29) => [[cap(.065, .2), c, x, y, .05, .4, 0, .2], [cap(.065, .2), c, -x, y, .05, .4, 0, -.2]];
function shade0(c, k) { return '#' + new THREE.Color(c).multiplyScalar(k).getHexString(); }
const helm = (y, c = steel, c2 = steel2) => [[bowl(.245), c, 0, y, 0], [cyl(.255, .275, .05, 16), c2, 0, y - .035, .01], [box(.06, .19, .13), c2, .19, y - .13, .06], [box(.06, .19, .13), c2, -.19, y - .13, .06], [box(.3, .1, .06), c2, 0, y - .1, -.215, .35]];
const crest = (y, q = .23, t = .062) => [brush(q, t), w, 0, y, -.02, 0, Math.PI / 2, 0];
const tunic = (q = 1) => [[cyl(.19 * q, .27 * q, .46, 14), w, 0, .56, 0], [ball(.2 * q), w, 0, .75, 0], [cyl(.27 * q, .33 * q, .2, 14), w2, 0, .3, 0]];
const BODY = [
  { a: [...tunic()], b: [...face(.98), ...arms(skin), [cyl(.262, .27, .07, 14), wood, 0, .43, 0]] },
  { a: [...tunic(.96)], b: [...face(.98), ...arms(skin), [cyl(.255, .262, .07, 14), wood, 0, .43, 0]] },
  { a: [...tunic(.92), [bowl(.26), w, 0, .99, -.025, -.3], [cone(.14, .26, 10), w, 0, 1.2, -.16, -.9], [cyl(.2, .28, .2, 12), w2, 0, .8, -.02]], b: [...face(.98), ...arms('#7d6a4a'), [cyl(.09, .07, .5, 9), wood, .1, .66, -.24, .15, 0, .35], [cone(.05, .14, 5), '#fff', .2, .96, -.26], [cyl(.25, .256, .06, 14), wood, 0, .43, 0]] },
  { a: [...tunic(1.08), [new THREE.CylinderGeometry(.27, .46, .86, 12, 1, true, Math.PI - 1.15, 2.3), w, 0, .5, -.05]], b: [...face(1.02), ...arms(skin, .66, .32), [cyl(.285, .29, .08, 14), gold, 0, .43, 0], [ball(.08, 8, 6), gold, .21, .84, .06], [ball(.08, 8, 6), gold, -.21, .84, .06]] },
  { a: [...tunic(.92)], b: [...face(.98), [cyl(.33, .37, .035, 16), '#ecd07c', 0, 1.09, 0], [bowl(.2), '#dfbd62', 0, 1.09, 0], ...arms(skin), [cyl(.25, .256, .06, 14), wood, 0, .43, 0]] },
  { a: [[cyl(.31, .37, .24, 14), w, 0, .33, 0], [cyl(.325, .325, .07, 14), w2, 0, .46, 0], [cap(.055, .56), w, .02, .74, .2, 0, 0, .75]], b: [[ball(.35), '#dba27a', 0, .68, 0], [ball(.31), '#dba27a', 0, .84, -.02], ...face(1.12, '#e6ad84'), [brush(.17, .06, Math.PI), '#8a4a2c', 0, 1.02, .1, .2, 0, Math.PI], [bowl(.215), '#8a4a2c', 0, 1.15, -.02, -.25], [ball(.14, 9, 7), '#dba27a', .38, .9, 0], [ball(.14, 9, 7), '#dba27a', -.38, .9, 0], [cap(.1, .3), '#e6ad84', -.44, .64, .05, .2, 0, -.15], [cap(.1, .26), '#e6ad84', .44, .68, .12, .6, 0, .15]] },
  { a: [[cyl(.17, .36, .72, 14), w, 0, .42, 0], [ball(.2), w, 0, .76, 0], [cone(.27, .52, 14), w, 0, 1.36, -.03, -.12], [cyl(.36, .36, .03, 16), w2, 0, 1.1, 0]], b: [...face(.98), ...arms('#e9dcc0'), [cone(.13, .3, 8), '#f1ece0', 0, .8, .15, Math.PI - .25], [cyl(.29, .3, .06, 14), gold, 0, .5, 0], [new THREE.OctahedronGeometry(.05), gold, .1, 1.3, .16], [new THREE.OctahedronGeometry(.04), gold, -.08, 1.45, .1]] }];
/* What each empire wears on its head. A is team coloured, B keeps its own colour (gold on a commander). */
const ring3 = (q, t, n = 16) => new THREE.TorusGeometry(q, t, 7, n);
const HEAD = [
  { a: [crest(1.06)], b: helm(1.02) },
  { a: [[ball(.075, 8, 6), w, 0, 1.42, 0], [cone(.05, .2, 8), w, 0, 1.52, 0], [cyl(.2, .25, .2, 14), w2, 0, .87, -.06]], b: [[cone(.25, .36, 16), steel, 0, 1.2, 0], [cyl(.255, .26, .07, 16), gold, 0, 1.03, 0], [box(.045, .2, .05), steel2, 0, .95, .235]] },
  { a: [[cone(.17, .3, 14), w, 0, 1.3, 0], [ball(.05, 8, 6), w2, 0, 1.46, 0]], b: [[ring3(.17, .085), '#fbf7ec', 0, 1.1, 0, Math.PI / 2], [ring3(.14, .07), '#efe8d6', 0, 1.2, 0, Math.PI / 2 + .12], [box(.03, .16, .04), gold, 0, 1.24, .2]] },
  { a: [[ball(.06, 8, 6), w, 0, 1.46, 0], [box(.05, .02, .3), w, 0, 1.4, -.16, .5]], b: [[cone(.21, .36, 14), steel2, 0, 1.24, 0], [ring3(.2, .07), '#6a4a30', 0, 1.05, 0, Math.PI / 2], [box(.1, .22, .07), '#6a4a30', .19, .92, -.02], [box(.1, .22, .07), '#6a4a30', -.19, .92, -.02]] },
  { a: [[ring3(.165, .095), w, 0, 1.1, 0, Math.PI / 2 - .14], [ball(.18, 12, 8), w2, 0, 1.13, -.02], [ball(.075, 8, 6), w, .06, 1.26, .08]], b: [[ball(.04, 7, 5), gold, 0, 1.14, .25], [cone(.02, .16, 6), '#fff', 0, 1.26, .22]] },
  { a: [], b: [[bowl(.225), '#8a6748', 0, 1.01, 0], [ring3(.215, .03), '#6d4f36', 0, 1.0, 0, Math.PI / 2]] }];
const WEAPON = [
  [[box(.09, .62, .05), steel, 0, .42, 0], [box(.26, .06, .08), gold, 0, .1, 0], [box(.07, .18, .07), wood, 0, 0, 0]],
  [[box(.06, 2.1, .06), wood, 0, .45, 0], [cone(.1, .34, 4), steel, 0, 1.64, 0]],
  [[box(.06, .4, .07), wood, 0, 0, .1], [box(.06, .4, .06), wood, 0, .33, -.02, -.6], [box(.06, .4, .06), wood, 0, -.33, -.02, .6], [box(.015, .95, .015), w, 0, 0, -.13]],
  [[box(.12, .8, .06), '#eef3fa', 0, .52, 0], [box(.34, .08, .1), gold, 0, .1, 0], [box(.08, .2, .08), wood, 0, 0, 0]]];
const CLUB = [[cyl(.07, .05, .5, 6), wood, 0, .1, 0], [cyl(.17, .1, .6, 7), '#a9683a', 0, .6, 0], [cone(.06, .16, 4), steel, .18, .7, 0, 0, 0, -1.57], [cone(.06, .16, 4), steel, -.18, .6, 0, 0, 0, 1.57], [cone(.06, .16, 4), steel, 0, .76, .18, 1.57]];
const MAXU = 240, live = new THREE.Group(); scene.add(live);
const inst = (parts, n = MAXU, sh = false) => { const m = new THREE.InstancedMesh(build(parts), mat, n); m.count = 0; m.castShadow = sh; m.frustumCulled = false; m.setColorAt(0, WHITE); live.add(m); return m; };
const BA = BODY.map(b => inst(b.a)), BB = BODY.map(b => inst(b.b)), WP = WEAPON.map(b => inst(b));
WP[5] = inst(CLUB, 24); WP[6] = inst([[cyl(.028, .035, 1.5, 7), wood, 0, .35, 0], [ring3(.09, .022, 12), gold, 0, 1.14, 0], [ball(.075, 9, 7), '#ff9b3d', 0, 1.14, 0]], 40);
const HA = HEAD.map(h => h.a.length ? inst(h.a) : null), HB = HEAD.map(h => inst(h.b)), GILT = new THREE.Color(1.25, .86, .3);
// Far soldiers: one simple figure in two draws instead of eight
const LOA = inst([[cyl(.2, .31, .62, 7), w, 0, .5, 0], [cyl(.32, .32, .05, 8), w, -.25, .6, .24, Math.PI / 2], [ball(.17, 6, 4), w, 0, 1.14, -.02]]), LOB = inst([[ball(.2, 7, 5), skin, 0, .98, 0], [box(.32, .24, .16), '#6d4a33', 0, .12, 0], [box(.05, .8, .05), steel, .34, .9, .16]]);
const GLOW = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 420); GLOW.count = 0; GLOW.frustumCulled = false; GLOW.setColorAt(0, WHITE); live.add(GLOW);
const CATB = inst([[box(.16, .2, 1.9), wood, .46, .42, 0], [box(.16, .2, 1.9), wood, -.46, .42, 0], [box(1.1, .16, .18), '#a9683a', 0, .44, .8], [box(1.1, .16, .18), '#a9683a', 0, .44, -.8], [box(.14, .95, .16), '#a9683a', .46, .92, .2], [box(.14, .95, .16), '#a9683a', -.46, .92, .2], [box(1.1, .16, .16), wood, 0, 1.36, .2], [box(.1, .8, .1), wood, .46, .8, .55, -.6], [box(.1, .8, .1), wood, -.46, .8, .55, -.6]], 24), CATT = inst([[box(.05, .34, 1.2), w, .56, .5, 0], [box(.05, .34, 1.2), w, -.56, .5, 0], [box(.7, .3, .06), w, 0, 1.26, .31]], 24),
  CATA = inst([[box(.12, .12, 1.9), '#c98e58', 0, 0, -.5], [cyl(.26, .18, .18, 8), dark, 0, .06, -1.4], [box(.44, .34, .3), '#8e9bb3', 0, -.05, .5]], 24), WHEEL = inst([[cyl(.34, .34, .12, 10), wood, 0, 0, 0, 0, 0, Math.PI / 2], [cyl(.12, .12, .16, 6), steel2, 0, 0, 0, 0, 0, Math.PI / 2], [box(.13, .56, .08), '#c98e58', 0, 0, 0], [box(.13, .08, .56), '#c98e58', 0, 0, 0]], 96), STONE = inst([[new THREE.IcosahedronGeometry(.27, 0), '#8f98aa']], 40);
const LEG = inst([[cyl(.075, .065, .28, 8), skin, 0, -.12, 0], [ball(.09, 8, 6), '#6d4a33', 0, -.23, .03]], MAXU * 2);
const oval = (q, t, k, n = 20) => { const g = new THREE.CylinderGeometry(q, q, t, n).rotateX(Math.PI / 2).scale(1, k, 1); return g; }, rim = new THREE.TorusGeometry(.33, .028, 6, 24).scale(1, 1.36, 1);
const SHA = inst([[oval(.33, .05, 1.36), w], [box(.05, .8, .02), w2, 0, 0, .03], [box(.56, .05, .02), w2, 0, 0, .03]]), SHB = inst([[rim, steel, 0, 0, .01], [ball(.075, 9, 7), gold, 0, 0, .05]]);
const DISC = new THREE.InstancedMesh(new THREE.CircleGeometry(.42, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1b1830', transparent: true, opacity: .26, depthWrite: false }), MAXU * 2); DISC.count = 0; DISC.frustumCulled = false; DISC.setColorAt(0, WHITE); live.add(DISC);
const JAV = inst([[box(.05, .05, 1.1), wood], [cone(.08, .26, 4), steel, 0, 0, .65, Math.PI / 2]], 160), BIT = inst([[ball(.09, 6, 5), w]], 260);
const put = (m, mx, c) => { const i = m.count++; if (i >= m.instanceMatrix.count) { m.count--; return; } m.setMatrixAt(i, mx); m.setColorAt(i, c); };
const A = new THREE.Matrix4(), B = new THREE.Matrix4(), P = new THREE.Matrix4();
const local = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { B.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V2.set(s, s, s)); return P.multiplyMatrices(A, B); };

const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const M = new THREE.Matrix4();
function soldier(k, t, x, z, a, o) { // t is an empire number
  const G0 = o.g || 0; A.compose(V.set(x, (o.y || 0) + G0, z), Q.setFromEuler(E.set(o.rx || 0, Math.PI / 2 - a, 0, 'YXZ')), V2.setScalar(k === 3 ? 1.22 : k === 4 ? .85 : k === 5 ? 2.15 : 1)); E.order = 'XYZ'; M.copy(A); B.makeTranslation(x, .045 + G0, z); if (k === 5) B.scale(V.set(2, 1, 2)); if (!o.rx && G0 >= 0) put(DISC, B, WHITE);
  const c = o.flash ? HURT : teamCol[t], n = o.flash ? HURT : WHITE, bob = Math.abs(Math.sin(o.walk)) * .07 * o.run, sw = Math.sin(o.walk) * .8 * o.run;
  if (o.lo && k !== 5) { put(LOA, local(0, bob, 0), c); put(LOB, local(0, bob, 0), n); return; }
  A.copy(M); if (k !== 6) { put(LEG, local(.13, .3, 0, sw), n); put(LEG, local(-.13, .3, 0, -sw), n); }
  put(BA[k], local(0, bob, 0, o.run * .1), c); put(BB[k], local(0, bob, 0, o.run * .1), n);
  if (k < 2 || k === 3) { const m = local(0, bob + (k === 3 ? .04 : 0), 0, o.run * .1); if (HA[t]) put(HA[t], m, c); put(HB[t], m, o.flash ? HURT : k === 3 ? GILT : WHITE); }
  const hit = o.sw > 0 ? Math.sin(o.sw * Math.PI) : 0; if (o.bare) return;
  if (k === 0 || k === 3 || k === 5) put(WP[k], local(.36, .58 + bob, .16 + hit * .35, .35 + hit * 1.5), n);
  else if (k === 1) put(WP[1], local(.36, .62 + bob, .1 + hit * .5, o.brace ? 1.35 : .12 + hit * 1.3), n);
  else if (k === 2) put(WP[2], local(-.3, .66 + bob, .3), n);
  else if (k === 6) { put(WP[6], local(.36, .42 + bob + hit * .3, .14, .1 - hit * .5), n); }
  if (KIND[k]?.shield) { const up = o.brace; put(SHA, local(up ? 0 : -.3, (up ? .72 : .58) + bob, up ? .42 : .26, 0, up ? 0 : -.35), c); put(SHB, local(up ? 0 : -.3, (up ? .72 : .58) + bob, up ? .42 : .26, 0, up ? 0 : -.35), n); }
}

function catapult(t, x, z, a, o) { // rolls when it moves, arm snaps up when it throws, then winds back
  const G0 = o.g || 0; A.compose(V.set(x, G0, z), Q.setFromEuler(E.set(0, Math.PI / 2 - a, 0)), V2.setScalar(1.15)); M.copy(A); const n = o.flash ? HURT : WHITE; put(CATB, local(0, 0, 0), n); put(CATT, local(0, 0, 0), o.flash ? HURT : teamCol[t]);
  for (const [i, j] of [[.62, .62], [-.62, .62], [.62, -.62], [-.62, -.62]]) put(WHEEL, local(i, .34, j, o.walk * .5), n); const wound = Math.min(1, Math.max(0, 1 - o.cd / 3.2)); put(CATA, local(0, 1.36, .2, -1.05 + wound * 1.3), n); if (wound > .95) put(STONE, local(0, 1.36 + .62, -1.12), n);
  B.makeTranslation(x, .045 + G0, z); B.scale(V.set(2.4, 1, 2.4)); put(DISC, B, WHITE); const c = Math.cos(a), s = Math.sin(a); for (const j of [-.42, .42]) soldier(4, t, x - c * 1.5 - s * j, z - s * 1.5 + c * j, a, { walk: o.walk, run: o.run, sw: 0, g: G0 });
}
/* A field camp: tents and a fire in the middle, stakes laid out for the formation it holds. face is where it looks, w how strong the stakes are. */
const camp = (c, form = 'ring', face = 0, w = 1) => {
  const o = [], cf = Math.cos(face), sf = Math.sin(face), at = (ah, sd) => [cf * ah - sf * sd, sf * ah + cf * sd], back = form === 'ring' ? 0 : form === 'square' ? 0 : -1.4, tent = (ah, sd, q, h, k) => { const [x, z] = at(ah, sd); o.push([cone(q, h, 4), k, x, h / 2, z, 0, -face + .78], [box(.3, .42, .06), dark, x + cf * q * .5, .21, z + sf * q * .5, 0, -face + 1.57]); };
  tent(back - .5, -1, .8, 1.05, c); tent(back - .4, 1, .66, .9, shade(c, .85)); { const [x, z] = at(back + .6, 0); o.push([box(.55, .1, .12), wood, x, .07, z, 0, .6], [box(.55, .1, .12), wood, x, .07, z, 0, -.6], [cone(.15, .4, 4), '#ff7a2b', x, .3, z]); const [u, v] = at(back - 1.3, .1); o.push([box(.5, .36, .36), '#a9683a', u, .18, v, 0, .4], [cyl(.18, .2, .42, 9), wood, u + .5, .21, v + .2]); }
  const stake = (ah, sd, dir, big) => { const [x, z] = at(ah, sd), a = face + dir, h = .8 + big * .28; o.push([cone(.1 + big * .015, h, 5), big > 1 ? '#8a5532' : '#a9683a', x, h * .44, z, Math.sin(a) * .55, 0, -Math.cos(a) * .55]); if (big > 1) o.push([cyl(.09, .11, .62, 6), wood, x - Math.cos(a) * .4, .3, z - Math.sin(a) * .4]); }, L = w - 1;
  if (form === 'ring') for (let i = 0; i < 20 + L * 6; i++) { const n = 20 + L * 6, a = i / n * 6.283; if (Math.abs(Math.sin(a * 2)) < .2) continue; stake(Math.cos(a) * 3.7, Math.sin(a) * 3.7, a, L); }
  else if (form === 'square') for (let e = 0; e < 4; e++) for (let i = 0; i < 7 + L * 2; i++) { const n = 6 + L * 2, t = (i / n - .5) * 7, d = e * 1.5708; if (Math.abs(t) < .55) continue; stake(Math.cos(d) * 3.7 - Math.sin(d) * t, Math.sin(d) * 3.7 + Math.cos(d) * t, d, L); }
  else { const half = form === 'line' ? 5.2 : 4.4, n = (form === 'line' ? 15 : 17) + L * 4; for (let i = 0; i < n; i++) { const t = (i / (n - 1) * 2 - 1) * half; if (form === 'line' && Math.abs(t) < .4) continue; stake(3.1 - Math.abs(t) * .16, t, t * .06, L); } if (form === 'wall') for (const s of [-1, 1]) for (let i = 0; i < 3 + L; i++) stake(2 - i * .8, s * 4.6, s * 1.4, L); } return o;
};

/* Villages */
function gable(w, h, d) { // a pitched roof along z
  const a = w / 2, z = d / 2, p = [-a, 0, z, a, 0, z, 0, h, z, a, 0, -z, -a, 0, -z, 0, h, -z, a, 0, z, a, 0, -z, 0, h, -z, a, 0, z, 0, h, -z, 0, h, z, -a, 0, -z, -a, 0, z, 0, h, z, -a, 0, -z, 0, h, z, 0, h, -z];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
}
const shift = (ps, X, Z, Y = 0) => ps.map(([g, c, x = 0, y = 0, z = 0, ...r]) => [g, c, x + X, y + Y, z + Z, ...r]);
const GEM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l5 7-11 12L1 10z" fill="#a56bff"/><path d="M12 22L7 10h10z" fill="#d9c2ff"/><path d="M17 10l1-7 5 7-11 12z" fill="#7a3fe0"/></svg>';

