/* Sword Isles. The duel: two leaders, a ring of soldiers, three guards.
   A guard and a blow each come from the left, from above or from the right (0, 1, 2), seen by the man who makes them. He stands opposite, so his left is your right.
   A blow on the side you guard is blocked. A heavy blow struck back in the last moment, on that same side, is a parry and leaves him open. A shove opens a guard, a step aside avoids anything. */
import { DT, LINE, rng } from './world.js';
import { hurt, turn, cheer } from './battle.js';
import { foe, capOf, bot } from './state.js';
import { COMMANDERS } from './empires.js';
import { renown } from './feats.js';

const RING = 7, MOVE = { light: { w: .52, dmg: 44, st: 12, rec: .34, reach: 3 }, heavy: { w: .88, dmg: 96, st: 24, rec: .55, reach: 3.2 }, shove: { w: .42, dmg: 8, st: 14, rec: .62, reach: 2.7 } }, PARRY = .27, DODGE = .4;
const over = d => 2 - d, other = (D, t) => D.a === t ? D.b : D.a, fresh = () => ({ g: 1, act: 0, d: 1, t: 0, w: 0, rec: 0, stun: 0, dodge: 0, side: 1, fury: 0, hot: 0, tired: 0, chain: 0, away: 0, open: 0 });
function begin(S, t, o) {
  const me = capOf(S, t), he = capOf(S, o); S.duel = { a: t, b: o, x: (me.x + he.x) / 2, y: (me.y + he.y) / 2, t: 0, ph: 'meet', at: { [t]: Math.atan2(me.y - he.y, me.x - he.x), [o]: Math.atan2(he.y - me.y, he.x - me.x) }, f: { [t]: fresh(), [o]: fresh() } }; S.dare = null; if (S.rain) S.rain = S.rain.filter(r => r.t !== t && r.t !== o); S.shots = S.shots.filter(s => s.t !== t && s.t !== o);
  for (const c of [me, he]) { const q = S.teams[c.t]; q.hold = null; q.man = null; q.focus = null; q.doze = 0; q.stance = LINE; q.rally = 0; c.st = 100; c.tell = 0; } S.march = null; S.ev.push({ e: 'duel', t, who: o });
}
/* What one of them wants to do. For people it comes from their hands, for rivals from think(). */
function want(S, D, t, I) {
  const F = D.f[t], me = capOf(S, t); if (I.g != null) F.g = I.g; F.away = I.back ? 1 : 0; if (F.stun > 0 || F.dodge > 0) return;
  if (I.fury && F.fury >= 100) { const o = other(D, t), O = D.f[o], he = capOf(S, o), d = Math.hypot(he.x - me.x, he.y - me.y) || 1; F.fury = 0; F.hot = 8; F.act = 0; me.hp = Math.min(me.mx, me.hp + me.mx * .1); O.act = 0; O.stun = .75; O.open = 0; he.kx += (he.x - me.x) / d * 9; he.ky += (he.y - me.y) / d * 9; me.st = 100; F.tired = 0; S.ev.push({ e: 'fury', t, x: me.x, y: me.y }); return; }
  if (I.dodge && !F.act && F.rec <= .12 && me.st > 8 && !F.tired) { F.dodge = DODGE; F.side = I.dodge; me.st -= 15; S.ev.push({ e: 'dodge', t, x: me.x, y: me.y }); return; }
  const k = I.heavy ? 'heavy' : I.shove ? 'shove' : I.light ? 'light' : 0; if (!k) return; const o = other(D, t), O = D.f[o];
  // Struck back in the last moment, from the side the blow comes from: a parry
  if (k === 'heavy' && O.act && O.act !== 'shove' && O.w - O.t < PARRY && F.g === over(O.d) && !F.act && F.rec <= .1) { const he = capOf(S, o); O.act = 0; O.stun = 1.15; O.open = 1; he.st = Math.max(0, he.st - 26); F.fury = Math.min(100, F.fury + 16); F.rec = 0; S.ev.push({ e: 'parry', t, x: (me.x + he.x) / 2, y: (me.y + he.y) / 2, d: O.d }); return; }
  // Changing your mind: a heavy blow can be called back early
  if (F.act === 'heavy' && k === 'shove' && F.t < F.w * .5) { F.act = 0; F.rec = .1; me.st -= 6; return; }
  if (F.act || F.rec > 0) return; if (k !== 'light' && F.tired) { if (S.teams[t].human && !F.told) { F.told = 1; S.ev.push({ e: 'winded', t }); } return; } const M = MOVE[k], slow = S.teams[t].human ? 1 : [1.3, 1.14, 1][S.diff ?? 1] * (S.bot ? 1 + Math.max(0, .22 - S.bot.leader * .22) : 1);
  F.act = k; F.d = F.g; F.t = 0; F.w = M.w * slow * (F.tired ? 1.3 : 1) * (k === 'light' && F.chain > 0 ? .8 : 1); me.st = Math.max(0, me.st - M.st); if (me.st <= 0) F.tired = 1; S.ev.push({ e: 'windup', t, k, d: F.d, x: me.x, y: me.y });
}
function lands(S, D, t) {
  const o = other(D, t), F = D.f[t], O = D.f[o], me = capOf(S, t), he = capOf(S, o), k = F.act, M = MOVE[k], d = Math.hypot(he.x - me.x, he.y - me.y) || 1, ev = (e, x = {}) => S.ev.push({ e, t, k, d: F.d, x: (me.x + he.x) / 2, y: (me.y + he.y) / 2, ...x }); F.act = 0; F.rec = M.rec; F.chain = 0; me.sw = 1;
  if (d > M.reach || O.dodge > 0) { F.rec += O.dodge > 0 ? .3 : .12; if (O.dodge > 0) O.fury = Math.min(100, O.fury + 7); return ev('whiff'); }
  if (k === 'shove') { if (O.act && O.act !== 'shove') { F.stun = .35; return ev('bounce'); } if (O.act === 'shove') { O.act = 0; O.rec = F.rec = .45; return ev('bounce'); } O.stun = .95; O.open = 1; he.st = Math.max(0, he.st - 12); he.kx += (he.x - me.x) / d * 4; he.ky += (he.y - me.y) / d * 4; F.rec = .1; return ev('shoved'); }
  const up = (1 + .1 * S.teams[t].atk) * (1 - .08 * S.teams[o].arm) * (F.hot > 0 ? 1.25 : 1) * (S.teams[t].human || S.demo || S.arena ? 1 : Math.max(.5, Math.min(1, .4 + bot(S).leader * .6))), held = O.stun <= 0 && !O.act && O.g === over(F.d);
  if (held) { he.st = Math.max(0, he.st - (k === 'heavy' ? 16 : 5)); O.fury = Math.min(100, O.fury + (k === 'heavy' ? 13 : 8)); if (k === 'light') F.rec = .62; else wound(S, D, o, t, M.dmg * .18 * up); if (O.tired) { O.stun = .7; O.open = 1; } he.kx += (he.x - me.x) / d * (k === 'heavy' ? 4 : 1.5); he.ky += (he.y - me.y) / d * (k === 'heavy' ? 4 : 1.5); return ev('held'); }
  const free = O.open && O.stun > 0; O.act = 0; O.open = 0; O.stun = k === 'heavy' ? .5 : .24; O.fury = Math.min(100, O.fury + (k === 'heavy' ? 17 : 10)); F.fury = Math.min(100, F.fury + 5); if (k === 'light') { F.chain = .7; F.rec = .2; } he.kx += (he.x - me.x) / d * (k === 'heavy' ? 7 : 3); he.ky += (he.y - me.y) / d * (k === 'heavy' ? 7 : 3); ev('cut', { free }); wound(S, D, o, t, M.dmg * up);
}
/* The last wound does not kill at once: he goes to his knees, and the winner ends it */
function wound(S, D, v, by, n) { const u = capOf(S, v); if (S.god && !v) return; u.hurt = 0; u.hp -= n; if (u.hp <= 0) { u.hp = 1; D.ph = 'end'; D.win = by; D.t = 0; D.f[v].act = D.f[by].act = 0; D.f[v].stun = 9; D.f[by].rec = 9; D.f[by].g = D.f[by].d; S.ev.push({ e: 'beaten', t: by, who: v, x: u.x, y: u.y }); } }
function stop(S, why, t) { const D = S.duel; for (const q of [D.a, D.b]) S.teams[q].hold = null; S.duel = null; if (why) S.ev.push({ e: 'fled', t, who: other(D, t) }); }
function duel(S, IN) {
  const D = S.duel; if (!D.f) { D.f = { [D.a]: fresh(), [D.b]: fresh() }; D.ph = 'fight'; } const a = capOf(S, D.a), b = capOf(S, D.b); if (!a || !b) return stop(S); D.t += DT; a.foe = b; b.foe = a; const d = a.fd = b.fd = Math.hypot(a.x - b.x, a.y - b.y) || .01;
  if (D.ph === 'end') { // the finishing blow
    const w = capOf(S, D.win), l = w === a ? b : a, F = D.f[D.win]; F.act = 'last'; F.w = 1.05; F.t = Math.min(F.w, D.t - .25); place(S, D, w, l, D.t < .9 ? 2.5 : 1.7); if (D.t > 1.3) { const o = l.t; w.sw = 1; S.ev.push({ e: 'finish', t: D.win, who: o, x: l.x, y: l.y }); renown(S, D.win, 15); cheer(S.teams[D.win], 30); l.hp = .5; D.blow = 1; hurt(S, l, 9999, D.win, w.x, w.y); D.blow = 0; stop(S); } return; }
  if (D.ph === 'meet') { for (const [m, o] of [[a, b], [b, a]]) place(S, D, m, o, 2.6, 4.6); if (D.t > 1.5 && d < 3.3 || D.t > 4) { D.ph = 'fight'; D.t = 0; S.ev.push({ e: 'fight', t: D.a, x: D.x, y: D.y }); } return; }
  for (const t of [D.a, D.b]) { const F = D.f[t], u = capOf(S, t); F.rec = Math.max(0, F.rec - DT); F.stun = Math.max(0, F.stun - DT); if (!F.stun) F.open = 0; F.dodge = Math.max(0, F.dodge - DT); F.hot = Math.max(0, F.hot - DT); F.chain = Math.max(0, F.chain - DT); if (!F.act) u.st = Math.min(100, u.st + (F.away ? 26 : 19) * DT); if (F.tired && u.st > 38) F.tired = F.told = 0; }
  for (const t of [D.a, D.b]) want(S, D, t, IN[t] || {}); if (S.duel !== D) return;
  // Both strike at once: the one who began first lands first
  for (const t of [D.a, D.b].sort((p, q) => (D.f[q].t - D.f[q].w) - (D.f[p].t - D.f[p].w))) { const F = D.f[t]; if (F.act && D.ph === 'fight' && (F.t += DT) >= F.w) lands(S, D, t); }
  if (D.ph !== 'fight') return; for (const [t, m, o] of [[D.a, a, b], [D.b, b, a]]) { const F = D.f[t], u = m; place(S, D, m, o, F.act && F.t > F.w - .22 ? 1.9 : F.away ? 3.9 : F.act ? 2.5 : 2.55, F.stun > 0 ? .6 : F.act ? 5 : F.away ? 2.4 : 3); if (F.dodge > 0) { const c = Math.atan2(u.y - o.y, u.x - o.x) + F.side * 1.45; u.x += Math.cos(c) * 5.4 * DT; u.y += Math.sin(c) * 5.4 * DT; } else if (!F.act && F.stun <= 0) { const c = Math.atan2(u.y - o.y, u.x - o.x) + 1.5708; u.x += Math.cos(c) * .32 * DT; u.y += Math.sin(c) * .32 * DT; } }
}
/* Feet: face him, keep the distance, stay inside the ring */
function place(S, D, m, o, gap, sp = 3) {
  const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy) || .01, v = Math.max(-sp, Math.min(sp, (d - gap) * 5)); m.x += dx / d * v * DT; m.y += dy / d * v * DT; m.v = Math.abs(v); m.a = turn(m.a, Math.atan2(dy, dx), 12 * DT); const r = Math.hypot(m.x - D.x, m.y - D.y), R = RING - 1.8; if (r > R) { m.x -= (m.x - D.x) / r * (r - R) * .3; m.y -= (m.y - D.y) / r * (r - R) * .3; } const tm = S.teams[m.t]; tm.ax = m.x; tm.ay = m.y; tm.af = m.a;
}
/* How a rival fights. k goes from clumsy (0) to master (1). */
function mind(S, t) {
  const D = S.duel, F = D.f?.[t], tm = S.teams[t], me = capOf(S, t); if (!F || !me || D.ph !== 'fight') return {}; const O = D.f[other(D, t)], A = F.m ||= { next: .9, k: tm.puppet ? .3 : S.demo ? .6 : Math.min(.9, .06 + bot(S).leader * .75) }, I = {};
  if (O.act) { if (!A.saw) { A.saw = 1; A.plan = rng(S) < .3 + A.k * .5 ? O.act === 'shove' ? rng(S) < .5 ? 'step' : 'hit' : rng(S) < A.k * .3 ? 'parry' : O.act === 'heavy' && rng(S) < .25 ? 'step' : 'hold' : ''; A.at = .14 + (1 - A.k) * .2 + rng(S) * .12; } const left = O.w - O.t; if (A.plan && O.t > A.at) { if (A.plan !== 'step' && A.plan !== 'hit') I.g = over(O.d); if (A.plan === 'parry' && left < .2) { I.heavy = 1; A.plan = 'hold'; } if (A.plan === 'step' && left < .3) { I.dodge = rng(S) < .5 ? 1 : -1; A.plan = ''; } if (A.plan === 'hit' && left > .1) { I.light = 1; A.plan = ''; } } } else A.saw = 0;
  if (F.fury >= 100 && (me.hp < me.mx * .6 || rng(S) < .01)) I.fury = 1;
  if (O.open && O.stun > .2 && !F.act && F.rec <= 0) { if (I.g == null) I.g = rng(S) * 3 | 0; if (A.punish == null) A.punish = rng(S) < .35 + A.k * .5 ? O.stun > .9 ? 'heavy' : 'light' : ''; if (A.punish) I[A.punish] = 1; } else if (!O.open) A.punish = null;
  A.next -= DT; if (F.tired) { I.back = 1; return I; } if (A.next <= 0 && !O.act && !F.act && F.rec <= 0 && F.stun <= 0) { const r = rng(S), bare = [0, 1, 2].filter(g => g !== over(O.g)); I.g = rng(S) < .35 + A.k * .4 ? bare[rng(S) * 2 | 0] : rng(S) * 3 | 0; I[r < .5 ? 'light' : r < .8 ? 'heavy' : 'shove'] = 1; A.next = F.chain > 0 && rng(S) < A.k ? .05 : (.75 + rng(S) * 1.5) * (1.5 - A.k * .6); } else if (!O.act && !F.act && rng(S) < .012) I.g = rng(S) * 3 | 0; return I;
}
/* A rival who meets you on open ground may call you out */
function dare(S, t, me) { const H = capOf(S, 0), tm = S.teams[t], him = S.teams[0]; if (S.dare || S.duel || S.demo || S.arena || !H || H.sea || me.sea || !foe(S, t, 0) || S.time < (him.dared || 60) || H.hp < H.mx * .6 || me.hp < me.mx * .7 || Math.hypot(H.x - me.x, H.y - me.y) > 13) return; him.dared = S.time + 150; S.dare = { by: t, t: 11, who: 0 }; S.ev.push({ e: 'dare', t, who: 0 }); }
export { RING, MOVE, PARRY, over, begin, duel, mind, dare, stop };
