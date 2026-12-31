window.SCENES = {
  /* 1. The cry. Night, a storm close by, torches. The camera starts low behind the grass and climbs as they roar. */
  cry: () => {
    enter(War.create({ rivals: 1, seed: 11, type: 'cross', emp: 0 })); FIX(.36, 'wind'); const me = ME(); S.camps = []; for (const v of S.vil) v.o === 0 || (v.o = v.o);
    let best = null; for (let i = 0; i < 3000; i++) { const x = 20 + Math.random() * (War.W - 40), y = 20 + Math.random() * (War.W - 40); let lo = 9, hi = -9, bad = 0; for (let a = 0; a < 12; a++) for (const r of [2, 6, 10, 13]) { const X = x + Math.cos(a * .52) * r, Y = y + Math.sin(a * .52) * r, h = gy(X, Y), t = S.map[(X / War.T | 0) + (Y / War.T | 0) * War.N]; lo = Math.min(lo, h); hi = Math.max(hi, h); if (t !== War.GRASS && t !== 0) bad++; } const near = Math.min(...S.vil.map(v => Math.hypot(v.x - x, v.y - y))); if (near < 24) bad += 9; const s = (hi - lo) * 6 + bad + near * .02; if (!best || s < best[0]) best = [s, x, y, lo, hi]; } best = [0, 147.4646508, 92.0909890, 0, 0]; window.INFO = best;
    const [, X, Y] = best, a = 0; me.x = me.px = X; me.y = me.py = Y; me.a = me.pa = a; me.h = 0; view.yaw = a; S.units = [me];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) { const s = (c - 3.5) * 1.45 + (r % 2) * .5, d = 2.4 + r * 1.55; const u = War.spawn(S, 0, 1, X - d + R1(.12), Y + s + R1(.12)); u.a = u.pa = a + R1(.05); u.see = 1; }
    const g = gy(X, Y); TIK9 = (t, dt, warm) => { HOLDS(); if (warm) return; if (Math.abs(t - .5) < .01) { CRYT.set(0, clock); cryFx.push({ t: 0, i: 0, near: true }); }  };
    if (window.RW != null) { const h = put9; put9 = o => h(o.lz >= .7 && o.lx === -.25 ? { ...o, rw: RW } : o); }
    SHOT = t => { const k = EASE(t / 3.6), pk = Math.max(0, 1 - Math.abs(t - 2.3) * 1.6), sh = [1, 1.62, 2.24].reduce((s, b) => s + (t >= b ? Math.exp(-(t - b) * 6) : 0), 0) * .05; return { p: [X + 6.6 - k * 1.7, g + .9 + k * .75, Y - 2.6 + k * 1.9], l: [X - .8, g + 1.85 + k * .62, Y + .25 - k * .1], f: 47 - pk * 2, shake: sh, roll: -.03 + k * .04 }; };
    HAZE = [14, 120];
  },
  /* 2. Through the gate of the citadel, under the eyes of the archers. */
  gate: () => {
    enter(War.create({ rivals: 1, seed: 11, type: 'cross', emp: 0 })); FIX(.42, 'clear'); const me = ME(), v = S.vil[0]; War.setLv(v, 3); War.works(S); villages(); S.camps = [];
    const P = (X, Z) => OUT(v, X, Z), [x, y] = P(.05, 16.7), [x2, y2] = P(0, 0), a = Math.atan2(y2 - y, x2 - x); me.x = me.px = x; me.y = me.py = y; me.a = me.pa = a; me.h = 0; view.yaw = a; view.face = null; S.units = S.units.filter(u => u === me || u.g >= 0); if (v.ft) v.ft.open = 1; NOB = true; GUARDS(v); window.INFO = [Object.keys(v.ft || {}).join(), v.ft?.gate];
    TIK9 = (t, dt, warm) => { if (warm) { HOLDS(); return; } HOLDS(); view.yaw = a; { const all = S.units; S.units = [m9]; const [cx, cy] = P(0, 0), side = -(m9.x - cx) * Math.sin(a) + (m9.y - cy) * Math.cos(a), b = a - side * .3; War.step(S, [{ x: Math.cos(b) * .85, y: Math.sin(b) * .85 }]); S.ev.length = 0; S.units = all; } };
    const m9 = me, f = [Math.cos(a), Math.sin(a)], s = [-f[1], f[0]]; SHOT = (t, m) => { const k = EASE(t / 2.3), g = m.gy || 0, back = 5.2 - k * .7, up = 1.05 + k * .75, sd = .95 - k * .6; return { p: [m.x - f[0] * back + s[0] * sd, g + up, m.y - f[1] * back + s[1] * sd], l: [m.x + f[0] * 5, g + 3.3 - k * .9, m.y + f[1] * 5], f: 58, roll: .015 - k * .02 }; }; HAZE = [20, 190];
  },
  /* 3. The harbour before sunrise. Ships in the mist. */
  port: () => {
    enter(War.create({ rivals: 1, seed: 12, type: 'isles', emp: 0 })); FIX(.38, 'clear'); const me = ME(), v = S.vil[0]; War.setLv(v, 3); War.works(S); if (v.ft) v.ft.port = 1; villages(); S.camps = []; const d = War.dockOf(S, v); window.INFO = [v.x, v.y, d];
    const f = [Math.cos(d.a), Math.sin(d.a)], s = [-f[1], f[0]], at = (o, l) => [d.x + f[0] * o + s[0] * l, d.y + f[1] * o + s[1] * l]; S.units = S.units.filter(u => u === me || u.g >= 0);
    S.ships = []; for (const [k, o, l, a] of [[3, 13, 3.5, 1.2], [1, 9, -8, .5], [2, 20, -5, .9], [0, 24, 10, .7], [1, 31, -14, .8], [3, 38, 2, 1.1], [2, 34, 18, 1.3]]) { const [x, y] = at(o, l); if (War.coast(x, y) < -1) { const h = War.launchShip(S, 0, k, x, y, d.a + a); h.anch = 1; } }
    window.PORT = { d, f, s }; let b = 0; while (War.coast(d.x + f[0] * b, d.y + f[1] * b) < .5 && b > -30) b -= .25; NOB = true; let [mx, my] = at(b + (window.PB ?? -.6), window.PL ?? 1.3); me.x = me.px = mx; me.y = me.py = my; me.a = me.pa = d.a; view.yaw = d.a; { const all = S.units, sh = S.ships; S.units = [me]; S.ships = []; const x0 = mx, y0 = my; for (let i = 0; i < 200 && Math.hypot(me.x - x0, me.y - y0) < (window.PD || 3.6); i++) War.step(S, [{ x: Math.cos(d.a) * .8, y: Math.sin(d.a) * .8 }]); for (let i = 0; i < 20; i++) War.step(S, [{}]); S.ev.length = 0; S.units = all; S.ships = sh; mx = me.x; my = me.y; me.a = me.pa = d.a; window.INFO.push(b, S.ships.length, me.h, Math.hypot(mx - x0, my - y0), gy(mx, my)); }
    TIK9 = (t, dt) => { HOLDS(); for (const h of S.ships) { h.px = h.x; h.py = h.y; h.pa = h.a; } const h = S.ships[0]; if (h) { h.v = 2.6; h.x += Math.cos(h.a) * 2.6 * dt; h.y += Math.sin(h.a) * 2.6 * dt; } };
    SHOT = (t, m) => { const k = EASE(t / 2.1), g = m.gy ?? .6; return { p: [mx - f[0] * ((window.PK ?? 3) - k * .5) + s[0] * ((window.PS ?? .5)), g + 1.8 + k * .5, my - f[1] * ((window.PK ?? 3) - k * .5) + s[1] * ((window.PS ?? .5))], l: [mx + f[0] * 12 + s[0] * (1.5 - k), g + 2.3, my + f[1] * 12 + s[1] * (1.5 - k)], f: 54 }; }; HAZE = [16, 130];
  },
  /* 4. From the wall, first light. */
  wall: () => {
    enter(War.create({ rivals: 1, seed: window.SEED4 || 42, type: window.TYPE4 || 'lake', emp: 0 })); FIX(.738, 'clear'); const me = ME(), v = S.vil[0]; War.setLv(v, 3); War.works(S); villages(); S.camps = []; NOB = true; S.units = S.units.filter(u => u === me || u.g >= 0);
    const W4 = window.W4 || [-10.3, 4.3, -1, .12], [x, y] = OUT(v, W4[0], W4[1]), [x2, y2] = OUT(v, W4[0] + W4[2], W4[1] + W4[3]), a = Math.atan2(y2 - y, x2 - x); me.x = me.px = x; me.y = me.py = y; me.a = me.pa = a; me.h = W4[4] || 3.6; view.yaw = a; view.g = null; for (let i = 0; i < 20; i++) { HOLDS(); War.step(S, [{}]); } me.a = me.pa = a; S.ev.length = 0; window.INFO = [me.h, me.x - x, me.y - y];
    TIK9 = () => HOLDS(); const f = [Math.cos(a), Math.sin(a)], s = [-f[1], f[0]], mx = me.x, my = me.y; SHOT = (t, m) => { const k = EASE(t / 2.6), g = m.gy || me.h; return { p: [mx - f[0] * (2.9 - k * 1) + s[0] * (.8 + k * .15), g + 1.85 + k * .55, my - f[1] * (2.9 - k * 1) + s[1] * (.8 + k * .15)], l: [mx + f[0] * 14 + s[0] * (2.6 + k * 1.3), g + 1.55 + k * .5, my + f[1] * 14 + s[1] * (2.6 + k * 1.3)], f: 50 }; }; HAZE = window.HZ || [70, 520]; SUNSET(a + (window.SA ?? .32));
  } };
