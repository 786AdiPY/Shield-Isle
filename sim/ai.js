/* Sword Isles. Enemy AI: recruiting, choosing targets, tactics. It gives the same orders a player can. */
import { DT, SQUAD, LINE, SHIELD, CHARGE, VOLLEY, BOT, rng, field, tileOf, steer } from './world.js';
import { stance } from './battle.js';
import { order, nearest } from './army.js';
import { TECH, knows } from './research.js';
import { admiral, voyage, afloat, dockOf } from './navy.js';
import { island } from './world.js';
import { head, footing } from './fort.js';
import { dare } from './duel.js';
import { NEED, kitOf, havenOf } from './feats.js';
import { upCost, bot, foe, lead, heavy, capOf, men, at, squad, owns, lv, total } from './state.js';

function think(S, t) {
  if (S.teams[t].puppet) return puppet(S, t); const tm = S.teams[t], A = tm.ai, B = S.demo ? BOT[2] : bot(S), pal = !S.demo && !foe(S, t, 0), mineAhead = S.demo || pal ? 99 : Math.max(1, owns(S, 0).length) + B.ahead, armyCap = S.demo || pal ? 99 : Math.max(9, Math.round(men(S, 0).length * B.army + 3)), me = capOf(S, t), mineV = owns(S, t), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const wet = afloat(S), order_ = wet && admiral(S, t); if (order_) { if (!order(S, t, order_)) A.save = 0; }
  // A ruler walls in his first home before anything else: an outpost at once, a fortress a little later
  const seat = S.vil.find(v => v.home === t && v.o === t), due = seat && !(seat.alarm > 0) && seat.l < (S.time > (S.demo ? 60 : [130, 75, 40][S.diff] ?? 75) ? 2 : S.time > 8 ? 1 : 0); if (due && !S.battle) { const c = upCost(seat); if (tm.gold >= c) { order(S, t, { c: 'up', v: seat.i }); A.save = 0; } else A.save = Math.max(A.save || 0, c); }
  if (!S.battle && (A.buy -= DT) <= 0 && mineV.length && !(A.save > tm.gold && men(S, t).length > 7)) {
    A.buy = (.7 + rng(S)) * (S.demo ? 1 : B.react * .6 + .4); const n = [0, 1, 2].map(k => S.units.filter(u => u.t === t && u.k === k).length), k = n[0] < 5 || n[0] < n[1] * 1.6 ? 0 : n[1] < n[2] * 1.5 + 2 || !knows(tm, 2) ? 1 : 2;
    // Study something now and then, bows first
    if (S.time > 15 && rng(S) < .16) { const l = Object.keys(TECH).filter(k => !tm.tech[k] && !TECH[k].sea && (!TECH[k].need || tm.tech[TECH[k].need])); if (l.length) order(S, t, { c: 'study', k: tm.tech.bow ? l[rng(S) * l.length | 0] : 'bow' }); }
    const v = [...mineV].sort((a, b) => (me ? D(a, me) - D(b, me) : 0) + (a.q.length - b.q.length) * 6)[0], size = men(S, t).length + mineV.reduce((a, v) => a + v.q.length, 0), full = size > total(S, t) * .75 || size >= armyCap;
    if (S.time > A.up && (full || rng(S) < .25)) { const w = rng(S) < .3 ? { c: 'build', v: mineV[rng(S) * mineV.length | 0].i, k: ['farm', 'market', 'yard', 'healer', 'tower'][rng(S) * 5 | 0] } : rng(S) < .5 ? { c: 'up', v: mineV[rng(S) * mineV.length | 0].i } : { c: tm.arm <= tm.atk ? 'arm' : 'atk' }; if ((w.c === 'arm' || w.c === 'atk') && !S.demo && !pal && B.ahead < 4 && tm[w.c] > S.teams[0][w.c] || w.c === 'up' && !S.demo && !pal && S.vil[w.v].l > Math.max(0, ...owns(S, 0).map(v => v.l)) - (B.ahead < 4 ? 0 : -1)) A.up = S.time + 20; else if (!order(S, t, w)) A.up = S.time + 14; } else if (size < armyCap && (S.time < A.up || !full)) { // now and then save up for something big
      if (!A.big && S.time > 100 && rng(S) < .09) { const z = rng(S); A.big = z < .3 ? 6 : z < .62 ? 7 : z < .8 && mineV.some(v => v.b > 1) ? 5 : 4; A.bigT = S.time; if (!knows(tm, A.big)) A.big = 0; }
      if (A.big && (S.time - A.bigT > 45 || heavy(S, t, A.big) >= (A.big === 6 || A.big === 7 ? 4 : 2))) A.big = 0; const w = A.big && mineV.find(v => v.b >= (A.big === 5 ? 2 : 1)); if (w) { if (!order(S, t, { c: 'train', v: w.i, k: A.big })) A.big = 0; } else order(S, t, { c: 'train', v: v.i, k });
    }
  }
  if (!me) return { x: 0, y: 0 };
  const swing = S.time > (A.hit || 0) && me.foe && me.fd < 2.3 ? (A.hit = S.time + (S.demo ? 1.4 : .9 + B.react * .7) * (.8 + rng(S) * .6), 1) : 0; A.weak = me.hp < me.mx * (A.weak ? .75 : .38);
  if (S.duel && (S.duel.a === t || S.duel.b === t)) return { x: 0, y: 0 }; // duel.js thinks for him
  if ((A.think -= DT) <= 0) {
    A.think = (S.demo ? 1 : B.react) * (.7 + rng(S) * .6); const might = l => l.reduce((a, u) => a + (u.k === 5 ? 5 : u.k === 4 || u.k > 5 ? 2 : 1), 0), q = squad(S, t), mq = might(q), foesAt = v => might(S.units.filter(u => foe(S, u.t, t) && D(u, v) < 8)), by = might(q.filter(u => D(u, me) < 10));
    // Keep a watch at every village, call up the rest
    if (!S.battle) for (const v of mineV) { const g = at(S, t, v.i).length, keep = v.home === t ? 2 : 0, danger = foesAt(v); if (!danger && g > keep && q.length < lead(S, t) && D(v, me) < 46) order(S, t, { c: 'take', v: v.i, n: g - keep }); if (D(v, me) < 6 && g < keep && q.length > 7 && !danger) order(S, t, { c: 'send', v: v.i, n: keep - g }); }
    let best = -1e9; A.aim = -1; const f0 = tileOf(...footing(S, me));
    if (!me.sea) for (const v of S.vil) {
      const foes = foesAt(v), far = field(S.map, tileOf(v.x, v.y + 2.6))[f0]; let s = -far * .8; if (far > 9998) continue;
      if (v.o === t) { if (!foes) continue; s += 26 + (v.home === t ? 10 : 0) - Math.max(0, foes - by - at(S, t, v.i).length) * 4; } else { if (!foe(S, v.o, t)) continue; if (mq < foes * (1.15 + .11 * v.w) + 2 || !S.demo && (S.time < B.first || mineV.length >= mineAhead && !(S.time > B.peace && v.o && !S.teams[v.o].wild)) || !S.teams[v.o].wild && S.time < B.peace || !S.demo && v.home === v.o && S.teams[v.o].human && S.time < B.home) continue; s += 24 + lv(v) * 2 + (mq - foes) * .8 + (S.teams[v.o].wild ? 4 : S.time > 240 ? 8 : 0); }
      if (v.i === A.last) s += 6; if (s > best) { best = s; A.aim = v.i; }
    }
    A.last = A.aim; const close = S.units.filter(u => foe(S, u.t, t) && D(u, me) < 13); let want = LINE; A.foe = 0;
    if (close.length) {
      const e = close.reduce((a, b) => D(a, me) < D(b, me) ? a : b), d = D(e, me), es = stance(S, e), r = by / might(close), chg = tm.rest <= 0 && d < 9; A.foe = d < 10 ? 1 : 0; A.ex = e.x; A.ey = e.y; A.eh = e.h || 0; A.flee = r < .4 && by < 6 || A.weak;
      if (es === CHARGE && d < 11 && e.g < 0) want = SHIELD; else if (es === VOLLEY) want = chg && r > .6 ? CHARGE : SHIELD; else if (es === SHIELD) want = by > 4 && d > 3.5 && me.am > 0 ? VOLLEY : chg && r > 1.2 ? CHARGE : SHIELD; else want = chg && r > .9 && rng(S) < .7 ? CHARGE : d < 10 && r < 1.5 ? rng(S) < .5 ? VOLLEY : SHIELD : LINE;
      if (tm.stance === CHARGE && tm.wind > 0 && r > .5) want = CHARGE;
    } else A.flee = A.weak;
    // Early on, rivals back off when they meet you, unless you strike first
    if (!S.demo && !pal && S.time < B.peace) { const H = capOf(S, 0); if (H && D(H, me) < 17 && me.hurt > 4 && !mineV.some(v => D(v, me) < 9)) { A.flee = 1; if (want === CHARGE || want === VOLLEY) want = LINE; } }
    if (A.foe && by > 5 && tm.call <= 0 && rng(S) < .5) order(S, t, { c: 'rally' });
    if (A.foe && by > 3 && !S.duel && (S.demo || S.time > 120) && rng(S) < (S.demo ? .3 : [.06, .14, .3][S.diff] ?? .14)) { const K = kitOf(tm), i = (tm.ren || 0) >= NEED[1] && rng(S) < .5 ? 1 : 0; if (K && (K.l[i].k !== 'mend' || q.reduce((a, u) => a + u.hp, 0) < q.reduce((a, u) => a + u.mx, 0) * .65)) order(S, t, { c: 'feat', i }); }
    if (!S.demo && !pal && rng(S) < .3) dare(S, t, me);
    A.stance = want;
  }
  // Nothing left to take on this island: look across the water
  if (wet) { const reach = me.sea ? null : island(S.map, me.x, me.y), go = voyage(S, t, me, () => { if (A.aim >= 0 && S.vil[A.aim].o !== t || A.foe || A.flee || !S.demo && S.time < B.first) return null; const mq = squad(S, t).length; if (mq < 6) return null; let b = null, bs = -1e9; for (const v of S.vil) { if (!foe(S, v.o, t) || !dockOf(S, v) || island(S.map, v.x, v.y + 2.6) === reach) continue; const wild = S.teams[v.o].wild, foes = S.units.filter(u => foe(S, u.t, t) && D(u, v) < 8).length; if (mq < foes * (1.1 + .1 * v.w) + 1 || !S.demo && (mineV.length >= mineAhead && !(S.time > B.peace && !wild)) || !wild && S.time < B.peace || !S.demo && v.home === v.o && S.teams[v.o].human && S.time < B.home) continue; const s = 20 - D(v, me) * .3 - foes + (wild ? 4 : 6) + rng(S) * 4; if (s > bs) { bs = s; b = v.i; } } return b; }); if (go) { for (const c of go.cmds || []) order(S, t, c); return { x: go.x, y: go.y, stance: go.stance ?? A.stance, hit: me.sea ? 0 : swing }; } }
  const v = A.aim >= 0 && !A.flee ? S.vil[A.aim] : nearest(S, me.x, me.y, t); let x = 0, y = 0; const go = (gx, gy, gh = 0) => { const d = head(S, me, gx, gy, gh); x = d[0]; y = d[1]; };
  if (A.stance === CHARGE && A.foe) go(A.ex, A.ey, A.eh); else if (A.stance === VOLLEY && A.foe && !A.flee) { } else if (v && Math.hypot(v.x - me.x, v.y + 2.6 - me.y) > 1.2) {
    go(v.x, v.y + 2.6); let far = 0, all = 0; for (const u of S.units) if (u.t === t && u.g < 0 && u.k !== 3) { all++; const d = Math.hypot(u.x - me.x, u.y - me.y); if (d > 7 && d < 40) far++; } if (all && far / all > .4 && !A.foe) { x *= .25; y *= .25; }
  }
  // Marching beside an ally: hold the line on his flank and copy his formation
  if (tm.join != null) { const L = S.teams[tm.join], c = capOf(S, tm.join); if (!c || foe(S, t, tm.join)) tm.join = null; else { const s = Math.min(9, 6 + squad(S, tm.join).length * .16), gx = c.x - Math.sin(L.af) * s, gy = c.y + Math.cos(L.af) * s, d = Math.hypot(gx - me.x, gy - me.y); x = y = 0; if (L.stance === CHARGE && A.foe) { go(A.ex, A.ey, A.eh); } else if (d > .5) { go(gx, gy); const k = Math.min(1, d / 2.5); x *= k; y *= k; } return { x, y, stance: L.stance === CHARGE && !A.foe ? LINE : L.stance, face: L.af }; } }
  return { x, y, stance: A.stance, hit: swing };
}
/* Training arena: a rival that does exactly what the panel says */
function puppet(S, t) { const tm = S.teams[t]; tm.rest = 0; tm.wind = 7; const p = tm.puppet, me = capOf(S, t), o = me && me.foe; if (p.go && o && me.fd > 2) return { x: (o.x - me.x) / me.fd * .8, y: (o.y - me.y) / me.fd * .8, stance: p.stance }; return { x: 0, y: 0, stance: p.stance }; }
export { think };
