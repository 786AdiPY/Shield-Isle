/* Shield Isles. Enemy AI: recruiting, choosing targets, tactics. It gives the same orders a player can. */
import { DT, SQUAD, LINE, SHIELD, CHARGE, VOLLEY, PEACE, rng, field, tileOf, steer } from './world.js';
import { stance } from './battle.js';
import { order, nearest } from './army.js';
import { heavy, capOf, men, at, squad, owns, lv, total } from './state.js';

function think(S, t) {
  const tm = S.teams[t], A = tm.ai, me = capOf(S, t), mineV = owns(S, t), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  if (!S.battle && (A.buy -= DT) <= 0 && mineV.length) {
    A.buy = .7 + rng(S); const n = [0, 1, 2].map(k => S.units.filter(u => u.t === t && u.k === k).length), k = n[0] < 5 || n[0] < n[1] * 1.6 ? 0 : n[1] < n[2] * 1.5 + 2 ? 1 : 2;
    const v = [...mineV].sort((a, b) => (me ? D(a, me) - D(b, me) : 0) + (a.q.length - b.q.length) * 6)[0], full = men(S, t).length > total(S, t) * .75;
    if (S.time > A.up && (full || rng(S) < .25)) { const w = rng(S) < .5 ? { c: 'up', v: mineV[rng(S) * mineV.length | 0].i, w: 'fbw'[rng(S) * 3 | 0] } : { c: tm.arm <= tm.atk ? 'arm' : 'atk' }; if (!order(S, t, w)) A.up = S.time + 14; } else if (S.time < A.up || !full) { // now and then save up for something big
      if (!A.big && S.time > 100 && rng(S) < .05) { A.big = rng(S) < .5 && mineV.some(v => v.b > 1) ? 5 : 4; A.bigT = S.time; }
      if (A.big && (S.time - A.bigT > 45 || heavy(S, t, A.big) >= 2)) A.big = 0; const w = A.big && mineV.find(v => v.b >= A.big - 3); if (w) { if (!order(S, t, { c: 'train', v: w.i, k: A.big })) A.big = 0; } else order(S, t, { c: 'train', v: v.i, k });
    }
  }
  if (!me) return { x: 0, y: 0 };
  if ((A.think -= DT) <= 0) {
    A.think = tm.react * (.7 + rng(S) * .6); const might = l => l.reduce((a, u) => a + (u.k === 5 ? 5 : u.k === 4 ? 2 : 1), 0), q = squad(S, t), mq = might(q), foesAt = v => might(S.units.filter(u => u.t !== t && D(u, v) < 8)), by = might(q.filter(u => D(u, me) < 10));
    // Keep a watch at every village, call up the rest
    if (!S.battle) for (const v of mineV) { const g = at(S, t, v.i).length, keep = v.home === t ? 4 : 2, danger = foesAt(v); if (!danger && g > keep && q.length < SQUAD && D(v, me) < 46) order(S, t, { c: 'take', v: v.i, n: g - keep }); if (D(v, me) < 6 && g < keep && q.length > 7 && !danger) order(S, t, { c: 'send', v: v.i, n: keep - g }); }
    let best = -1e9; A.aim = -1; const f0 = tileOf(me.x, me.y);
    for (const v of S.vil) {
      const foes = foesAt(v), far = field(S.map, tileOf(v.x, v.y + 2.6))[f0]; let s = -far * .8;
      if (v.o === t) { if (!foes) continue; s += 26 + (v.home === t ? 10 : 0) - Math.max(0, foes - by - at(S, t, v.i).length) * 4; } else { if (mq < foes * 1.15 + 2 || !S.teams[v.o].wild && S.time < PEACE[S.diff]) continue; s += 24 + lv(v) * 2 + (mq - foes) * .8 + (S.teams[v.o].wild ? 4 : S.time > 240 ? 8 : 0); }
      if (v.i === A.last) s += 6; if (s > best) { best = s; A.aim = v.i; }
    }
    A.last = A.aim; const close = S.units.filter(u => u.t !== t && D(u, me) < 13); let want = LINE; A.foe = 0;
    if (close.length) {
      const e = close.reduce((a, b) => D(a, me) < D(b, me) ? a : b), d = D(e, me), es = stance(S, e), r = by / might(close), chg = tm.rest <= 0 && d < 9; A.foe = d < 10 ? 1 : 0; A.ex = e.x; A.ey = e.y; A.flee = r < .4 && by < 6;
      if (es === CHARGE && d < 11 && e.g < 0) want = SHIELD; else if (es === VOLLEY) want = chg && r > .6 ? CHARGE : SHIELD; else if (es === SHIELD) want = by > 4 && d > 3.5 && me.am > 0 ? VOLLEY : chg && r > 1.2 ? CHARGE : SHIELD; else want = chg && r > .9 && rng(S) < .7 ? CHARGE : d < 10 && r < 1.5 ? rng(S) < .5 ? VOLLEY : SHIELD : LINE;
      if (tm.stance === CHARGE && tm.wind > 0 && r > .5) want = CHARGE;
    } else A.flee = 0;
    A.stance = want;
  }
  const v = A.aim >= 0 && !A.flee ? S.vil[A.aim] : nearest(S, me.x, me.y, t); let x = 0, y = 0; const go = (gx, gy) => { const d = steer(S.map, me.x, me.y, gx, gy); x = d[0]; y = d[1]; };
  if (A.stance === CHARGE && A.foe) go(A.ex, A.ey); else if (A.stance === VOLLEY && A.foe && !A.flee) { } else if (v && Math.hypot(v.x - me.x, v.y + 2.6 - me.y) > 1.2) {
    go(v.x, v.y + 2.6); let far = 0, all = 0; for (const u of S.units) if (u.t === t && u.g < 0 && u.k !== 3) { all++; const d = Math.hypot(u.x - me.x, u.y - me.y); if (d > 7 && d < 40) far++; } if (all && far / all > .4 && !A.foe) { x *= .25; y *= .25; }
  }
  return { x, y, stance: A.stance };
}
export { think };
