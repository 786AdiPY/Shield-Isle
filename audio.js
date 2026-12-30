/* Shield Isles. Every sound is synthesised here: weapons, horns, marching feet, wind, birds, and music in each empire's own scale. */
let ac = null, mute = mem.get('si-mute', false), quiet = mem.get('si-quiet', false), tunes = null, mv = 0, lastS = {}, bus = null, noiseB = null, windG = null, rainG = null, voices = 0;
const NOTE = (root, semi) => root * Math.pow(2, semi / 12);
function wake() {
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); bus = ac.createGain(); bus.gain.value = .9; bus.connect(c).connect(ac.destination);
      // Music has its own channel: a soft filter and a long, dark room around it
      tunes = ac.createGain(); tunes.gain.value = quiet ? 0 : .55; const lp = ac.createBiquadFilter(), room = ac.createConvolver(), wet = ac.createGain(), len = ac.sampleRate * 3 | 0, ir = ac.createBuffer(2, len, ac.sampleRate); lp.type = 'lowpass'; lp.frequency.value = 1900; for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let z = 0; for (let i = 0; i < len; i++) { z = z * .7 + (Math.random() * 2 - 1) * .3; d[i] = z * Math.pow(1 - i / len, 2.6); } } room.buffer = ir; wet.gain.value = .55; tunes.connect(lp); lp.connect(c); lp.connect(room); room.connect(wet).connect(c);
      noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const x = Math.random() * 2 - 1; b = b * .97 + x * .03; d[i] = x * .6 + b * 3; }
      const w = ac.createBufferSource(), f = ac.createBiquadFilter(); windG = ac.createGain(); windG.gain.value = 0; { const w2 = ac.createBufferSource(), f2 = ac.createBiquadFilter(); rainG = ac.createGain(); rainG.gain.value = 0; w2.buffer = noiseB; w2.loop = true; f2.type = 'bandpass'; f2.frequency.value = 2600; f2.Q.value = .35; w2.connect(f2).connect(rainG).connect(bus); w2.start(0, .7); } w.buffer = noiseB; w.loop = true; f.type = 'lowpass'; f.frequency.value = 420; w.connect(f).connect(windG).connect(bus); w.start(); }
    ac.resume();
  } catch { }
}
function tone(f, f2, d, type, v, at = 0, atk = .004) { if (voices > 26) return; voices++; const n = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), n + d); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v, n + atk); g.gain.exponentialRampToValueAtTime(.0006, n + d); o.connect(g).connect(bus); o.onended = () => voices--; o.start(n); o.stop(n + d + .02); }
function hiss(d, type, f, f2, v, q = 1, at = 0) { if (voices > 26) return; voices++; const n = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0006, n + d); s.connect(b).connect(g).connect(bus); s.onended = () => voices--; s.start(n, Math.random()); s.stop(n + d); }
const own = () => EMPIRES[S?.teams[0].emp] || EMPIRES[0], brassN = (st, d, v, at) => { const f = NOTE(own().root, st); tone(f, f * 1.002, d * 1.25, 'triangle', v * .95, at, .09); tone(f * 1.5, f * 1.502, d, 'sine', v * .6, at, .1); tone(f / 2, f / 2, d * 1.2, 'sine', v, at, .1); }; // a round horn, not a trumpet
const SFX = {
  thud: j => { hiss(.1, 'lowpass', 420 * j, 120, .34); tone(120 * j, 58, .16, 'triangle', .14); }, gate: () => { for (let i = 0; i < 7; i++) hiss(.05, 'bandpass', 1500 - i * 60, 700, .1, 3, i * .13); tone(74, 52, .5, 'triangle', .12, .9); hiss(.2, 'lowpass', 500, 90, .3, 1, .92); },
  hit: j => { hiss(.06, 'bandpass', 2300 * j, 1100, .1, 2); tone(920 * j, 760, .14, 'triangle', .02); tone(1380 * j, 1240, .18, 'sine', .014); }, // steel on steel, kept soft
  swing: j => { hiss(.2, 'bandpass', 500 * j, 1700, .12, 1.1); tone(150 * j, 90, .16, 'sine', .07); }, grow: () => { [0, .14, .28].forEach(a => hiss(.09, 'lowpass', 900, 240, .2, 1, a)); own().scale.slice(0, 5).forEach((n, i) => i % 2 || tone(NOTE(own().root * 2, n), NOTE(own().root * 2, n), .6, 'sine', .06, .3 + i * .08, .02)); },
  block: j => { hiss(.08, 'lowpass', 900 * j, 200, .3); tone(210 * j, 90, .1, 'triangle', .12); },
  die: j => { tone(210 * j, 90, .3, 'triangle', .05); hiss(.16, 'lowpass', 500, 120, .16, 1, .12); },
  shot: j => hiss(.16, 'bandpass', 2600 * j, 700, .07, 2), fling: j => { hiss(.25, 'bandpass', 300, 1100, .22, 1.5); tone(90, 60, .2, 'triangle', .14); },
  boom: j => { hiss(.7, 'lowpass', 900, 60, .75); tone(95 * j, 30, .5, 'sine', .32); }, slam: j => { hiss(.22, 'lowpass', 600, 80, .4); tone(120 * j, 40, .24, 'sine', .25); },
  thunder: j => { hiss(2.6, 'lowpass', 420 * j, 45, .5, .7); hiss(1.1, 'lowpass', 900, 90, .22, 1, .15); tone(62, 28, 1.8, 'sine', .2, .05, .06); },
  hop: j => { hiss(.05, 'lowpass', 700 * j, 200, .12); tone(170 * j, 110, .07, 'triangle', .05); }, splash: j => hiss(.28, 'bandpass', 1500 * j, 500, .1, .8), plunge: j => { hiss(.9, 'lowpass', 1500 * j, 160, .4, .7); hiss(.5, 'bandpass', 2400, 900, .1, .8, .15); }, volley: j => { for (let i = 0; i < 4; i++) hiss(.16, 'bandpass', (2300 + i * 260) * j, 700, .05, 2, i * .035); },
  row: j => { for (let i = 0; i < 4; i++) { tone(96 * j, 52, .16, 'sine', .22, i * .3); hiss(.3, 'bandpass', 900, 420, .12, .8, i * .3 + .06); } }, ram: j => { hiss(.5, 'lowpass', 1400, 70, .85); tone(82 * j, 26, .7, 'sine', .4); for (let i = 0; i < 5; i++) hiss(.06, 'bandpass', 1900 - i * 210, 500, .22, 3, .05 + i * .06 + Math.random() * .04); }, sink: j => { hiss(2.4, 'lowpass', 620 * j, 60, .5, .7); for (let i = 0; i < 6; i++) tone(150 + Math.random() * 90, 260, .09, 'sine', .05, .5 + i * .26); for (let i = 0; i < 4; i++) hiss(.09, 'bandpass', 900, 260, .2, 2.4, i * .22); },
  cast: j => { hiss(.35, 'bandpass', 500, 2400, .13, 1.2); tone(330 * j, 880, .25, 'sine', .04); }, blaze: j => { hiss(.55, 'lowpass', 2600, 180, .42); tone(140 * j, 45, .3, 'sine', .18); for (let i = 0; i < 4; i++) hiss(.05, 'highpass', 3500, 5000, .07, 1, .12 + Math.random() * .35); },
  buy: () => { tone(880, 890, .07, 'triangle', .07); tone(1320, 1330, .12, 'triangle', .07, .06); }, order: () => brassN(0, .16, .035, 0),
  horn: () => { brassN(0, .34, .06, 0); brassN(own().scale[3], .55, .06, .3); }, rally: () => { const c = own().scale; [0, c[2], c[3], 12].forEach((n, i) => brassN(n, i === 3 ? .9 : .2, .06, i * .18)); for (let i = 0; i < 6; i++) drum(i * .12, .3); },
  flag: () => own().scale.slice(0, 4).forEach((n, i) => tone(NOTE(own().root * 2, n), NOTE(own().root * 2, n), .3, 'triangle', .09, i * .09)), learned: () => own().scale.slice(1, 6).forEach((n, i) => tone(NOTE(own().root * 2, n), NOTE(own().root * 2, n), .4, 'sine', .08, i * .07)),
  lost: () => [7, 3, 0].forEach((n, i) => brassN(n, .3, .05, i * .2)), win: () => { const c = own().scale; [0, c[2], c[3], 12, c[3] + 12].forEach((n, i) => brassN(n, i > 3 ? 1.2 : .26, .06, i * .2)); }, lose: () => [5, 3, 1, 0].forEach((n, i) => brassN(n - 12, .6, .05, i * .32))
};
const drum = (at, v) => { tone(118, 46, .24, 'sine', v, at); hiss(.05, 'lowpass', 1200, 300, v * .35, 1, at); };
const GAP = { hit: .045, block: .05, shot: .05, die: .07 };
function snd(k) { if (mute || !ac || !S) return; const n = ac.currentTime; if (n - (lastS[k] || 0) < (GAP[k] || .08)) return; lastS[k] = n; SFX[k]?.(.88 + Math.random() * .24); }
/* Music: slow pads under a few plucked notes, in a gentle five-note scale for each empire. Battles add a low heartbeat, nothing louder.
   Called ten times a second, it plans a little ahead so the beat stays steady. */
const CALM = [[0, 3, 5, 7, 10], [0, 2, 3, 7, 10], [0, 2, 3, 7, 9], [0, 2, 4, 7, 9], [0, 2, 5, 7, 10], [0, 3, 5, 7, 8], [0, 2, 5, 7, 9], [0, 1, 5, 7, 8]], CHORD = [[0, 2, 3], [-2, 1, 3], [1, 3, 5], [-1, 2, 4]];
function play1(f, d, v, at, atk, type = 'sine') { if (mv > 30) return; mv++; const n = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v, n + atk); g.gain.setTargetAtTime(.0001, n + atk + (d - atk) * .3, (d - atk) * .28); o.connect(g).connect(tunes); o.onended = () => mv--; o.start(n); o.stop(n + d + .1); }
const band = { next: 0, i: 0, mel: 4, bird: 0, foot: 0, heat: 0 };
function music(fight, marching, wild) {
  if (!ac) return; const n = ac.currentTime; tunes.gain.setTargetAtTime(quiet ? 0 : .55, n, .4); { const w = S ? War.sky(S) : { kind: 'clear', k: 1 }, gust = { wind: 2.6, snow: 1.9, sand: 3.2, storm: 2.8, rain: 1.3 }[w.kind] || 1; windG.gain.setTargetAtTime(mute ? 0 : (.04 + .025 * Math.sin(n * .3)) * (1 + (gust - 1) * w.k), n, .8); rainG.gain.setTargetAtTime(mute ? 0 : ({ rain: .085, storm: .14 }[w.kind] || 0) * w.k, n, .8); }
  band.heat += ((fight ? 1 : 0) - band.heat) * .04; const e = own(), sc = CALM[EMPIRES.indexOf(e)] || CALM[0], L = sc.length, deg = i => sc[((i % L) + L) % L] + 12 * Math.floor(i / L), hz = i => NOTE(e.root, deg(i)), beat = .66;
  if (band.next < n) band.next = n + .05;
  if (!quiet) while (band.next < n + .25) {
    const at = band.next - n, b = band.i % 16, bar = (band.i / 16 | 0) % 4, C = CHORD[bar];
    if (b === 0) { for (const [k, c] of C.entries()) { const f = hz(c) / (k ? 1 : 2); play1(f, 13, .05, at, 3.6); play1(f * 1.003, 13, .035, at + .3, 4.2, 'triangle'); } play1(hz(C[0]) / 2, 12, .05, at, 2.5); }
    if (Math.random() < (b % 4 === 0 ? .62 : b % 2 === 0 ? .34 : .1) && b < 14) { band.mel += [-1, 1, -1, 1, 2, -2, 0][Math.random() * 7 | 0]; band.mel = Math.max(1, Math.min(9, band.mel)); const f = hz(band.mel), v = .05 + Math.random() * .025; play1(f, 2.6, v, at, .012); play1(f * 2, 1.5, v * .22, at, .008, 'triangle'); if (b === 0 || Math.random() < .14) play1(hz(band.mel + 2), 2.4, v * .5, at + beat / 2, .02); }
    if (band.heat > .3) { const v = band.heat; if (b % 4 === 0) { play1(58, .7, .2 * v, at, .02); play1(52, .7, .13 * v, at + .24, .02); } if (b % 8 === 0) play1(hz(C[0]) / 4, 4, .07 * v, at, .5, 'triangle'); }
    band.i++; band.next += beat;
  }
  if (mute) return;
  if (!fight && !wild && n > band.bird && S && War.sky(S).night > .5) { band.bird = n + 1.6 + Math.random() * 2.4; for (let i = 0; i < 5; i++) tone(4100, 4060, .035, 'sine', .0045, i * .062, .008); } // crickets after dark, birds by day
  if (!fight && !wild && n > band.bird) { band.bird = n + 4 + Math.random() * 8; const f = 2000 + Math.random() * 1200; for (let i = 0, k = 2 + Math.random() * 3 | 0; i < k; i++) tone(f * (1 + Math.random() * .15), f * (.85 + Math.random() * .4), .08, 'sine', .007, i * .13, .02); }
  if (marching && n > band.foot) { band.foot = n + .3; hiss(.06, 'lowpass', 420, 120, .07 + Math.min(.1, marching * .006)); }
}
