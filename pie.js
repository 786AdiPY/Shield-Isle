/* Shield Isles. The pie menu on the map, in the manner of Kando: bubbles around the place you picked.
   Click a bubble, or press, drag towards it and let go. While dragging, pausing on a bubble (or turning off) opens the next ring, so one stroke can run through two rings. */
const PIE = document.createElement('div'); PIE.id = 'pie'; PIE.hidden = true; PIE.setAttribute('role', 'menu'); $('#hud').appendChild(PIE);
PIE.innerHTML = '<svg class="lines" aria-hidden="true"><path class="wedge"/><path class="trail"/><path class="ray"/></svg><button class="up" aria-label="Back"></button><div class="kids"></div><button class="hub"></button>';
const pie = { v: -1, path: [], at: [0, 0], from: null, items: [], on: -1, sig: '', drag: null, busy: 0 }, pq = s => PIE.querySelector(s);
const tick2 = () => { if (!calm && navigator.vibrate && matchMedia('(hover:none)').matches) try { navigator.vibrate(6); } catch { } };
const PIE_R = () => (wpx < 460 ? Math.min(112, wpx / 2 - 74) : Math.min(134, hpx * .24)) + (pie.path[pie.path.length - 1] === 'mil' ? Math.min(18, Math.max(0, wpx / 2 - 170)) : 0);
const GOOD = { 0: 'Holds the line', 1: 'Stops riders, throws spears', 2: 'Shoots from afar', 9: 'Five at once', 7: 'Fast, breaks archers', 6: 'Burns whole groups', 4: 'Breaks walls', 5: 'Shrugs off arrows' };

/* ---------- What is in it ---------- */
/* An item: [action, icon, name, small line, what it does, can be used, already there, opens a ring] */
function pieItems(v, ring) {
  if (v.o !== 0) {
    const pal = !War.foe(S, v.o, 0), q = quarters(v), go = War.capOf(S, 0) ? [[`rally3:${v.i}`, 'flagpin', pal ? 'March here' : 'Storm it', '', pal ? 'Your leader takes his army there' : 'March there and attack by the shortest way', 1]] : [];
    return [...q.map(([a, ic, n, d]) => [a, ic, n, a === 'scout' ? '10' : '', d, a !== 'scout' || S.teams[0].gold >= 10, 0, 0]), ...go];
  }
  if (ring === 'main') { const here = War.at(S, 0, v.i).length, Q = quarters(v).map(([a, ic, n, d]) => [a, ic, n, '', d, 1, 0, 1]); return [Q[1], Q[0], ...(War.capOf(S, 0) ? [[`rally3:${v.i}`, 'flagpin', 'Rally here', '', 'Your leader brings his army to this village', 1]] : []), Q[2], Q[3], ['go:gar', 'recruit', 'Garrison', `${here}`, `${here} of ${War.room(v)} places taken`, 1, 0, 1]]; }
  const was = wring; wring = ring; const rows = rowsOf(v)[2]; wring = was;
  return rows.filter(([, , , a], i) => ring !== 'mil' || a !== 'go:port' && a !== 'go:gar').filter(([ic, , , a]) => ring !== 'port' || a || !ic.startsWith('ship')).slice(0, 8).map(([ic, n, d, a, ok, done]) => { const c = /^(\d+) gold/.exec(d), name = n.replace(/^(Recruit|Build) (an? )?/, '').replace(/^Upgrade to /, 'To ').replace(/^Unlock more troops/, 'More troops').replace(/^./, m => m.toUpperCase()); return [a, ic, name, c ? c[1] : '', ok && /^train:/.test(a) ? GOOD[a.slice(6)] : d, ok ? 1 : 0, done ? 1 : 0, /^go:/.test(a) ? 1 : 0]; });
}
const PIE_T = { main: '', mil: 'Recruit', dev: 'Build', def: 'Defence', eco: 'Economy', gar: 'Garrison', port: 'Harbour' };
function pieHub(v, ring) { // what the middle says while nothing is picked
  const n = v.q?.length || 0, tm = S.teams[0]; if (v.o !== 0) return [v.n, `Level ${v.l} ${War.LEVELS[v.l]}`]; if (ring === 'main') return [v.n, n ? `${n} in training` : `Level ${v.l} ${War.LEVELS[v.l]}`];
  return [PIE_T[ring], ring === 'mil' ? n ? `${n} in training` : `${War.at(S, 0, v.i).length}/${War.room(v)} here` : ring === 'port' ? v.sq?.length ? `Building, ${Math.round((v.sp || 0) * 100)}%` : `Fleet ${War.fleet(S, 0).length}/${War.FLEET}` : ring === 'gar' ? `${War.at(S, 0, v.i).length}/${War.room(v)} here` : `${tm.gold | 0} gold`];
}

/* ---------- Where it is ---------- */
const clampAt = ([x, y]) => { const r = PIE_R() + 48, t = 66; return [Math.max(Math.min(r, wpx / 2), Math.min(wpx - Math.min(r, wpx / 2), x)), Math.max(Math.min(r + t - 34, hpx / 2), Math.min(hpx - Math.min(r + 12, hpx / 2), y))]; };
/* Directions: evenly round the middle. With a way back, its direction stays free. */
function angles(n, back) { if (back == null) { const s = n === 4 ? -Math.PI / 4 * 3 : -Math.PI / 2 - (n === 6 ? Math.PI / 6 : 0); return Array.from({ length: n }, (_, i) => s + i / n * 6.2832); } const step = 6.2832 / (n + 1); return Array.from({ length: n }, (_, i) => back + step * (i + 1)); }
const turnTo = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function pieOpen(i, at) { const v = War.post(S, i); if (!v) return; pie.v = i; pie.path = ['main']; pie.from = null; const p = at || onScreen(v.x, gy(v.x, v.y) + 1, v.y) || [wpx / 2, hpx / 2]; pie.at = clampAt(p); pie.on = -1; pie.sig = ''; PIE.hidden = false; $('#card').hidden = true; pieDraw(true); snd('order'); }
function pieClose() { if (PIE.hidden) return; PIE.hidden = true; pie.v = -1; pie.drag = null; pie.sig = ''; }
function pieInto(k, at) { // the picked bubble becomes the middle of the next ring
  const it = pie.items[k], r = it[0].split(':')[1]; pie.from = { at: pie.at, a: Math.atan2(at[1] - pie.at[1], at[0] - pie.at[0]), ring: pie.path[pie.path.length - 1], up: pie.from }; pie.path.push(r); pie.at = clampAt(at); pie.on = -1; pie.sig = ''; snd('order'); pieDraw(true);
}
function pieBack() { if (pie.path.length < 2) return ACT.close(), paint(); const f = pie.from; pie.path.pop(); pie.at = f.at; pie.from = f.up; pie.on = -1; pie.sig = ''; snd('order'); pieDraw(true); }

function pieDraw(fresh) {
  const v = War.post(S, pie.v); if (!v) return pieClose(); const ring = pie.path[pie.path.length - 1]; if (ring === 'port' && !War.port(v)) return pieBack(); pie.items = pieItems(v, ring); const back = pie.from ? pie.from.a + Math.PI : null; pie.ang = angles(pie.items.length, back); const R = PIE_R(), sig = JSON.stringify([ring, pie.items.map(i => [i[0], i[3], i[5], i[6], i[2]])]);
  PIE.style.setProperty('--x', `${pie.at[0]}px`); PIE.style.setProperty('--y', `${pie.at[1]}px`);
  if (sig !== pie.sig) {
    const kids = pq('.kids'), same = !fresh && kids.children.length === pie.items.length; pie.sig = sig;
    kids.innerHTML = pie.items.map(([a, ic, n, c, d, ok, done, more], i) => { const g = pie.ang[i], x = Math.cos(g) * R, y = Math.sin(g) * R; return `<button role="menuitem" data-i="${i}" class="pb${Math.sin(g) > .4 && more ? ' low' : ''}${ok ? '' : done ? ' have' : ' shut'}${same ? '' : ' in'}" style="--dx:${x.toFixed(1)}px;--dy:${y.toFixed(1)}px;--i:${i}" aria-label="${n}. ${d.replace(/"/g, '')}"><i>${svg(ic)}${more ? `<s style="transform:rotate(${(g * 57.3).toFixed(0)}deg)"><em></em><em></em><em></em></s>` : ''}${done ? `<u>${TICK}</u>` : ''}</i><b>${n}</b>${c && !/^go/.test(a) ? `<small>${COIN}${c}</small>` : c ? `<small>${c}</small>` : ''}</button>`; }).join('');
    const up = pq('.up'); up.hidden = !pie.from; if (pie.from) { up.style.setProperty('--dx', `${Math.cos(back) * R * .95}px`); up.style.setProperty('--dy', `${Math.sin(back) * R * .95}px`); up.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5L7.500 12l7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
    if (fresh) { PIE.classList.remove('fresh'); void PIE.offsetWidth; PIE.classList.add('fresh'); }
  } pieMark();
}
/* The picked direction: its bubble grows, the middle tells what it does, a wedge and a line point at it */
function pieMark() {
  const v = War.post(S, pie.v), ring = pie.path[pie.path.length - 1], it = pie.items[pie.on], hub = pq('.hub'), R = PIE_R(); if (!v) return; const [t, d] = it ? [it[2], it[4].replace(/^\d+ gold · (Available · )?/, '')] : pie.on === -2 ? ['Back', ''] : pieHub(v, ring), h = `<b>${t}</b>${d ? `<small>${d}</small>` : ''}`; if (hub.dataset.h !== h) { hub.dataset.h = h; hub.innerHTML = h; } hub.className = `hub${it ? ' say' : ''}`; hub.setAttribute('aria-label', pie.path.length > 1 ? `${t}. Back` : `${t}. Close`);
  PIE.querySelectorAll('.pb').forEach((b, i) => b.classList.toggle('on', i === pie.on)); pq('.up').classList.toggle('on', pie.on === -2);
  const [x, y] = pie.at, w = pq('.wedge'), ray = pq('.ray'), dr = pie.drag, n = pie.items.length + (pie.from ? 1 : 0), a = it ? pie.ang[pie.on] : null; if (a == null) { w.setAttribute('d', ''); ray.setAttribute('d', ''); } else { const s = Math.min(.75, 3.1416 / n), P = (r, q) => `${(x + Math.cos(q) * r).toFixed(1)} ${(y + Math.sin(q) * r).toFixed(1)}`; w.setAttribute('d', `M${P(58, a - s)}A58 58 0 0 1 ${P(58, a + s)}L${P(R + 46, a + s * .92)}A${R + 46} ${R + 46} 0 0 0 ${P(R + 46, a - s * .92)}Z`); const e = dr?.live ? [dr.x, dr.y] : [x + Math.cos(a) * (R - 26), y + Math.sin(a) * (R - 26)]; ray.setAttribute('d', `M${P(54, a)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`); }
  pq('.trail').setAttribute('d', pie.from ? `M${pie.from.at[0].toFixed(1)} ${pie.from.at[1].toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}` : '');
  const b = it && dr?.live ? pq(`.pb[data-i="${pie.on}"]`) : null; PIE.querySelectorAll('.pb').forEach(q => { if (q !== b) q.style.translate = ''; }); if (b) { const r = Math.hypot(dr.x - x, dr.y - y); if (r > 60) b.style.translate = `${(dr.x - x - Math.cos(a) * R).toFixed(1)}px ${(dr.y - y - Math.sin(a) * R).toFixed(1)}px`; } // while dragging the bubble hangs on your finger
}
/* Which direction a spot lies in. -1: the middle. -2: the way back. */
function pieHit(px, py) { const dx = px - pie.at[0], dy = py - pie.at[1], r = Math.hypot(dx, dy); if (r < 50) return -1; const a = Math.atan2(dy, dx); let b = -1, bd = 9; pie.ang.forEach((g, i) => { const d = turnTo(a, g); if (d < bd) { bd = d; b = i; } }); if (pie.from && turnTo(a, pie.from.a + Math.PI) < bd) return -2; return b; }
function piePick(k, at) { // a bubble was chosen
  const it = pie.items[k]; if (!it) return; const [a, , , , d, ok, done, more] = it; if (more && ok) return pieInto(k, at || [pie.at[0] + Math.cos(pie.ang[k]) * PIE_R(), pie.at[1] + Math.sin(pie.ang[k]) * PIE_R()]);
  const b = pq(`.pb[data-i="${k}"]`); if (!ok || !a) { b?.classList.remove('no'); void b?.offsetWidth; b?.classList.add('no'); snd(done ? 'order' : 'lost'); hint(d, 1.8); return; }
  pie.used = 1; const [f, ...p] = a.split(':'); b?.classList.remove('hit'); void b?.offsetWidth; b?.classList.add('hit'); if (f === 'plan') { pieClose(); ringTo('plan'); return paint(); } ACT[f]?.(...p); if (open < 0 || mode !== 'play') pieClose(); else pie.on = k; if (mode === 'play') paint();
}

/* ---------- Mouse, finger, pen ---------- */
/* A stroke can start on a village, on the middle, or anywhere in the menu. */
function pieStroke(id, x, y, mapped) { pie.drag = { id, x, y, sx: x, sy: y, live: false, mapped, still: performance.now(), px: x, py: y, dir: null }; }
function pieMove(x, y) {
  const d = pie.drag; d.x = x; d.y = y; if (!d.live && Math.hypot(x - d.sx, y - d.sy) > 13) d.live = true; const k = pieHit(x, y), t = performance.now(), far1 = Math.hypot(x - pie.at[0], y - pie.at[1]); if (k !== pie.on) { pie.on = k; if (k >= 0) tick2(); } if (Math.hypot(x - d.px, y - d.py) > 7) { const dir = Math.atan2(y - d.py, x - d.px), it = pie.items[pie.on]; if (d.live && it?.[7] && far1 > 74 && d.dir != null && turnTo(dir, d.dir) > .75) { pieInto(pie.on, [d.px, d.py]); d.dir = null; } else d.dir = d.dir == null ? dir : d.dir + Math.atan2(Math.sin(dir - d.dir), Math.cos(dir - d.dir)) * .5; d.px = x; d.py = y; d.still = t; } pieMark();
}
function pieTick() { // runs with the frames: a pause on a bubble opens it, and numbers stay fresh
  if (PIE.hidden) return; if (!over || mode !== 'play' || open !== pie.v) return pieClose(); const d = pie.drag, it = pie.items[pie.on]; if (d?.live && it?.[7] && Math.hypot(d.x - pie.at[0], d.y - pie.at[1]) > 74 && performance.now() - d.still > 230) { pieInto(pie.on, [d.x, d.y]); d.dir = null; d.still = performance.now() + 200; } if (++pie.busy % 6 === 0) pieDraw();
}
function pieDrop(x, y) {
  const d = pie.drag; pie.drag = null; if (!d) return; const r = Math.hypot(x - pie.at[0], y - pie.at[1]), k = pieHit(x, y); if (!d.live) { if (d.mapped) { pie.on = -1; return pieMark(); } if (r < 50) return pieBack(); if (r > PIE_R() + 78) { ACT.close(); pieClose(); return paint(); } if (k === -2) return pieBack(); pie.on = k; return piePick(k), PIE.hidden || pieMark(); }
  if (k === -1) { pie.on = -1; return pieMark(); } if (k === -2) return pieBack(); piePick(k, [x, y]); if (!PIE.hidden) { if (matchMedia('(hover:none)').matches) pie.on = -1; pieMark(); }
}
PIE.addEventListener('pointerdown', e => { if (e.button > 0) return pieBack(); e.stopPropagation(); e.preventDefault(); try { PIE.setPointerCapture(e.pointerId); } catch { } if (!pie.drag) { pieStroke(e.pointerId, e.clientX, e.clientY, 0); pie.on = pieHit(e.clientX, e.clientY); pieMark(); } });
PIE.addEventListener('pointermove', e => { if (pie.drag) { if (e.pointerId === pie.drag.id) pieMove(e.clientX, e.clientY); return; } if (e.pointerType !== 'mouse') return; const r = Math.hypot(e.clientX - pie.at[0], e.clientY - pie.at[1]), k = r > PIE_R() + 78 ? -1 : pieHit(e.clientX, e.clientY); if (k !== pie.on) { pie.on = k; if (k >= 0) tick2(); pieMark(); } });
PIE.addEventListener('pointerup', e => { if (pie.drag?.id === e.pointerId) { e.stopPropagation(); pieDrop(e.clientX, e.clientY); } }); PIE.addEventListener('pointercancel', e => { if (pie.drag?.id === e.pointerId) { pie.drag = null; pieMark(); } });
PIE.addEventListener('click', e => { if (e.detail) return; const b = e.target.closest('button'); if (!b) return; b.dataset.i != null ? (pie.on = +b.dataset.i, piePick(+b.dataset.i)) : pieBack(); if (!PIE.hidden) pq('.pb')?.focus(); }); // keyboard and screen readers
PIE.addEventListener('focusin', e => { const i = e.target.dataset?.i; if (i != null && e.target.matches(':focus-visible')) { pie.on = +i; pieMark(); } });
addEventListener('keydown', e => { if (PIE.hidden || mode !== 'play') return; const k = e.key; if (k === 'Escape' || k === 'Backspace') { e.stopImmediatePropagation(); e.preventDefault(); pieBack(); } else if (/^[1-8]$/.test(k) && pie.items[k - 1]) { e.stopImmediatePropagation(); pie.on = k - 1; piePick(k - 1); if (!PIE.hidden) pieMark(); } }, true);

/* ---------- Straight from the map: press a village and drag, or drag your leader to where he should go ---------- */
const HAUL = document.createElement('div'); HAUL.id = 'haul'; HAUL.hidden = true; HAUL.innerHTML = '<svg aria-hidden="true"><path/><circle r="15"/><circle class="c" r="5"/></svg><span></span>'; $('#hud').appendChild(HAUL); let haul = null;
const groundAt = (x, y) => { ray.setFromCamera({ x: x / wpx * 2 - 1, y: 1 - y / hpx * 2 }, cam); return ray.ray.intersectPlane(floor, pt) ? [pt.x, pt.z] : null; };
const nearVil = (x, y, r = 34) => { let b = null, bd = r; for (const v of S.vil) { const p = onScreen(v.x, gy(v.x, v.y) + 1, v.y); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = v; } } return b; };
function mapGrab(e) { // true when the press belongs to a village or the leader instead of the map
  if (!over || S.battle || S.duel || spotFrom >= 0 || spotFleet >= 0 || pitching || e.button > 0 || S.arena) return false; const x = e.clientX, y = e.clientY, me = War.capOf(S, 0), tag = tags.get('me')?.getBoundingClientRect(), p = me && onScreen(me.x, gy(me.x, me.y) + 1, me.y), hold = me && (tag && x > tag.left - 6 && x < tag.right + 6 && y > tag.top - 8 && y < tag.bottom + 8 || p && Math.hypot(p[0] - x, p[1] - y) < 20); const v = nearVil(x, y);
  if (hold) { haul = { id: e.pointerId, sx: x, sy: y, live: false, v }; return true; } if (v) { haul = { id: e.pointerId, sx: x, sy: y, live: false, pie: v }; return true; } return false;
}
function haulMove(e) {
  if (!haul || e.pointerId !== haul.id) return false; const x = e.clientX, y = e.clientY; if (!haul.live && Math.hypot(x - haul.sx, y - haul.sy) < 12) return true;
  if (haul.pie) { const v = haul.pie; haul = null; mark2 = null; open = v.i; cardH = ''; ringTo('main'); pieOpen(v.i); pieStroke(e.pointerId, ...pie.at, 1); pie.drag.live = true; try { PIE.setPointerCapture(e.pointerId); } catch { } pieMove(x, y); return true; }
  haul.live = true; HAUL.hidden = false; const me = War.capOf(S, 0), a = me && onScreen(me.x, gy(me.x, me.y) + 1, me.y), v = nearVil(x, y, 40), g = groundAt(x, y); if (!a) return true; const to = v ? onScreen(v.x, gy(v.x, v.y) + 1, v.y) : [x, y]; haul.to = v ? { v: v.i } : g && g[0] > 0 && g[1] > 0 && g[0] < W && g[1] < W ? { x: g[0], y: g[1] } : null; const mx = (a[0] + to[0]) / 2, my = (a[1] + to[1]) / 2 - Math.min(70, Math.hypot(to[0] - a[0], to[1] - a[1]) * .22);
  HAUL.className = !haul.to ? 'no' : v && War.foe(S, v.o, 0) ? 'war' : ''; HAUL.querySelector('path').setAttribute('d', `M${a[0]} ${a[1]}Q${mx} ${my} ${to[0]} ${to[1]}`); for (const c of HAUL.querySelectorAll('circle')) { c.setAttribute('cx', to[0]); c.setAttribute('cy', to[1]); } const s = HAUL.lastChild; s.textContent = !haul.to ? 'Off the map' : v ? `${War.foe(S, v.o, 0) ? 'Attack' : 'March to'} ${v.n}` : coastal() && S.map[(g[1] / T | 0) * N + (g[0] / T | 0)] === War.SEA ? 'Sail here' : 'March here'; s.style.transform = `translate(${Math.max(70, Math.min(wpx - 70, to[0]))}px,${to[1] < 90 ? to[1] + 30 : to[1] - 44}px) translateX(-50%)`; return true;
}
function haulDrop(e) { if (!haul || e.pointerId !== haul.id) return false; const h = haul; haul = null; HAUL.hidden = true; if (e.type !== 'pointerup') return true; if (h.live) { if (h.to) { open = -1; mark2 = null; cmds.push({ c: 'march', ...h.to }); snd('order'); paint(); } return true; } const v = h.pie || h.v; if (v) { mark2 = null; showCard(v.i); } else tap(e.clientX, e.clientY); return true; }
