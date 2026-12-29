/* Shield Isles. The storybook land: painted ground, leafy trees, grass, flowers, rocks, sky, hills and cottages. */
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, lin = c => new THREE.Color(c).convertSRGBToLinear();
const mixc = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const paper = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const wind = { value: 0 }, eyeU = { value: new THREE.Vector3() }, manU = { value: new THREE.Vector3() }, clearU = { value: 0 };
const PAD = 7, SPAN = W + PAD * 2, lightRT = new THREE.WebGLRenderTarget(2048, 2048, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true }), lightU = { value: lightRT.texture }, trimU = { value: null }, grainU = { value: null };
/* One patcher for every lit material. see: dissolves between camera and captain. sun: reads the baked light map and drifting cloud shade.
   trim: detail from the shared trim sheet. sway: bends in the wind. flat: keeps the given normal on both sides. */
const VERT = `varying vec3 wPos; uniform float wind;
#ifdef TRIM
attribute float trim; varying vec2 tUv; varying float tB;
#endif
`, FRAG = `varying vec3 wPos; uniform float wind; uniform vec3 eyeU, manU; uniform float clearU; uniform sampler2D lightU, trimU, grainU;
#ifdef TRIM
varying vec2 tUv; varying float tB;
#endif
float sunAt( vec3 w ) { vec2 g = w.xz + vec2( -${(SUN.x / SUN.y).toFixed(4)}, ${(-SUN.z / SUN.y).toFixed(4)} ) * w.y; float m = w.y > .8 && ( distance( w.xz, vec2( 55., 55. ) ) < 14.6 || distance( w.xz, vec2( 55., 25. ) ) < 14.6 || distance( w.xz, vec2( 57., 87. ) ) < 14.6 ) ? 1. : texture2D( lightU, vec2( ( g.x + ${PAD}. ) / ${SPAN}., 1. - ( g.y + ${PAD}. ) / ${SPAN}. ) ).r; float c = smoothstep( .15, .8, sin( g.x * .05 + wind * .13 ) * sin( g.y * .062 - wind * .08 ) + .35 * sin( ( g.x + g.y ) * .11 + wind * .1 ) ); return m * ( 1. - .28 * c ); }
`;
function patch(m, o) {
  const D = (o.trim ? '#define TRIM\n' : ''); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { wind, eyeU, manU, clearU, lightU, trimU, grainU });
    s.vertexShader = D + VERT + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
${o.sway ? '#ifdef USE_INSTANCING\nfloat wv = sin( wind * 1.7 + instanceMatrix[3][0] * .6 + instanceMatrix[3][2] * .45 ); transformed.x += wv * .16 * position.y; transformed.z += wv * .1 * position.y;\n#endif' : ''}
${o.trim ? 'vec3 an = abs( normal ); tB = trim; tUv = ( an.y > an.x && an.y > an.z ? position.xz : an.x > an.z ? position.zy : position.xy ) * .8;' : ''}
vec4 wq = vec4( transformed, 1. );
#ifdef USE_INSTANCING
wq = instanceMatrix * wq;
#endif
wPos = ( modelMatrix * wq ).xyz;`);
    let f = s.fragmentShader; if (o.map) f = f.replace('#include <map_fragment>', o.map);
    if (o.flat) f = f.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 geometryNormal = normal;');
    if (o.trim && GL2) f = f.replace('#include <color_fragment>', '#include <color_fragment>\nif ( tB > -.5 ) { vec2 tq = tUv * vec2( .5, .23 ); vec3 td = textureGrad( trimU, vec2( tUv.x * .5, ( tB + .04 + fract( tUv.y ) * .92 ) / 4. ), dFdx( tq ), dFdy( tq ) ).rgb; diffuseColor.rgb *= .35 + td * 1.12; }');
    if (o.see) f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( clearU > 0. ) { vec3 ab = manU - eyeU; float t = clamp( dot( wPos - eyeU, ab ) / dot( ab, ab ), 0., .94 ); float rr = mix( 1.5, clearU, t ), k = smoothstep( rr * .55, rr, distance( wPos, eyeU + ab * t ) ); vec2 c = floor( mod( gl_FragCoord.xy, 4. ) ); float b = mod( c.x * 5. + c.y * 9. + mod( c.x * c.y, 3. ) * 3., 16. ) / 16.; if ( k < b + .04 && wPos.y > .25 ) discard; }');
    if (o.sun) f = f.replace('#include <output_fragment>', 'outgoingLight *= mix( vec3( .5, .57, .76 ), vec3( 1.03, 1.01, .98 ), sunAt( wPos ) );\n#include <output_fragment>');
    s.fragmentShader = D + FRAG + f; }; const key = JSON.stringify(o); m.customProgramCacheKey = () => key; return m;
}
patch(mat, { sun: 1 }); const landM = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { see: 1 }), wallM = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { see: 1, trim: 1 });

/* ---------- Textures, all drawn here ---------- */
const detailT = new THREE.CanvasTexture(paper(256, 256, (c, w) => { // short brush strokes, grey on average so it only adds grain
  const r = rnd(77); c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * w, g = r() < .5 ? 40 + r() * 60 : 150 + r() * 70, l = 5 + r() * 9, a = -1.57 + (r() - .5) * 1.1; c.strokeStyle = `rgba(${g},${g},${g},.34)`; c.lineWidth = 1 + r() * 1.3; for (const [u, v] of [[0, 0], [w, 0], [0, w], [-w, 0], [0, -w]]) { c.beginPath(); c.moveTo(x + u, y + v); c.lineTo(x + u + Math.cos(a) * l, y + v + Math.sin(a) * l); c.stroke(); } }
})); detailT.wrapS = detailT.wrapT = THREE.RepeatWrapping; detailT.anisotropy = 4; grainU.value = detailT;
const leafT = new THREE.CanvasTexture(paper(128, 128, c => { const r = rnd(9); for (let i = 0; i < 15; i++) { const x = 22 + r() * 84, y = 22 + r() * 84, g = 205 + r() * 50 | 0; c.save(); c.translate(x, y); c.rotate(r() * 6.3); c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.ellipse(0, 0, 17, 8, 0, 0, 7); c.fill(); c.restore(); } })); leafT.encoding = THREE.sRGBEncoding;
const cloudT = [3, 14, 25].map(seed => { const t = new THREE.CanvasTexture(paper(512, 256, (c, w, h) => { const r = rnd(seed), P = []; for (let i = 0; i < 17; i++) { const u = i / 16, m = Math.sin(u * Math.PI); P.push([50 + u * 412, 212 - m * (30 + r() * 95), 26 + m * (28 + r() * 34)]); } for (let i = 0; i < 9; i++) P.push([90 + r() * 330, 205 - r() * 18, 40]);
  for (const [k, col, dx, dy] of [[1, '#a9cbe6', 0, 7], [.95, '#d5e7f4', -3, 0], [.82, '#ffffff', -7, -7]]) for (const [x, y, q] of P) { const g = c.createRadialGradient(x + dx, y + dy, q * k * .55, x + dx, y + dy, q * k); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, 190, 0, 250); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); })); t.encoding = THREE.sRGBEncoding; return t; });

/* Trim sheet: one texture, four strips (plaster, masonry, roof slate, timber), shared by every building */
trimU.value = new THREE.CanvasTexture(paper(512, 512, c => { const r = rnd(61), H = 128; c.fillStyle = '#bdbdbd'; c.fillRect(0, 0, 512, 512); const at = (b, f) => { c.save(); c.beginPath(); c.rect(0, (3 - b) * H, 512, H); c.clip(); c.translate(0, (3 - b) * H); f(); c.restore(); }, g = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  at(0, () => { for (let i = 0; i < 420; i++) { c.fillStyle = g(r() < .5 ? 150 : 225, .12); c.beginPath(); c.ellipse(r() * 512, r() * H, 4 + r() * 20, 2 + r() * 8, r() * 3, 0, 7); c.fill(); } c.strokeStyle = g(110, .5); c.lineWidth = 1; for (let i = 0; i < 9; i++) { let x = r() * 512, y = r() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x += (r() - .4) * 22, y += (r() - .5) * 20); c.stroke(); } });
  at(1, () => { for (let j = 0; j < 4; j++) for (let i = -1; i < 9; i++) { const x = i * 64 + (j % 2) * 32, v = 160 + r() * 70 | 0; c.fillStyle = g(v); c.fillRect(x + 2, j * 32 + 2, 60, 28); c.fillStyle = g(250, .35); c.fillRect(x + 2, j * 32 + 2, 60, 4); c.fillStyle = g(60, .35); c.fillRect(x + 2, j * 32 + 26, 60, 4); } c.fillStyle = g(95, .8); for (let j = 0; j < 5; j++) c.fillRect(0, j * 32 - 2, 512, 3); });
  at(2, () => { for (let i = 0; i < 300; i++) { c.fillStyle = g(r() < .5 ? 140 : 235, .22); c.fillRect(r() * 512, r() * H, 2 + r() * 3, 14 + r() * 40); } });
  at(3, () => { for (let i = 0; i < 170; i++) { c.fillStyle = g(r() < .6 ? 105 : 240, .28); c.fillRect(r() * 512 - 60, r() * H, 80 + r() * 200, 1 + r() * 2.4); } });
})); trimU.value.wrapS = THREE.RepeatWrapping; trimU.value.anisotropy = 4;

/* ---------- Sky: gradient dome and painted clouds, carried along with the camera ---------- */
const sky = new THREE.Group(); scene.add(sky); let dome;
{ const g = new THREE.SphereGeometry(300, 24, 16), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -3; sky.add(dome);
  const r = rnd(41); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * .3, e = .1 + r() * .32, s = 60 + r() * 70, m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: cloudT[i % 3], transparent: true, fog: false, depthWrite: false })); m.position.set(Math.cos(a) * 260 * Math.cos(e), 260 * Math.sin(e), Math.sin(a) * 260 * Math.cos(e)); m.lookAt(0, 0, 0); m.renderOrder = -2; sky.add(m); } sky.traverse(o => o.frustumCulled = false); }
function skyColours(b) { const p = dome.geometry.attributes.position, c = dome.geometry.attributes.color, hi = lin(b.sky), lo = lin(b.haze); for (let i = 0; i < p.count; i++) { COL.copy(lo).lerp(hi, Math.min(1, Math.max(0, p.getY(i) / 300 * 2.1))); c.setXYZ(i, COL.r, COL.g, COL.b); } c.needsUpdate = true; }

/* Fire and sparks are soft sprites that always face the camera */
{ const m = GLOW.material, t = new THREE.CanvasTexture(paper(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, '#d8d8d8'); g.addColorStop(.6, '#4a4a4a'); g.addColorStop(1, '#000000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); })); m.map = t; GLOW.geometry = new THREE.PlaneGeometry(.62, .62); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( 0., 0., 0., 1. ); mvPosition.xy += position.xy * length( instanceMatrix[0].xyz ); gl_Position = projectionMatrix * mvPosition;'); }; }

/* ---------- Trees ---------- */
const bump = (x, y, z) => Math.sin(x * 3.1 + y * 1.7) * .5 + Math.sin(y * 4.3 + z * 2.9) * .3 + Math.sin(z * 5.2 + x * 3.7) * .2;
// lobes: [x, y, z, rx, ry]. The crown is pale so each tree can be tinted.
const KINDS3 = [[[0, 2.5, 0, 1.25, 1.35], [.25, 3.9, .1, .95, 1.05]], [[0, 2.7, 0, 1.15, 1.75]], [[-.55, 2.5, .1, 1.05, 1.1], [.65, 2.9, -.15, 1.05, 1.25], [0, 3.9, .1, .9, .95]], [[0, .85, 0, .95, 1.05]],
  [[0, 2.1, 0, .62, 1.35], [0, 3.5, 0, .46, 1.35]], // cypress
  [[-.5, 3.35, 0, 1.05, .52], [.6, 3.5, .15, 1.1, .55], [0, 3.75, -.35, .95, .5]],
  [[0, 1.35, 0, 1.45, .62], [0, 2.2, 0, 1.18, .66], [0, 3.05, 0, .9, .66], [0, 3.85, 0, .6, .66], [0, 4.55, 0, .32, .7]]]; // fir // umbrella pine
function crown(lobes, w = 9, h = 7) {
  const pos = [], nor = [], col = [], r = rnd(5); for (const [X, Y, Z, rx, ry] of lobes) { const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + bump(x + X, y + Y, z) * .1; p.setXYZ(i, X + x * rx * k, Y + y * ry * k, Z + z * rx * k); } const q = g.toNonIndexed(), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); pos.push(x, y, z); V.set((x - X) / rx, (y - Y) / ry, (z - Z) / rx).normalize(); nor.push(V.x, V.y, V.z); const s = .66 + .3 * (V.y * .5 + .5) + (r() - .5) * .1; col.push(s, s, s); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return pack(o);
}
function leaves(lobes, n) { // small cards of leaves over the crown, lit as if they were its surface
  const pos = [], nor = [], col = [], uv = [], r = rnd(17), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(); for (const [X, Y, Z, rx, ry] of lobes) for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, t = i * 2.39996, k = Math.sqrt(1 - y * y); V.set(Math.cos(t) * k, y, Math.sin(t) * k); q.copy(V); q.x += (r() - .5) * 1.1; q.y += (r() - .5) * 1.1; q.z += (r() - .5) * 1.1; q.normalize(); a.set(q.y, -q.x, .3 * q.z + .1).cross(q).normalize(); b.crossVectors(q, a); const s = .23 + r() * .13, c0 = .74 + .3 * (y * .5 + .5) + (r() - .5) * .3, ox = X + V.x * rx * 1.04, oy = Y + V.y * ry * 1.04, oz = Z + V.z * rx * 1.04;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const e = (u - .5) * 2 * s, f = (v - .5) * 2 * s; pos.push(ox + a.x * e + b.x * f, oy + a.y * e + b.y * f, oz + a.z * e + b.z * f); nor.push(V.x, V.y, V.z); uv.push(u, v); col.push(c0, c0, c0); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Uint8Array(uv.map(v => v * 255)), 2, true)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return pack(o);
}
const leafM = new THREE.MeshLambertMaterial({ map: leafT, alphaTest: .45, vertexColors: true, side: THREE.DoubleSide });
patch(leafM, { see: 1, flat: 1, map: 'vec4 lt = texture2D( map, vUv ); diffuseColor.a *= lt.a; diffuseColor.rgb *= .8 + .24 * min( 1., lt.r / max( lt.a, .05 ) );' });
const NEARMAX = 70;
const crowns = KINDS3.map(l => crown(l)), leafG = KINDS3.map((l, i) => leaves(l, [200, 330, 200, 170, 190, 150, 105][i])), trunkG = build([[cyl(.13, .27, 2.2, 9), '#7d5a44', 0, 1.02, 0], [cone(.42, .55, 7), '#76543f', 0, .2, 0], [cyl(.06, .1, 1.1, 7), '#8a6248', .3, 1.9, 0, 0, 0, -.6], [cyl(.05, .09, .9, 7), '#7c573f', -.24, 1.8, .1, .3, 0, .6]]);
/* Packs hold only what the camera can see this frame: one draw per species and detail level */
class Pack { constructor(g, m, cap) { this.m = new THREE.InstancedMesh(g, m, cap); this.m.setColorAt(0, WHITE); this.m.frustumCulled = false; this.m.count = 0; this.cap = cap; this.n = 0; scene.add(this.m); } add(t) { if (this.n >= this.cap) return; this.m.instanceMatrix.array.set(t.m, this.n * 16); const c = this.m.instanceColor.array, i = this.n * 3; c[i] = t.c.r; c[i + 1] = t.c.g; c[i + 2] = t.c.b; this.n++; } done() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.updateRange.count = this.n * 16; m.instanceColor.updateRange.count = this.n * 3; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } this.n = 0; } }
const crownP = crowns.map(g => new Pack(g, landM, 560)), leafP = leafG.map(g => new Pack(g, leafM, NEARMAX)), trunkP = new Pack(trunkG, landM, 900), SP = KINDS3.length;
/* Billboard impostors: each species is photographed once from the side and once from the map's angle, then far trees are single cards */
const cardRT = new THREE.WebGLRenderTarget(256 * SP, 512, { encoding: THREE.sRGBEncoding, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), rowU = { value: 0 };
{ const st = new THREE.Scene(), o = new THREE.OrthographicCamera(-3.2, 3.2, 3.2, -3.2, .1, 60), cm = new THREE.MeshLambertMaterial({ vertexColors: true }), lm = patch(new THREE.MeshLambertMaterial({ map: leafT, alphaTest: .45, vertexColors: true, side: THREE.DoubleSide }), { flat: 1, map: 'vec4 lt = texture2D( map, vUv ); diffuseColor.a *= lt.a; diffuseColor.rgb *= .8 + .24 * min( 1., lt.r / max( lt.a, .05 ) );' }); st.add(...lamps()); gl.setClearColor('#8a8f76', 0); gl.setRenderTarget(cardRT); gl.clear(); gl.autoClear = false; cardRT.scissorTest = true;
  KINDS3.forEach((_, k) => { const g = new THREE.Group(); g.add(new THREE.Mesh(crowns[k], cm), new THREE.Mesh(leafG[k], lm)); if (k !== 3) g.add(new THREE.Mesh(trunkG, cm)); st.add(g); for (const [row, pit] of [[0, .1], [1, .8]]) { cardRT.viewport.set(k * 256, row * 256, 256, 256); cardRT.scissor.set(k * 256, row * 256, 256, 256); gl.setRenderTarget(cardRT); o.position.set(Math.cos(pit) * .707 * 20, 2.6 + Math.sin(pit) * 20, Math.cos(pit) * .707 * 20); o.lookAt(0, 2.6, 0); gl.render(st, o); } st.remove(g); }); gl.autoClear = true; gl.setRenderTarget(null); }
const cardM = new THREE.MeshBasicMaterial({ map: cardRT.texture, alphaTest: .45 }); cardM.onBeforeCompile = s => { s.uniforms.rowU = rowU; s.vertexShader = 'attribute float kind; uniform float rowU;\n' + s.vertexShader.replace('#include <uv_vertex>', `vUv = vec2( ( uv.x + kind ) / ${SP}., ( uv.y + rowU ) / 2. );`).replace('#include <project_vertex>', 'float sc = length( instanceMatrix[0].xyz ); vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( 0., 2.6, 0., 1. ); mvPosition.xy += position.xy * 3.2 * sc; gl_Position = projectionMatrix * mvPosition;'); };
const cardP = new Pack(new THREE.PlaneGeometry(2, 2), cardM, 1500), kindA = new THREE.InstancedBufferAttribute(new Float32Array(1500), 1); cardP.m.geometry.setAttribute('kind', kindA);

/* ---------- Grass and flowers, only around the camera ---------- */
const GRASS = 3400, FLOW = 620; let grassI, flowI;
{ const pos = [], nor = [], col = [], r = rnd(3); for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = r() * .26, x = Math.cos(a) * d, z = Math.sin(a) * d, b = r() * 6.28, w = .035 + r() * .02, h = .24 + r() * .26, lx = (r() - .5) * .22, lz = (r() - .5) * .22; pos.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + lx, h, z + lz); for (const s of [.82, .82, 1.25]) { nor.push(0, 1, 0); col.push(s, s, s * .92); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const gm = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { sway: 1, sun: 1, flat: 1 });
  grassI = new THREE.InstancedMesh(g, gm, GRASS);
  const P = [[cyl(.012, .012, .3, 4), '#7f9a4a', 0, .15, 0], [new THREE.SphereGeometry(.035, 6, 4), '#ffe08a', 0, .32, 0]]; const f = build(P, true), pp = [], pn = [], pc = []; const push = (g, c) => { const a = g.attributes.position, n = g.attributes.normal, k = g.attributes.color; for (let i = 0; i < a.count; i++) { pp.push(a.getX(i), a.getY(i), a.getZ(i)); pn.push(0, 1, 0); c ? pc.push(c, c, c) : pc.push(k.getX(i), k.getY(i), k.getZ(i)); } }; push(f); 
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, e = new THREE.CircleGeometry(.06, 6).rotateX(-Math.PI / 2).rotateZ(.25).translate(.065, .31, 0).rotateY(a).toNonIndexed(); push(e, 1); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(pn, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); flowI = new THREE.InstancedMesh(fg, gm, FLOW);
  for (const m of [grassI, flowI]) { m.count = 0; m.frustumCulled = false; m.setColorAt(0, WHITE); m.receiveShadow = true; scene.add(m); } }

/* ---------- Land ---------- */
let S = null; const look = new THREE.Vector3(W / 2, 0, W / 2), colOf = t => S.teams[t].emp, hex = t => TEAM[colOf(t)].c, COIN = $('.chip svg').outerHTML;
let isle = null, vilM = [], ring, trees = [], grainOf, near0 = [1e9, 1e9, 0], stones = [], rockTop = new Float32Array(N * N); const PX = 1536;
const mini = document.createElement('canvas'); mini.width = mini.height = N; const biome = () => BIOME[War.TYPES.find(t => t.id === S.type).biome], roof = t => mixc(hex(t), S.teams[t].wild ? '#c9a766' : '#8d8577', S.teams[t].wild ? .5 : .14);
const groundM = (map, k) => patch(new THREE.MeshLambertMaterial({ map }), { sun: 1, map: `#include <map_fragment>\nfloat gr = texture2D( grainU, vUv * ${k.toFixed(1)} ).r * .62 + texture2D( grainU, vUv * ${(k * .23).toFixed(2)} ).r * .38; diffuseColor.rgb *= .42 + gr * 1.16;` });
function paintGround(b, r) {
  const c = paper(PX, PX, c => {
    const u = PX / SPAN; c.fillStyle = b.base; c.fillRect(0, 0, PX, PX); c.translate(PAD * u, PAD * u); c.scale(u, u);
    for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * W, q = 3 + r() * 7, g = c.createRadialGradient(x, y, 0, x, y, q), k = [b.g[0], b.g[1], mixc(b.base, '#fff3a0', .35), mixc(b.base, '#2f5a30', .3)][r() * 4 | 0]; g.addColorStop(0, k + '66'); g.addColorStop(1, k + '00'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
    S.map.forEach((t, i) => { if (t !== War.WOOD && t !== War.ROCK) return; const x = (i % N + .5) * T, y = ((i / N | 0) + .5) * T, g = c.createRadialGradient(x, y, 0, x, y, 2.3), k = t === War.WOOD ? mixc(b.base, '#3a4a20', .5) : mixc(b.base, '#8a8066', .7); g.addColorStop(0, k + 'aa'); g.addColorStop(1, k + '00'); c.fillStyle = g; c.fillRect(x - 2.3, y - 2.3, 4.6, 4.6); });
    // Flower drifts read as soft colour from far away
    for (let i = 0; i < 120; i++) { const x = r() * W, y = r() * W, k = b.flowers[r() * b.flowers.length | 0]; for (let j = 0; j < 34; j++) { const a = r() * 6.28, d = Math.sqrt(r()) * 4; c.fillStyle = k + 'b0'; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, .06 + r() * .07, 0, 7); c.fill(); } }
    // River bed: wet earth and sand along both banks
    if (S.map.includes(War.RIVER)) { c.lineCap = c.lineJoin = 'round'; const sand = mixc(b.path, '#efe0b4', .45); for (const [wd, col] of [[7.4, sand + '38'], [6.2, sand + '70'], [5, sand + 'e0'], [4.2, mixc(sand, '#5b4a34', .45)]]) for (const p of War.rivers(S.type, S.seed)) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); } }
    // Worn paths between neighbouring villages, and a trodden yard in each
    const done = new Set(); c.lineCap = c.lineJoin = 'round'; for (const v of S.vil) for (const w of S.vil.filter(o => o !== v).sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y)).slice(0, 3)) { const key = Math.min(v.i, w.i) + '-' + Math.max(v.i, w.i); if (done.has(key)) continue; done.add(key); const p = War.trail(S.map, v.x, v.y + 2.6, w.x, w.y + 2.6).map(n => [(n % N + .5) * T + (r() - .5) * .9, ((n / N | 0) + .5) * T + (r() - .5) * .9]); if (p.length < 3) continue; for (const [wd, col] of [[3, b.path + '30'], [2.2, b.path + '70'], [1.5, b.path + 'd8'], [.7, mixc(b.path, '#fff2cf', .3) + '90']]) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[p.length - 1]); c.stroke(); } }
    // Ambient occlusion baked into the paint: soft dark where trees, rocks and houses meet the ground
    const ao = (x, y, q, k) => { const g = c.createRadialGradient(x, y, q * .2, x, y, q); g.addColorStop(0, `rgba(38,44,26,${k})`); g.addColorStop(1, 'rgba(38,44,26,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }; c.globalCompositeOperation = 'multiply'; for (const t of trees) if (t.x > -PAD && t.z > -PAD && t.x < W + PAD && t.z < W + PAD) ao(t.x, t.z, 1.5 * t.s, .42); c.globalCompositeOperation = 'source-over';
    for (const v of S.vil) for (const [q, col] of [[5.4, b.path + '55'], [4.7, b.path + 'c0'], [3.4, mixc(b.path, '#fff2cf', .3) + '80']]) { const g = c.createRadialGradient(v.x, v.y, q * .6, v.x, v.y, q); g.addColorStop(0, col); g.addColorStop(1, b.path + '00'); c.fillStyle = g; c.beginPath(); c.arc(v.x, v.y, q, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'multiply'; for (const v of S.vil) { ao(v.x, v.y, 2.3, .55); for (const [a, b] of War.huts(v.i)) ao(v.x + a * T, v.y + b * T, 1.8, .5); }
  });
  const s = paper(256, 256, x => x.drawImage(c, 0, 0, 256, 256)); grainOf = s.getContext('2d').getImageData(0, 0, 256, 256).data; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
const rockG = det => [1, 2].map(k => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + bump(x * k + k, y * 1.3, z * 1.2) * .24; p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const moss = Math.max(0, n.getY(i) - .55) * 2, a = lin('#a7a294'), b = lin('#8fae62'); COL.copy(a).lerp(b, Math.min(1, moss)); const s = .8 + p.getY(i) * .16; c.push(COL.r * s, COL.g * s, COL.b * s); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return pack(g); }), stoneG = rockG(2), stoneLow = rockG(1);

const item = (x, y, z, s, h, k, a, c) => { M4.compose(V.set(x, y, z), Q.setFromAxisAngle(V2.set(0, 1, 0), a), V2.set(s, h, s)); return { x, y, z, s, k, c, m: new Float32Array(M4.elements), hid: false }; };
function makeTrees(b, r) {
  const kind = () => b.trees[r() * b.trees.length | 0];
  // Trees on every wood tile, a hedge of them round the edge, more on the hills
  trees = []; const add = (x, z, s, k, y = 0) => { const c = lin(b.leaf[r() * b.leaf.length | 0]).multiplyScalar(.92 + r() * .2); trees.push(item(x, y, z, s, s, k, r() * 6.28, c)); }, thick = War.TYPES.find(t => t.id === S.type).wood > .3;
  S.map.forEach((t, i) => { if (t !== War.WOOD || r() < (thick ? .5 : .22)) return; const x = (i % N + .5) * T, z = ((i / N | 0) + .5) * T; const old = r() < .1; add(x + (r() - .5) * .9, z + (r() - .5) * .9, old ? 1.9 + r() * .5 : 1.05 + r() * .55, kind()); if (r() < .4) add(x + (r() - .5) * 2, z + (r() - .5) * 2, .5 + r() * .5, 3); });
  // Bushes and reeds along the river
  if (S.map.includes(War.RIVER)) for (const p of War.rivers(S.type, S.seed)) for (let i = 3; i < p.length - 3; i += 3) { const [x, z] = p[i], a = Math.atan2(p[i + 1][1] - p[i - 1][1], p[i + 1][0] - p[i - 1][0]) + (r() < .5 ? 1.57 : -1.57), q = 2.5 + r() * 1.4, u = x + Math.cos(a) * q, w = z + Math.sin(a) * q; if (r() < .34 && !spots2(u, w)) add(u, w, r() < .12 ? 1.3 + r() * .6 : .35 + r() * .35, r() < .12 ? kind() : 3); }
  for (let i = 0; i < 230; i++) { const e = i % 4, a = r() * (W + 14) - 7, o = 1.8 + r() * 14, x = e === 0 ? -o : e === 1 ? W + o : a, z = e === 2 ? -o : e === 3 ? W + o : a; add(x, z, 1.2 + r() * 1, r() < .16 ? 3 : kind()); } for (let i = 0; i < 80; i++) { const a = r() * 6.28, q = W * .76 + 4 + r() * 22; add(W / 2 + Math.cos(a) * q, W / 2 + Math.sin(a) * q, 1.6 + r() * 1.2, kind(), 0); }
  stones = []; rockTop.fill(0); S.map.forEach((t, i) => { if (t !== War.ROCK) return; const x = (i % N + .5) * T, z = ((i / N | 0) + .5) * T, nb = [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1].filter(k => S.map[i + k] === War.ROCK).length, big = Math.max(0, nb - 3), h = 1.4 + r() * 1.9 + big * (.75 + r() * .45), g = lin('#ffffff').multiplyScalar(.92 + r() * .16); rockTop[i] = h * .8; stones.push(item(x + (r() - .5) * .4, h * .25, z + (r() - .5) * .4, 1.35 + r() * .4 + big * .09, h, r() * 2 | 0, r() * 6.28, g)); if (r() < .5) { const q = .4 + r() * .5; stones.push(item(x + (r() - .5) * 1.6, q * .25, z + (r() - .5) * 1.6, .5 + r() * .4, q, r() * 2 | 0, r() * 6.28, g)); } });
  for (const H of War.hills()) for (let i = 0; i < 26; i++) { const a = r() * 6.28; if (H.ramps.some(q => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < .32)) continue; const q = 13.6 + r() * 2, s = .4 + r() * .9; r() < .3 ? add(H.x + Math.cos(a) * (q + 1), H.y + Math.sin(a) * (q + 1), .8 + r() * .8, kind()) : stones.push(item(H.x + Math.cos(a) * q, s * .3, H.y + Math.sin(a) * q, s, s * (.8 + r() * .9), r() * 2 | 0, r() * 6.28, WHITE)); }
  if (S.map.includes(War.RIVER)) for (const p of War.rivers(S.type, S.seed)) for (let i = 2; i < p.length; i += 2) { const s = .12 + r() * r() * .55, a = r() * 6.28, d = r() < .6 ? 1.7 + r() * .9 : r() * 1.4; stones.push(item(p[i][0] + Math.cos(a) * d, s * .15, p[i][1] + Math.sin(a) * d, s, s * .8, r() * 2 | 0, r() * 6.28, WHITE)); }
  for (let i = 0; i < 90; i++) { const q = .1 + r() * .1; stones.push(item(r() * W, q * .25, r() * W, .12 + r() * .16, q, r() * 2 | 0, r() * 6.28, WHITE)); }
}
const spots2 = (x, z) => S.vil.some(v => Math.hypot(v.x - x, v.y - z) < (v.hill ? 17 : 8)) || S.map[Math.max(0, Math.min(N - 1, z / T | 0)) * N + Math.max(0, Math.min(N - 1, x / T | 0))] === War.BRIDGE;
let lightDirty = true;
/* Light baking: the sun's shadows for the whole land are drawn once into a texture, then only read. Runs again when a village or camp changes. */
const castM = new THREE.MeshBasicMaterial(), bakeS = new THREE.Scene(), bakeL = new THREE.DirectionalLight('#fff', 1), bakeC = new THREE.OrthographicCamera(-1, 1, 1, -1, .005, 2), bakeP = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#000', opacity: 1 }));
{ const l = bakeL.shadow; bakeL.castShadow = true; l.mapSize.set(2048, 2048); l.bias = -.0008; l.normalBias = .05; Object.assign(l.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 260 }); bakeP.position.set(W / 2, 0, W / 2); bakeP.receiveShadow = true; bakeC.up.set(0, 0, -1); bakeS.add(bakeL, bakeL.target, bakeP); }
function bakeLight() {
  lightDirty = false; const tmp = [], cast = (g, l) => { if (!l.length) return; const m = new THREE.InstancedMesh(g, castM, l.length); l.forEach((t, i) => m.instanceMatrix.array.set(t.m, i * 16)); m.castShadow = true; m.frustumCulled = false; bakeS.add(m); tmp.push(m); };
  crowns.forEach((g, k) => cast(g, trees.filter(t => t.k === k))); cast(trunkG, trees.filter(t => t.k !== 3)); stoneG.forEach((g, k) => cast(g, stones.filter(t => t.k === k))); for (const m of [...vilM.map(v => v.body), campM, ...hillG]) if (m) { const c = new THREE.Mesh(m.geometry, castM); m.getWorldPosition(c.position); c.castShadow = true; c.frustumCulled = false; bakeS.add(c); tmp.push(c); }
  const old = gl.getClearColor(new THREE.Color()), oa = gl.getClearAlpha(), h = SPAN / 4; gl.setClearColor('#ffffff', 1); lightRT.scissorTest = true;
  for (let i = 0; i < 4; i++) { const a = i % 2, b = i >> 1, x = -PAD + h + a * h * 2, z = -PAD + h + b * h * 2; bakeL.target.position.set(x, 0, z); bakeL.position.set(x, 0, z).addScaledVector(SUN, 1.3); bakeL.target.updateMatrixWorld(); Object.assign(bakeC, { left: -h, right: h, top: h, bottom: -h }); bakeC.position.set(x, .02, z); bakeC.lookAt(x, 0, z); bakeC.updateProjectionMatrix(); lightRT.viewport.set(a * 1024, (1 - b) * 1024, 1024, 1024); lightRT.scissor.copy(lightRT.viewport); gl.setRenderTarget(lightRT); gl.render(bakeS, bakeC); }
  gl.setRenderTarget(null); gl.setClearColor(old, oa); for (const m of tmp) { bakeS.remove(m); if (m.isInstancedMesh) m.dispose(); }
}
function scenery() {
  campKey = '?'; if (isle) { scene.remove(isle); isle.traverse(o => { if (o.keepMat) return o.geometry.dispose(); if (o.geometry && !o.keep) o.geometry.dispose(); if (o.material?.map) o.material.map.dispose(); }); }
  isle = new THREE.Group(); const b = biome(), r = rnd(S.seed * 97 + 5); scene.background = null; document.body.style.background = b.haze; skyColours(b); scene.fog = new THREE.Fog(lin(b.haze), 60, 260);
  makeTrees(b, r); const g = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN).rotateX(-Math.PI / 2), groundM(paintGround(b, r), 26)); g.position.set(W / 2, 0, W / 2); g.receiveShadow = true; isle.add(g);
  const flat = new THREE.CanvasTexture(paper(4, 4, c => { c.fillStyle = b.base; c.fillRect(0, 0, 4, 4); })); flat.encoding = THREE.sRGBEncoding; const out = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), groundM(flat, 700 / SPAN * 26)); out.position.set(W / 2, -.05, W / 2); isle.add(out);
  // Rolling hills all around
  { const A0 = 90, R0 = 11, pos = [], col = [], ix = [], lo = lin(b.base), hi = lin(mixc(b.base, b.haze, .3)); for (let j = 0; j <= R0; j++) for (let i = 0; i <= A0; i++) { const a = i / A0 * 6.28319, q = W * .76 + 4 + j * 15, h = Math.max(0, j - .5) / R0, y = -.4 + h * (12 + 9 * Math.sin(a * 3 + S.seed) + 6 * Math.sin(a * 7 + 1)) * (1 - Math.max(0, h - .75) * 1.2) + (j ? Math.sin(a * 13 + j) * .7 : 0); pos.push(W / 2 + Math.cos(a) * q, y, W / 2 + Math.sin(a) * q); COL.copy(lo).lerp(hi, h).multiplyScalar(.92 + r() * .12); col.push(COL.r, COL.g, COL.b); } for (let j = 0; j < R0; j++) for (let i = 0; i < A0; i++) { const p = j * (A0 + 1) + i, n = p + A0 + 1; ix.push(p, p + 1, n, p + 1, n + 1, n); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); h.setIndex(ix); h.computeVertexNormals(); const m = new THREE.Mesh(h, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); isle.add(m); }
  for (const m of terrain(b, r)) isle.add(m); lightDirty = true;
  vilM = S.vil.map(v => { const q = new THREE.Group(); q.position.set(v.x, gy(v.x, v.y), v.y); const flat = (a, z, y, op) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, z, 64, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: op, side: 2, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; q.add(m); return m; }; const base = flat(War.REACH - .06, War.REACH + .12, .05, .3), arc = flat(War.REACH - .06, War.REACH + .12, .07, .95); isle.add(q); return { q, base, arc, key: '' }; });
  ring = new THREE.Mesh(new THREE.RingGeometry(.5, .6, 28), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75, depthWrite: false })); ring.rotation.x = -Math.PI / 2; isle.add(ring); scene.add(isle); villages(); near0 = [1e9, 1e9, 0];
  const c = mini.getContext('2d'); S.map.forEach((t, i) => { c.fillStyle = [b.g[(i + (i / N | 0)) % 2], mixc(b.leaf[0], '#2f4a2a', .25), '#8f8b80', b.path, '#4f9fb5', '#a9683a', '#7d7768'][t]; c.fillRect(i % N, i / N | 0, 1, 1); });
}
/* What the camera needs this frame. Frustum culling drops what is outside the view, occlusion culling drops what stands behind
   rock, and distance picks leaves, plain crowns or billboards. */
const FR = new THREE.Frustum(), BS = new THREE.Sphere(), stats = { drawn: 0, cards: 0, culled: 0, hidden: 0 }; let grassN = 0, turnN = 0;
const stoneN = stoneG.map(g => new Pack(g, landM, 420)), stoneF = stoneLow.map(g => new Pack(g, landM, 420));
function behindRock(x, z, top, half) { // true only if rock covers the middle and both edges
  const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, dx = x - cx, dz = z - cz, L = Math.hypot(dx, dz); if (L < 16) return false; const sx = -dz / L * half, sz = dx / L * half;
  for (const e of [0, -1, 1]) { const tx = x + sx * e - cx, tz = z + sz * e - cz; let hit = false; for (let d = 4; d < L - half - 2; d += .9) { const k = d / L, a = (cx + tx * k) / T | 0, b = (cz + tz * k) / T | 0; if (a < 0 || b < 0 || a >= N || b >= N) continue; if (rockTop[b * N + a] > cy + (top - cy) * k) { hit = true; break; } } if (!hit) return false; } return true;
}
function cull() {
  cam.updateMatrixWorld(); M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(M4); turnN = (turnN + 1) % 10; const map = mode !== 'title' && view.mix > .5, C = cam.position, L1 = dev.lod === 'near' ? 200 : dev.lod === 'mid' ? 0 : [32, 26, 20, 14, 0][q], L2 = dev.lod === 'card' ? 0 : dev.lod === 'auto' ? [62, 52, 40, 30, 20][q] : 300; rowU.value = map ? 1 : 0; if (rangeM) rangeM.visible = !map; stats.drawn = stats.cards = stats.culled = stats.hidden = 0; const near = KINDS3.map(() => 0);
  for (let i = 0; i < trees.length; i++) { const t = trees[i]; BS.center.set(t.x, t.y + 2.5 * t.s, t.z); BS.radius = 2.9 * t.s; if (dev.cull && !FR.intersectsSphere(BS)) { stats.culled++; continue; } const d = Math.hypot(t.x - C.x, t.z - C.z); if (map) { kindA.array[cardP.n] = t.k; cardP.add(t); stats.cards++; continue; } if (i % 10 === turnN) t.hid = behindRock(t.x, t.z, t.y + 4.9 * t.s, 1.3 * t.s); if (t.hid && dev.cull) { stats.hidden++; continue; }
    if (d > L2) { kindA.array[cardP.n] = t.k; cardP.add(t); stats.cards++; continue; } stats.drawn++; crownP[t.k].add(t); if (t.k !== 3) { BROWN.m = t.m; trunkP.add(BROWN); } if (d < L1 && near[t.k]++ < NEARMAX) leafP[t.k].add(t); }
  kindA.needsUpdate = true; for (const p of [...crownP, ...leafP, trunkP, cardP]) p.done();
  for (let i = 0; i < stones.length; i++) { const t = stones[i]; BS.center.set(t.x, t.y, t.z); BS.radius = 2.4; if (!FR.intersectsSphere(BS)) continue; const d = Math.hypot(t.x - C.x, t.z - C.z); if (t.s < .4 && (map || d > 26)) continue; (map || d > 34 ? stoneF : stoneN)[t.k].add(t); } for (const p of [...stoneN, ...stoneF]) p.done();
  if (turnN % 3 === 0) vilM.forEach((m, i) => { const v = S.vil[i]; m.q.visible = map || !behindRock(v.x, v.y, 6.4, 5); });
}
const BROWN = { c: new THREE.Color(1, 1, 1), m: null };
// Grass and flowers follow the camera's surroundings
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function meadow(x, z, on) {
  grassI.visible = flowI.visible = on; if (!on) return; if (Math.abs(x - near0[0]) + Math.abs(z - near0[1]) < 2 && near0[2] === q) return; near0 = [x, z, q]; const max = [GRASS, 2700, 1700, 900, 380][q], R = [20, 18, 15, 12, 9][q], st = Math.sqrt(Math.PI * R * R / max) * .97; let n = 0, f = 0;
  const at = (a, c) => { const i = (Math.min(255, Math.max(0, (c + PAD) / SPAN * 256 | 0)) * 256 + Math.min(255, Math.max(0, (a + PAD) / SPAN * 256 | 0))) * 4; return [grainOf[i], grainOf[i + 1], grainOf[i + 2]]; }, fl = biome().flowers;
  for (let j = Math.floor((z - R) / st); j <= (z + R) / st; j++) for (let i = Math.floor((x - R) / st); i <= (x + R) / st; i++) { const h = hash(i, j), a = (i + hash(i + 7, j)) * st, c = (j + hash(i, j + 9)) * st, d = Math.hypot(a - x, c - z); if (d > R || a < -PAD || c < -PAD || a > W + PAD || c > W + PAD) continue; const p = at(a, c); const tl = S.map[Math.min(N - 1, Math.max(0, c / T | 0)) * N + Math.min(N - 1, Math.max(0, a / T | 0))], gh = War.height(a, c); if (tl === War.RIVER || tl === War.BRIDGE || tl === War.CLIFF || gh > 0 && (gh < War.HILL.h || War.hills().some(H => Math.hypot(H.x - a, H.y - c) < 5.4)) || !gh && p[0] > p[1] * 1.1) continue; const s = (.75 + h * .7) * Math.min(1, (R - d) / 5);
    if (n < max) { M4.compose(V.set(a, gh, c), Q.setFromAxisAngle(V2.set(0, 1, 0), h * 6.28), V2.set(s * 1.25, s, s * 1.25)); grassI.setMatrixAt(n, M4); COL.setRGB(p[0] / 255, p[1] / 255, p[2] / 255).convertSRGBToLinear(); grassI.setColorAt(n++, COL); }
    const patch = Math.sin(a * .21 + 1.3) + Math.sin(c * .27) + Math.sin((a + c) * .13); if (patch > .5 && hash(i + 31, j + 5) < .3 && f < FLOW) { M4.compose(V.set(a + .2, gh, c + .2), Q.setFromAxisAngle(V2.set(0, 1, 0), h * 6.28), V2.set(s * 1.25, s * 1.15, s * 1.25)); flowI.setMatrixAt(f, M4); flowI.setColorAt(f++, lin(fl[(Math.floor(a / 7) * 3 + Math.floor(c / 9) + (h < .2) + 90) % fl.length])); } }
  grassI.count = n; flowI.count = f; for (const m of [grassI, flowI]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  grassN = n;
}

/* ---------- Cottages ---------- */
const PLA = '#f3e7cb', PLB = '#e2d0a8', QU = '#e3c68c', QU2 = '#d0ad74', TIM = '#8a5f40';
function shingles(w, h, d, c, r) { // rows of tiles on both slopes, plaster gable ends below
  const a = Math.atan2(h, w / 2), L = Math.hypot(h, w / 2) + .16, o = [[gable(w - .06, h - .04, d - .12), PLA, 0, 0, 0]]; for (const s of [1, -1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const t = (i + .5) / 5 * L - .16; o.push([box(L / 5 + .07, .07, d / 5 + .005), shade(c, .84 + r() * .3), s * (w / 2 - t * Math.cos(a)), t * Math.sin(a) + .05, -d / 2 + (j + .5) * d / 5, 0, 0, s * -a + s * .1]); } o.push([box(.16, .1, d + .06), shade(c, .8), 0, h + .06, 0]); return o; }
const quoin = (x, z, h) => { const o = []; for (let i = 0, y = .1; y < h - .05; i++, y += .24) o.push([box(i % 2 ? .24 : .18, .21, i % 2 ? .18 : .24), i % 3 ? QU : QU2, x, y, z]); return o; };
const bush = (x, z, s, c = '#7da25a') => [[new THREE.SphereGeometry(s, 8, 6), c, x, s * .6, z], [new THREE.SphereGeometry(s * .7, 7, 5), shade(c, 1.1), x + s * .8, s * .45, z + s * .3], [new THREE.SphereGeometry(.05, 5, 4), '#f3a9b6', x + s * .3, s * 1.45, z + s * .5], [new THREE.SphereGeometry(.05, 5, 4), '#f3a9b6', x - s * .5, s * 1.2, z + s * .6]];
const pane = (x, y, z, turn = 0) => [[box(.42, .5, .06), TIM, x, y, z, 0, turn], [box(.31, .39, .08), '#ffe3a1', x, y, z, 0, turn], [box(.04, .39, .1), TIM, x, y, z, 0, turn], [box(.31, .04, .1), TIM, x, y, z, 0, turn]];
const door = (x, z) => [[box(.56, .95, .08), QU2, x, .47, z], [box(.42, .84, .1), TIM, x, .42, z + .01], [new THREE.SphereGeometry(.035, 5, 4), gold, x + .13, .42, z + .08]];
function cottage(c, seed, wall = PLA) { const r = rnd(seed), h = 1.3 + r() * .25; return [[box(1.7, h, 1.6), wall, 0, h / 2, 0], ...[[.85, .8], [-.85, .8], [.85, -.8], [-.85, -.8]].flatMap(([x, z]) => quoin(x, z, h)), ...shift(shingles(1.98, 1.15, 1.86, c, r), 0, 0, h), ...door(-.3, .81), ...pane(.42, .78, .81), ...pane(.86, .8, 0, Math.PI / 2), [box(.3, .9, .3), QU2, .45, h + .85, -.4], [box(.38, .1, .38), QU, .45, h + 1.32, -.4], ...bush(.95, 1, .26), ...bush(-1.02, .7, .2, '#8fae5a')]; }
function tower(q, h, c, r, top) { const o = [[cyl(q, q * 1.05, h, 16), PLA, 0, h / 2, 0], [cyl(q * 1.09, q * 1.12, .22, 16), QU2, 0, .11, 0], [cyl(q * 1.05, q * 1.05, .14, 16), QU, 0, h * .62, 0], [cyl(q * 1.1, q * 1.02, .18, 16), QU2, 0, h - .06, 0]]; for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7, e = t => q * 1.36 * Math.pow(1 - t, 1.12); o.push([cyl(Math.max(.02, e(b) + .02), e(a) + .05, top / 7 + .03, 14), shade(c, .86 + r() * .26), 0, h + top * (a + b) / 2, 0]); } o.push([new THREE.SphereGeometry(.09, 8, 6), gold, 0, h + top + .06, 0], [cone(.05, .3, 8), gold, 0, h + top + .24, 0]); return o; }
const hall = (l, c, home) => { const r = rnd(l * 7 + 3), k = home ? 1.12 : .95, h = 2.5 * k; const o = [...shift(tower(.8 * k, h, c, r, 1.9 * k), -.25, -.15), ...shift([[box(1.25, 1.5 * k, 1.35), PLA, 0, .75 * k, 0], ...quoin(.62, .67, 1.5 * k), ...quoin(.62, -.67, 1.5 * k), ...shift(shingles(1.5, .95, 1.55, c, r), 0, 0, 1.5 * k), ...door(.1, .69), ...pane(.64, .85, 0, Math.PI / 2)], .62, .2), ...pane(-.25, h * .78, .8 * k - .13), ...bush(1.2, 1.05, .28), ...bush(-1, .85, .24, '#8fae5a')]; if (home) o.push(...shift(tower(.42, 1.9, c, r, 1.15), .95, -.75)); return o; };
const wheat = () => { const o = [[box(1.9, .06, 1.9), '#a9794a', 0, .03, 0]], r = rnd(8); for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) o.push([cone(.09, .5 + r() * .2, 5), r() < .5 ? '#f0c65a' : '#e2b347', -.8 + j * .2, .3, -.75 + i * .3, (r() - .5) * .3, 0, (r() - .5) * .3]); return o; };
const BAND = { [PLA]: 0, [PLB]: 0, [QU]: 1, [QU2]: 1, '#c9b48c': 1, '#d8c39a': 1, [TIM]: 3, '#a77950': 3, '#a9683a': 3, '#8a5532': 3 };
function trimmed(ps) { const b = []; for (const [g, c] of ps) { const n = g.index ? g.index.count : g.attributes.position.count, k = BAND[c] ?? (g.type === 'BoxGeometry' || g.type === 'CylinderGeometry' ? 2 : -1); for (let i = 0; i < n; i++) b.push(k); } const o = build(ps); o.setAttribute('trim', new THREE.BufferAttribute(new Int8Array(b), 1)); return o; }
function villages() { // rebuild a village only when its owner or buildings change
  S.vil.forEach((v, i) => {
    const m = vilM[i], key = [v.o, S.teams[v.o].emp, v.l, v.w, Object.keys(v.ft || {}).sort()].join(); if (m.key === key) return; m.key = key; if (m.body) { m.q.remove(m.body); m.body.geometry.dispose(); } const c = roof(v.o), home = i < 4 && v.home >= 0, own = home ? S.teams[v.home].emp : -1, ps = settlement(v, i, c, own);
    m.body = new THREE.Mesh(trimmed(ps), wallM); m.q.add(m.body); lightDirty = true; });
}

/* ---------- Camera: over the captain's shoulder, or high above the whole land ---------- */
const view = { yaw: -2.356, tilt: 0, face: null, mix: 1, h: 3.4, d: 7 }, pA = new THREE.Vector3(), tA = new THREE.Vector3(), pB = new THREE.Vector3(), tB = new THREE.Vector3();
function camera(me, al, dt) {
  const tall = cam.aspect < 1, ease = k => 1 - Math.exp(-dt * k);
  if (mode === 'title') { const v = S.vil[0], a = .5 + (calm ? 0 : Math.sin(clock * .06) * .6), d = tall ? 21 : 17; cam.fov = tall ? 52 : 40; cam.position.set(v.x + Math.cos(a) * d, 5.4, v.y + Math.sin(a) * d); cam.lookAt(v.x, tall ? 2.6 : 4, v.y); look.set(v.x, 0, v.y); view.mix = 1; dist = 130; }
  else {
    view.mix += ((over ? 1 : 0) - view.mix) * ease(over ? 4 : 3.4); if (Math.abs(view.mix - (over ? 1 : 0)) < .002) view.mix = over ? 1 : 0;
    const x = me ? me.px + (me.x - me.px) * al : S.teams[0].ax, z = me ? me.py + (me.y - me.py) * al : S.teams[0].ay;
    const G = gy(x, z); view.g = view.g == null || Math.abs(G - view.g) > 3.9 && dt < .001 ? G : view.g + (G - view.g) * ease(6); if (me) me.gy = me.gy == null ? G : me.gy;
    // Turn with the walk, and swing towards what matters when a fight begins
    if (view.face !== null) { const d = Math.atan2(Math.sin(view.face - view.yaw), Math.cos(view.face - view.yaw)); view.yaw += d * ease(4); if (Math.abs(d) < .05) view.face = null; } else if (!over && mode === 'play') view.yaw += turnBy() * dt;
    const sq = S.units.filter(u => u.t === 0 && u.g < 0), rows = Math.min(5, Math.ceil(sq.length / 5)), big = sq.some(u => u.k === 4), f = [Math.cos(view.yaw), Math.sin(view.yaw)]; let D = (tall ? 7.4 : 6.2) + Math.max(0, rows - 1) * .7 + (big ? 1.4 : 0), H = 2.9 + Math.max(0, rows - 1) * .4 + (big ? .7 : 0);
    view.d += (D - view.d) * ease(3); view.h += (H - view.h) * ease(2.5); const sway0 = .6; pA.set(x - f[0] * view.d + -f[1] * sway0, view.g + view.h + view.tilt * 3, z - f[1] * view.d + f[0] * sway0); pA.y = Math.max(pA.y, War.height(pA.x, pA.z) + 1.7); tA.set(x + f[0] * 5, view.g + 1.5 - view.tilt * 2, z + f[1] * 5);
    // High view
    let d = far.d, tx = far.x, tz = far.z; const cardUp = tall && !$('#card').hidden ? cardPx : 0, o = cardUp / 2 * (2 * d * Math.tan(13 * Math.PI / 180) / hpx) / .717 * Math.SQRT1_2; tx += o; tz += o; if (!tall && !$('#card').hidden && $('#card').className) { const s = wpx * .17 * 2 * d * Math.tan(13 * Math.PI / 180) / hpx * Math.SQRT1_2; tx -= s; tz += s; } const k = ease(7); far.lx = (far.lx ?? tx) + (tx - (far.lx ?? tx)) * k; far.lz = (far.lz ?? tz) + (tz - (far.lz ?? tz)) * k; dist += (d - dist) * k; const h = dist * .7 * Math.SQRT1_2; pB.set(far.lx + h, dist * .72, far.lz + h); tB.set(far.lx, 0, far.lz);
    const m = view.mix * view.mix * (3 - 2 * view.mix); cam.position.lerpVectors(pA, pB, m); tA.lerp(tB, m); cam.fov = (tall ? 64 : 50) * (1 - m) + 26 * m; const j = calm ? 0 : shake * .25 * Math.sin(clock * 60); cam.position.y += j; cam.position.x += j; cam.lookAt(tA); over ? look.set(far.lx, 0, far.lz) : look.set(x, 0, z);
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); eyeU.value.copy(cam.position); if (mode === 'title') { manU.value.set(S.vil[0].x, 2.4, S.vil[0].y).lerp(cam.position, .42); clearU.value = 5; } else { manU.value.set(look.x, 1.1 + (view.g || 0), look.z); clearU.value = view.mix > .35 ? 0 : 2.7; } sky.position.copy(cam.position); sky.position.y = 0; const m = mode === 'title' ? 0 : view.mix; scene.fog.near = 55 + m * 240; scene.fog.far = 290 + m * 420;
}
