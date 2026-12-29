/* Shield Isles. Input: touch, mouse, keyboard, controller */
/* Thumbstick when close, drag and pinch when looking at the whole land, tap a village in both */
const cv = $('#gl'), st = $('#stick'), pts = new Map(); let pid = null, eye = null, ox = 0, oy = 0, t0 = 0, moved = 0, pinch = 0;
function drop() { pid = eye = null; joy.x = joy.y = 0; st.hidden = true; pts.clear(); }
cv.addEventListener('pointerdown', e => {
  if (mode !== 'play') return; try { cv.setPointerCapture(e.pointerId) } catch { } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = 0; t0 = performance.now(); } if (over) { if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; } return; }
  if (eye === null && (pid !== null || e.clientX > wpx * .55 || e.button === 2)) { eye = e.pointerId; return; } if (pid !== null) return; pid = e.pointerId; ox = e.clientX; oy = e.clientY; st.style.left = ox + 'px'; st.style.top = oy + 'px'; st.firstChild.style.transform = '';
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || mode !== 'play') return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.hypot(dx, dy);
  if (over) { if (moved < 9) return; if (pts.size === 2) { const [a, b] = [...pts.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (n && pinch) far.d = Math.max(50, Math.min(260, far.d * pinch / n)); pinch = n; } const u = 2 * dist * Math.tan(13 * Math.PI / 180) / hpx / pts.size, sx = -dx * u, sy = -dy * u / .717; far.x = Math.max(4, Math.min(W, far.x + (sx + sy) * Math.SQRT1_2)); far.z = Math.max(4, Math.min(W, far.z + (sy - sx) * Math.SQRT1_2)); return; }
  if (e.pointerId === eye) { if (moved > 6) { view.face = null; view.yaw += dx * .0065; view.tilt = Math.max(-.7, Math.min(1.2, view.tilt + dy * .005)); } return; }
  if (e.pointerId !== pid) return; let x = e.clientX - ox, y = e.clientY - oy; const l = Math.hypot(x, y), m = Math.min(l, 46); if (l > 8) st.hidden = false; if (l) { x *= m / l; y *= m / l; } st.firstChild.style.transform = `translate(${x}px,${y}px)`; const d = m < 8 ? 0 : 1 / 46; joy.x = x * d; joy.y = y * d;
});
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, e => { if (!pts.delete(e.pointerId)) return; if (e.pointerId === eye) eye = null; if (e.pointerId === pid) { pid = null; joy.x = joy.y = 0; st.hidden = true; } if (n === 'pointerup' && !pts.size && moved < 9 && performance.now() - t0 < 350) tap(e.clientX, e.clientY); });
cv.addEventListener('wheel', e => { if (over && mode === 'play') { e.preventDefault(); far.d = Math.max(50, Math.min(260, far.d * (e.deltaY > 0 ? 1.1 : .9))); } }, { passive: false });
const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.8), pt = new THREE.Vector3();
let pad = null;
function tap(x, y) { if (S.arena && arenaTap(x, y)) return; ray.setFromCamera({ x: x / wpx * 2 - 1, y: 1 - y / hpx * 2 }, cam); if (!ray.ray.intersectPlane(floor, pt)) return; if (spotFrom >= 0) { const to = [...S.vil, ...S.camps].find(v => v.o === 0 && v.i !== spotFrom && Math.hypot(v.x - pt.x, v.y - pt.z) < 6); cmds.push(to ? { c: 'shift', v: spotFrom, to: to.i } : { c: 'campat', v: spotFrom, x: pt.x, y: pt.z }); spotFrom = -1; return; } if (!over) { const me = War.capOf(S, 0), k = me && S.camps.find(k => k.o === 0 && Math.hypot(k.x - me.x, k.y - me.y) < 5 && Math.hypot(k.x - pt.x, k.y - pt.z) < 5); return k ? showCard(k.i) : open >= 0 && ACT.close(), paint(); } let b = null, bd = over ? 7 : 5.4; for (const v of [...S.vil, ...S.camps.filter(c => c.o === 0)]) { const d = Math.hypot(v.x - pt.x, v.y - pt.z); if (d < bd) { bd = d; b = v; } } if (b) showCard(b.i); else { if (open >= 0) shut = open; open = -1; paint(); } }
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => e.target.closest?.('#setup,#card,#over,#study,#lab-arena') || e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (mode === 'study' && k === 'escape') return studyClose(); if (mode === 'pause' && k === 'escape') return resume(); if (mode !== 'play') return; keys[k] = 1; if (k === 'escape') pause(); if (k === 'm') flip(); if ('1234'.includes(k)) wantS = ORD[k - 1][2]; if (k === '5' || k === 'c') campHere(); if (k === 'h') cmds.push({ c: 'hold' }); if (k === 'f') cmds.push({ c: 'duel' }); if (k === 'r') cmds.push({ c: 'rally' }); if (k.startsWith('arrow')) e.preventDefault(); });
addEventListener('keyup', e => delete keys[e.key.toLowerCase()]); addEventListener('blur', () => { keys = {}; drop(); });
/* Controller: left stick walks; A charge, B wall, X throw, Y line; bumpers pick a village on the map, A trains there or launches; View swaps map and field; Menu pauses */
let padWas = [], padHit = 0;
function gamepad() {
  let p = null; try { p = [...navigator.getGamepads()].find(p => p?.connected) } catch { } if (!p) return null; const now = p.buttons.map(b => b.pressed), hit = i => now[i] && !padWas[i], d = v => Math.abs(v) < .2 ? 0 : v; 
  if (hit(9)) mode === 'pause' ? resume() : pause();
  if (mode === 'play') { if (hit(8)) flip(); if (over) { if (hit(4) || hit(5)) showCard((Math.max(0, open) + (hit(5) ? 1 : S.vil.length - 1)) % S.vil.length); if (hit(1)) ACT.close(); if (hit(0) && open >= 0) { if (atOpen().o === 0) ACT.train('9'); else if (plans[side]?.ok) ACT.launch(); } } else if (hit(6)) campHere(); else if (hit(4)) cmds.push({ c: 'hold' }); else if (hit(5)) cmds.push({ c: 'duel' }); else for (const [b, s] of [[0, 2], [1, 1], [2, 3], [3, 0]]) if (hit(b)) wantS = s; }
  padWas = now; if (now[7]) padHit = 1; return { x: d(p.axes[0] || 0), y: d(p.axes[1] || 0), rx: d(p.axes[2] || 0) };
}
function intent() { let x = joy.x + (pad?.x || 0), y = joy.y + (pad?.y || 0); if (keys.a || keys.arrowleft) x--; if (keys.d || keys.arrowright) x++; if (keys.w || keys.arrowup) y--; if (keys.s || keys.arrowdown) y++; const f = [Math.cos(view.yaw), Math.sin(view.yaw)], I = { x: -f[0] * y - f[1] * x, y: -f[1] * y + f[0] * x, stance: wantS, cmds, hit: hitting || keys[' '] || padHit ? 1 : 0 }; if (over) { I.x = I.y = I.hit = 0; I.hold = 1; } else if (x || y) Pro.walked = Math.min(99, (Pro.walked || 0) + 1); padHit = 0; cmds = []; wantS = null; return I; }


// Walking sideways bends the path, so one thumb is enough. Q, E and the right stick also turn.
turnBy = () => { let x = joy.x + (pad?.x || 0); if (keys.a || keys.arrowleft) x--; if (keys.d || keys.arrowright) x++; return Math.max(-1, Math.min(1, x)) * 1.15 + (keys.e ? 2 : 0) - (keys.q ? 2 : 0) + (pad?.rx || 0) * 2.4; };

/* Start */
window.__game = { get S() { return S }, get P() { return Pro }, get mode() { return mode }, get q() { return q }, get over() { return over } };
title(); connect(); const hot = window.claude?.hot; hot?.snapshot?.(() => S?.arena ? {} : mode === 'play' || mode === 'pause' ? { S } : {}); hot?.ready?.(d => { if (okS(d?.S)) { enter(d.S); pause(); } });
requestAnimationFrame(frame);
