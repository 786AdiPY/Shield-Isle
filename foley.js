/* Shield Isles. The sounds themselves: soft, close recordings of real things. Wood, leather, cloth, coins, paper, iron, water, fire.
   Every one of them is free to use without conditions (CC0). sounds/CREDITS.md names who recorded what.

   soundmap.js  where each sound sits in sounds/foley.mp3
   REAL         what each moment in the game is made of: one to a dozen recordings, laid over each other
   beds         long background recordings: wind, birds, crickets, rain, a stream, the sea, a fire
   footsteps    real steps, one for each step the leader takes, on whatever he walks on
   audio.js holds the horns and the music, and a drawn-by-numbers version of each sound for the first second, before these have loaded. */
const RATE = 24000; let foley = null, shift0 = 0, hear = null, busy = 0, lastTake = {}; const bedN = {};
async function decode(url) { // a low rate keeps the memory small: nothing in here is brighter than that
  const a = await (await fetch(url)).arrayBuffer(); let o = null; try { o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, RATE); } catch { }
  const by = c => new Promise((ok, no) => { const p = c.decodeAudioData(a.slice(0), ok, no); p?.catch?.(no); }); try { return await by(o || ac); } catch { return by(ac); }
}
async function loadFoley() {
  if (foley || loadFoley.on) return; loadFoley.on = 1;
  try { const b = await decode('sounds/foley.mp3'), d = b.getChannelData(0); let i = 0; const n = b.sampleRate * .45; while (i < n && Math.abs(d[i]) < .3) i++; shift0 = i < n ? i / b.sampleRate - MARK : 0; foley = b; } catch { loadFoley.on = 0; }
}
/* One recording. v: loudness. r: speed, so pitch too. at: seconds from now. dull: how high it may ring. */
const MOST = 30, vary = (a, k) => a + (Math.random() * 2 - 1) * k;
function take(k, v, r = 1, at = 0, dull = 0, side = null) {
  const l = SHEET[k]; if (!foley || !l || busy > MOST) return; let i = Math.random() * l.length | 0; if (l.length > 1 && i === lastTake[k]) i = (i + 1) % l.length; lastTake[k] = i; const [s, d] = l[i], n = ac.currentTime + at + .002, b = ac.createBufferSource(), g = ac.createGain(); r *= vary(1, .06); b.buffer = foley; b.playbackRate.value = r;
  let far = 0, p = side ?? 0; if (hear && side == null) { const x = hear[0] - cam.position.x, z = hear[1] - cam.position.z, D = Math.hypot(x, z) || 1; far = Math.max(0, Math.hypot(hear[0] - look.x, hear[1] - look.z) - 2); p = (z * Math.cos(view.yaw) - x * Math.sin(view.yaw)) / D * Math.min(1, D / 6) * .8; } // where it happens decides the side, the loudness and how muffled it is
  g.gain.value = v * vary(1, .1) / (1 + far * far / 110); let o = b; const lp = far > 5 ? Math.max(700, 7000 - far * 190) : dull; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = dull ? Math.min(lp, dull) : lp; f.Q.value = .3; o.connect(f); o = f; } o.connect(g); o = g; if (p && ac.createStereoPanner) { const q = ac.createStereoPanner(); q.pan.value = Math.max(-1, Math.min(1, p)); o.connect(q); o = q; }
  o.connect(soft); busy++; b.onended = () => busy--; b.start(n, Math.max(0, s + shift0), d);
}
const beat3 = (l, v = .5, r = 1) => l.forEach((at, i) => take('drum', v * (i % 2 ? .75 : 1), r, at)), knocks = (n, gap, v) => { for (let i = 0; i < n; i++) take(i % 3 === 2 ? 'knock' : 'mallet', v * vary(1, .25), vary(.95, .12), i * gap + Math.random() * .05); };
const HERE = new Set(['order', 'buy', 'flag', 'learned', 'page', 'horn', 'rally', 'lost', 'win', 'lose']); // these are told to the player, not heard from a place
const notes = (l, v, gap, up = 2) => l.forEach((n, i) => { const f = NOTE(own().root * up, n); tone(f, f, .7, 'sine', v, i * gap, .02); tone(f * 2, f * 2, .4, 'sine', v * .2, i * gap, .01); }), sc5 = (...i) => i.map(k => own().scale[k]);
/* The war cry: a choir of men, drums and a horn in one recording, sounds/warcry.mp3. The music steps back for it. */
let cryB = null; const cryLoad = async () => { if (cryB || cryLoad.on) return; cryLoad.on = 1; try { cryB = await decode('sounds/warcry.mp3'); } catch { cryLoad.on = 0; } };
function cryOut() {
  if (!cryB) { cryLoad(); take('crowd', .6, .92, .4); take('crowd', .4, 1.06, 1.65); beat3([.5, 1.12, 1.74], .6); SFX.rally(); return; }
  let far = 0; if (hear) far = Math.max(0, Math.hypot(hear[0] - look.x, hear[1] - look.z) - 3); const n = ac.currentTime, b = ac.createBufferSource(), g = ac.createGain(); b.buffer = cryB; g.gain.value = .95 / (1 + far * far / 160); let o = b; if (far > 6) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 6000 - far * 150); b.connect(f); o = f; } o.connect(g).connect(bus); b.start(n);
  if (!quiet && tunes && !far) { const v = tunes.gain; v.cancelScheduledValues(n); v.setTargetAtTime(.1, n, .12); v.setTargetAtTime(.55, n + 3, .7); }
}
const REAL = {
  // steel, wood and men
  hit: () => { take('iron', .3, 1.05); take('tink', .1, .9); if (Math.random() < .5) take('leather', .22); }, block: () => { take('knock', .5, .86); take('pat', .4); take('strap', .14); }, swing: () => { take('air', .26, 1.12); take('cloth', .2, 1.1, .03); }, die: () => { take('strap', .3, .9); take('thump', .55, .95, .12); take('cloth', .34, .8, .1); },
  thud: () => { take('plank', .5, .85); take('thump', .5, .9); }, shot: () => { take('knock', .16, 1.7); take('arrow', .3, 1.05, .02); }, volley: () => { take('creak', .14, 1.3); for (let i = 0; i < 4; i++) take('arrow', .2, vary(1, .12), .05 + i * .05); }, fling: () => { take('creak', .34, .8); take('plank', .6, .75, .1); take('air', .4, .7, .12); },
  boom: () => { take('slam', .95, .72); take('plank', .6, .7, .04); take('taiko', .55, .8); take('leaf', .3, .7, .12); for (let i = 0; i < 4; i++) take('knock', .26, vary(.8, .2), .16 + i * .09); }, slam: () => { take('slam', .7, .85); take('thump', .5, .8); },
  // the duel
  whoosh: () => { take('air', .32, 1.25); take('cloth', .22, 1.15); }, whoosh2: () => { take('air', .5, .82); take('strap', .24, .85); }, clash: () => { take('iron', .5, .9); take('knock', .45, .8); take('tink', .14, .8, .02); }, parry: () => { take('clang', .5, 1.2); take('tink', .24, 1.1); take('knock', .3, .9); }, cut: () => { take('slice', .42, .85); take('pat', .6, .9, .02); take('cloth', .3, .8, .03); },
  warcry: () => cryOut(), crowd: () => take('crowd', .42), shout: () => { take('crowd', .62, .92); take('crowd', .4, 1.06, .05); beat3([.05, .22, .39, .56], .5); }, drums2: () => beat3([0, .17, .34], .55), drums: () => beat3(Array.from({ length: 12 }, (_, i) => i * .14), .42, 1.05), dread: () => { take('taiko', .8, .62); take('taiko', .6, .55, .5); take('crowd', .3, .5, .1, 900); take('air', .3, .5, .2); },
  // castle and camp
  gate: () => { take('gate', .7); for (let i = 0; i < 5; i++) take('chain', .1, .85, .1 + i * .34, 3500); take('plank', .7, .62, 2.3); take('thump', .5, .7, 2.32); }, build: () => { knocks(10, .19, .5); take('creak', .3, .9, .5); take('plank', .4, .8, 1.2); take('dirt', .4, .7, .3); take('dirt', .4, .8, 1.5); }, grow: () => { knocks(4, .2, .5); take('door', .3, 1, .9); }, anvil: () => { take('hammer', .34, .9); take('tink', .14, .7, .012); }, crackle: () => take('ember', .4),
  hop: () => { take('dirt', .4); take('cloth', .22, 1.1); }, blaze: () => { take('match', .6, .7); take('ember', .5, .85, .15); take('air', .3, .7); }, cast: () => { take('match', .34, 1.1); take('air', .24, 1.3); }, thunder: () => take('thunder', .75, .95),
  // water
  splash: () => take('splash', .4, 1.05), plunge: () => { take('plunge', .7, .9); take('bubble', .3, .8, .7); }, row: () => { for (let i = 0; i < 3; i++) { take('creak', .12, .8, i * .5); take('oar', .42, .9, i * .5 + .08); } }, ram: () => { take('slam', .95, .7); take('plank', .7, .6, .03); take('creak', .5, .6, .15); for (let i = 0; i < 5; i++) take('knock', .34, vary(.75, .15), .1 + i * .08); take('splash', .4, .8, .2); }, sink: () => { take('creak', .5, .5); take('creak', .4, .6, .7); take('plunge', .6, .75, .3); for (let i = 0; i < 6; i++) take('bubble', .36, vary(.9, .2), .8 + i * .28); },
  // orders, coins, paper
  order: () => { take('tap', .34, 1.1); take('leather', .24, 1.1, .01); }, buy: () => { take('coin', .4); take('tap', .24, 1.2, .1); }, flag: () => { take('cloth', .5, .8); take('cloth', .4, .9, .18); notes(sc5(0, 1, 2, 3), .05, .1); }, learned: () => { take('page', .45); take('book', .34, 1, .3); notes(sc5(1, 2, 3, 4), .05, .1); }, page: () => take('page', .3), draw: () => { take('draw', .3); take('strap', .2); },
  horn: () => { SFX.horn(); take('cloth', .2); }, rally: () => { SFX.rally(); beat3([0, .13, .26, .4, .53], .42); }, lost: () => { SFX.lost(); take('taiko', .5, .8); }, win: () => { SFX.win(); take('crowd', .3, 1, .5); beat3([0, .2, .4, .6], .4); }, lose: () => { SFX.lose(); take('taiko', .6, .7); take('bell', .3, .6, .6); }
};
/* ---------- Footsteps ---------- */
const TREAD = { grass: ['grass', .42, 'leaf', .05], dirt: ['dirt', .36], stone: ['stone', .4], wood: ['wood', .5], snow: ['snow', .42], wade: ['wade', .3, 'oar', .12], leaf: ['dirt', .26, 'leaf', .13], sand: ['snow', .24, 'leaf', .03] };
function ground(me) { // what is he walking on
  const c = (me.x / T | 0) + (me.y / T | 0) * N, t = S.map[c]; if (t === War.BRIDGE) return 'wood'; if (t === War.RIVER || t >= War.SEA && coastal() && War.coast(me.x, me.y) < .1) return 'wade'; const v = S.vil.find(v => v.fo && Math.hypot(v.x - me.x, v.y - me.y) < v.fe + 2 && War.inside(v, me.x, me.y, .2)); if (v) return (me.h || 0) > .5 ? v.fo > 1 ? 'stone' : 'wood' : v.fo > 1 ? 'stone' : 'dirt';
  if (snowU.value > .45) return 'snow'; if (coastal() && War.coast(me.x, me.y) < 1.6) return 'sand'; if (S.vil.some(v => Math.hypot(v.x - me.x, v.y - me.y) < 5)) return 'dirt'; for (const k of [-1, 1, -N, N]) if (S.map[c + k] === War.WOOD) return 'leaf'; const i = (Math.min(255, Math.max(0, (me.y + PAD) / SPAN * 256 | 0)) * 256 + Math.min(255, Math.max(0, (me.x + PAD) / SPAN * 256 | 0))) * 4; return grainOf && grainOf[i] > grainOf[i + 1] * 1.1 ? 'dirt' : 'grass';
}
const gait = { n: 0, still: 0, foot: 1, on: 'grass', at: 0 };
function steps(me, dt, run) { // called every frame: one sound each time a foot comes down
  if (mute || !foley || !me || me.sea || over || mode !== 'play') return; if (run < .25) { gait.still += dt; if (gait.still > .12 && gait.still - dt <= .12) { hear = null; take('strap', .13, 1, 0, 0, 0); take('cloth', .12, .9, .04, 0, 0); } return; } if (gait.still > .4) take('leather', .16, 1, 0, 0, 0); gait.still = 0;
  const n = Math.floor((me.hw != null ? me.hw / Math.PI + .5 : (me.w || 0) / Math.PI)); if (n === gait.n) return; gait.n = n; gait.foot = -gait.foot; if (clock > gait.at) { gait.at = clock + .35; gait.on = ground(me); } const [a, v, b, w] = TREAD[gait.on], men = War.squad(S, 0).length - 1, was = hear; hear = null; const hv = Math.min(1, Math.max(0, (me.v - 3.6) / 1.4)); take(a, v * (1 + hv * .5), 1 - hv * .12, 0, 0, gait.foot * .12); if (hv > .3) { take('tink', .06 * hv, .8, .03, 0, gait.foot * .2); take('strap', .1 * hv, .9, .02, 0, 0); } if (b) take(b, w, 1.1, .01, 0, gait.foot * .2);
  if (n % 4 === 0) take(Math.random() < .5 ? 'strap' : 'tink', Math.random() < .5 ? .07 : .045, .9, .05, 0, vary(0, .4)); for (let i = 0, k = Math.min(3, Math.ceil(men / 5)); i < k; i++) take(a, v * (.2 + Math.min(.25, men * .012)), vary(.95, .1), .05 + Math.random() * .16, 2600, vary(0, .75)); hear = was; // the squad behind him, never quite in step
}
/* ---------- Background ---------- */

function air1(k, v, dull = 9000, side = 0) { // v: how loud it should be now. Two copies, far apart in time, make it wide. Each round fades into the next, so there is no seam.
  let b = bedN[k]; const n = ac.currentTime; if (!b) { if (v < .01) return; b = bedN[k] = { g: ac.createGain(), f: ac.createBiquadFilter(), p: ac.createStereoPanner?.(), next: [0, 0] }; b.g.gain.value = 0; b.f.type = 'lowpass'; b.g.connect(b.f); b.p ? b.f.connect(b.p).connect(soft) : b.f.connect(soft); decode(`sounds/${k}.mp3`).then(x => b.buf = x, () => b.bad = 1); }
  b.g.gain.setTargetAtTime(v, n, 1.1); b.f.frequency.setTargetAtTime(dull, n, .5); b.p?.pan.setTargetAtTime(side, n, .4); b.v = v; if (!b.buf || v < .004 && b.next[0] < n) return; const D = b.buf.duration, X = 2.4;
  for (const i of [0, 1]) if (b.next[i] < n + .4) { const s = ac.createBufferSource(), g = ac.createGain(), from = Math.max(n, b.next[i]), off = b.next[i] ? .05 : .05 + i * D * .37, d = D - off - .1; s.buffer = b.buf; g.gain.setValueAtTime(0, from); g.gain.setValueCurveAtTime(RISE, from, X); g.gain.setValueCurveAtTime(FALL, from + d - X, X - .01); let o = g; s.connect(g); if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = i ? .7 : -.7; g.connect(p); o = p; } o.connect(b.g); s.start(from, off, d); b.next[i] = from + d - X; }
}
const RISE = Float32Array.from({ length: 24 }, (_, i) => Math.sin(i / 23 * Math.PI / 2)), FALL = RISE.slice().reverse(); let small = { hen: 4, call: 9, cock: 0, scan: 0, river: 99, rx: 0, rz: 0, fire: 99, fx: 0, fz: 0 };
function sideOf(x, z) { const a = x - look.x, b = z - look.z, d = Math.hypot(a, b) || 1; return (b * Math.cos(view.yaw) - a * Math.sin(view.yaw)) / d * Math.min(1, d / 5) * .7; }
function ambience(fight, wild) { // ten times a second. wild: the map is open, so everything sits further away
  if (!foley || !S) return false; const n = ac.currentTime, w = War.sky(S), wet = { rain: .8, storm: 1.25 }[w.kind] || 0, gust = { wind: 2.1, snow: 1.5, sand: 2.4, storm: 2.2, rain: 1.2, fog: .7 }[w.kind] || 1, hush = (mute ? 0 : 1) * (fight ? .45 : 1) * (mode === 'title' ? .7 : 1), up = Math.min(1, view.mix), sea = !!view.sea, s = small;
  if (n > s.scan) { s.scan = n + .5; s.river = s.fire = 99; if (S.map.includes(War.RIVER)) for (const p of War.rivers(S.type, S.seed)) for (let i = 0; i < p.length; i += 2) { const d = Math.hypot(p[i][0] - look.x, p[i][1] - look.z); if (d < s.river) { s.river = d; s.rx = p[i][0]; s.rz = p[i][1]; } } const hot = (x, z) => { const d = Math.hypot(x - look.x, z - look.z); if (d < s.fire) { s.fire = d; s.fx = x; s.fz = z; } }; for (const c of S.camps) hot(c.x, c.y); for (const v of FORTS.shown) for (const p of FORTS.hearths(v)) hot(p[0], p[2]); s.shore = coastal() ? War.coast(look.x, look.z) : 99; }
  const nearBy = (d, r) => Math.max(0, 1 - d / r) ** 1.6;
  air1('wind', hush * (.34 + .16 * Math.sin(n * .23) + .1 * Math.sin(n * .61)) * (1 + (gust - 1) * w.k) * (1 + up * .5) * .55, 1500 + gust * 700); air1('rain', hush * wet * w.k * .8, up > .5 ? 3200 : 7000);
  const day = Math.max(0, 1 - w.night * 1.6); air1('birds', hush * day * (wet || gust > 2 ? .15 : 1) * (sea ? .12 : 1) * (fight ? .2 : 1) * (1 - up * .5) * .62, 7000); air1('crickets', hush * w.night * (wet || w.kind === 'snow' || snowU.value > .4 ? .05 : 1) * (sea ? 0 : 1) * (1 - up * .5) * .42, 5200);
  air1('stream', hush * nearBy(s.river, 17) * (1 - up * .7) * .75, 1200 + 4500 * nearBy(s.river, 12), sideOf(s.rx, s.rz)); air1('waves', hush * (coastal() ? sea ? .85 : .12 + .7 * nearBy(Math.max(0, s.shore), 16) : 0) * (1 - up * .4) * .8, 3600); air1('fire', hush * nearBy(s.fire, 7.5) * (up > .5 ? 0 : 1) * .8, 5500, sideOf(s.fx, s.fz));
  if (mute || fight || wild || mode !== 'play') return true; const was = hear; // small lives nearby
  if (folk.length && folkAt && n > s.hen) { s.hen = n + 4 + Math.random() * 7; const h = folk.filter(f => f.hen), v = S.vil[+folkAt.split('.')[0]], f = h[Math.random() * h.length | 0]; if (f && v && w.night < .5) { hear = War.fortOut(v, f.x, f.z); take('hen', .2); } }
  if (n > s.call) { s.call = n + 14 + Math.random() * 22; if (w.night > .6 && !sea) { hear = [look.x + vary(0, 16), look.z + vary(0, 16)]; take('owl', .26); } } if (w.hour > .22 && w.hour < .31 && folkAt && n > s.cock) { s.cock = n + 45; hear = [look.x + 9, look.z - 6]; take('cock', .22); }
  hear = was; return true;
}
