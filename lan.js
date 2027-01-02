/* Sword Isles. Several players on one Wi-Fi. play-on-wifi.mjs hands out the game and passes the messages.

   The host's browser runs the war. Everybody sends him his orders thirty times a second, he sends back how things stand ten times a second.
   In between, every guest runs the same rules on his own copy, so his leader answers at once, and slides gently onto what the host says.
   Everyone sees himself as kingdom 0: a guest swaps his seat with the host's on everything that arrives and everything he sends (SWAP). */
let NET = null; const LANP = $('#lan'), TICKS = 3, SEATS = 4;
const nameL = () => mem.get('si-name', '') || '', cleanN = s => String(s || '').replace(/[<>&"'`]/g, '').trim().slice(0, 14);
fetch('lan.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (!j?.ok) return; lanUrls = j.urls || []; $('#wifi').hidden = false; }).catch(() => { }); let lanUrls = [];
$('#wifi').onclick = () => { wake(); lanOpen(); };

/* ---------- The room ---------- */
function lanOpen() {
  if (NET) return; hideAll(); mode = 'lobby'; LANP.hidden = false; const token = mem.get('si-token', null) || Math.random().toString(36).slice(2) + Date.now().toString(36); mem.set('si-token', token);
  NET = { host: false, seat: 0, on: false, room: null, acc: 0, n: 0, out: [], token, ws: new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/lan`) }; lanPaint('Looking for the host…');
  const N0 = NET, W0 = NET.ws; W0.onmessage = e => { if (NET === N0) lanHear(e.data); }; W0.onclose = W0.onerror = () => { if (NET === N0) lanEnd('The connection was lost.'); };
}
const lanSay = (to, o) => { const s = typeof o === 'string' ? o : JSON.stringify(o); if (NET?.ws.readyState === 1) NET.ws.send(NET.host ? `${to}|${s}` : s); };
function lanLeave() { const n = NET; NET = null; try { n?.ws.close(); } catch { } LANP.hidden = true; if (S?.lan) S = null; title(); }
function lanEnd(why) { const n = NET; NET = null; try { n?.ws.close(); } catch { } LANP.hidden = true; if (S?.lan) S = null; title(); $('#saved').textContent = why; }
const free9 = r => EMPIRES.findIndex((_, i) => !r.men.some(m => m.emp === i));
function lanHear(d) {
  const N = NET; if (d[0] === '@') { const [w, i] = d.slice(1).split(' ');
    if (w === 'host') { N.host = true; N.room = { type: Pro.set.type, bots: 1, diff: Pro.set.diff ?? 1, men: [{ id: 0, n: nameL() || 'Host', emp: Pro.set.emp || 0, token: N.token }] }; lanPaint(); }
    else if (w === 'guest') { N.id = +i; lanSay(0, { k: 'hi', n: nameL(), emp: Pro.set.emp || 0, token: N.token }); lanPaint('Waiting for the host…'); }
    else if (w === 'left' && N.host) { const m = N.room.men.find(m => m.id === +i); if (!m) return; if (N.on) { m.id = -1; const t = S.teams[m.seat]; if (t && !t.out) { t.human = false; t.form = 'line'; } hint(`${m.n} left. His kingdom fights on without him`, 3); } else N.room.men = N.room.men.filter(q => q !== m); lanRoom(); }
    else if (w === 'over') lanEnd('The host closed the war.'); return; }
  if (N.host) { const i = d.indexOf('|'), id = +d.slice(0, i); let m; try { m = JSON.parse(d.slice(i + 1)); } catch { return; } return lanGuest(id, m); }
  if (d[0] === '~') { if (N.on && S?.lan) lanMerge(JSON.parse(d.slice(1))); return; } const m = JSON.parse(d);
  if (m.k === 'room') { N.room = m.room; N.me = m.me; if (!N.on) lanPaint(); } else if (m.k === 'full') lanEnd(m.why); else if (m.k === 'back') { Object.assign(N, { on: false, done: 0, out0: 0 }); $('#over').hidden = true; S = null; hideAll(); mode = 'lobby'; LANP.hidden = false; lanPaint('Back in the room…'); } else if (m.k === 'start') lanEnter(m.S, m.seat, m.room);
}
function lanGuest(id, m) { // the host hears one of the others
  const r = NET.room, w = r.men.find(q => q.id === id); if (m.k === 'hi') { const back = NET.on && r.men.find(q => q.id === -1 && q.token === m.token); if (back) { back.id = id; const t = S.teams[back.seat]; if (t && !t.out) { t.human = true; t.form = 'free'; } hint(`${back.n} is back`, 2.5); lanStartFor(back); lanRoom(); return; }
    if (NET.on) return lanSay(id, { k: 'full', why: 'This war has begun already. Join the next one.' }); if (r.men.length >= SEATS) return lanSay(id, { k: 'full', why: 'All four seats are taken.' }); const e = +m.emp | 0; r.men.push({ id, n: cleanN(m.n) || `Player ${r.men.length + 1}`, emp: e >= 0 && e < EMPIRES.length && !r.men.some(q => q.emp === e) ? e : free9(r), token: String(m.token).slice(0, 40) }); snd('order'); lanRoom(); return; }
  if (!w) return; if (m.k === 'me' && !NET.on) { if (m.n != null) w.n = cleanN(m.n) || w.n; const e = m.emp | 0; if (m.emp != null && e >= 0 && e < EMPIRES.length && !r.men.some(q => q !== w && q.emp === e)) w.emp = e; lanRoom(); }
  else if (m.k === 'i' && NET.on) { (w.q ||= []).push(m.i); const n = w.q.length - 11; if (n > 1) w.q.splice(0, n, foldI(w.q.slice(0, n))); }
}
function lanRoom() { const r = NET.room, pub = { type: r.type, bots: r.bots, diff: r.diff, men: r.men.map(m => ({ n: m.n, emp: m.emp, seat: m.seat, off: m.id < 0 })) }; r.men.forEach((m, i) => { if (m.id > 0) lanSay(m.id, { k: 'room', room: pub, me: i }); }); if (!NET.on) lanPaint(); }
function lanPaint(note) {
  const N = NET, r = N?.room, me = N?.host ? 0 : N?.me; if (note || !r) { LANP.innerHTML = `<div><h2>Play on this Wi-Fi</h2><p class="wait">${note || ''}</p><footer><button class="alt" data-l="leave">Back</button></footer></div>`; return; }
  const mine = r.men[me] || {}, url = lanUrls[0] || location.origin, seg = (k, l, v) => `<div class="seg">${l.map(([a, b]) => `<button data-l="${k}:${a}" aria-pressed="${v === a}">${b}</button>`).join('')}</div>`, room9 = SEATS - r.men.length;
  LANP.innerHTML = `<div><h2>Play on this Wi-Fi</h2>${N.host ? `<div class="ask"><canvas id="lanqr" width="132" height="132" aria-hidden="true"></canvas><p>Others join on the same Wi-Fi. They scan this, or open<b>${url}</b>${lanUrls.length > 1 ? `<small>or ${lanUrls.slice(1, 3).join(' or ')}</small>` : ''}</p></div>` : `<p class="wait">${r.men[0].n} is the host and starts the war.</p>`}
  <h3>Players</h3><ul>${r.men.map((m, i) => `<li><img src="${flagURL[m.emp]}" alt=""><b>${m.n}</b><small>${i ? '' : 'Host. '}${EMPIRES[m.emp].n}${i === me ? ', you' : ''}</small></li>`).join('')}</ul>
  <label>Your name<input id="lanname" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="${mine.n || ''}"></label>
  <h3>Your kingdom</h3><div class="kings">${EMPIRES.map((e, i) => { const o = r.men.findIndex(m => m.emp === i); return `<button data-l="emp:${i}" aria-pressed="${mine.emp === i}" ${o >= 0 && o !== me ? 'disabled' : ''}><img src="${flagURL[i]}" alt=""><b>${e.n}</b></button>`; }).join('')}</div>
  ${N.host ? `<h3>Map</h3>${seg('type', War.TYPES.map(t => [t.id, t.n]), r.type)}<h3>Computer rivals</h3>${seg('bots', [0, 1, 2, 3].filter(n => n <= room9).map(n => [n, n || 'None']), Math.min(r.bots, room9))}` : ''}
  <footer><button class="alt" data-l="leave">Leave</button>${N.host ? `<button class="go" data-l="go" ${r.men.length + Math.min(r.bots, room9) < 2 ? 'disabled' : ''}>${r.men.length > 1 ? `Start with ${r.men.length} players` : 'Start alone'}</button>` : ''}</footer></div>`;
  if (N.host) qr9($('#lanqr'), url); const inp = $('#lanname'); inp.onchange = () => setTimeout(() => { if (!NET || NET.on) return; const v = cleanN(inp.value); mem.set('si-name', v); if (N.host) { mine.n = v || 'Host'; lanRoom(); } else lanSay(0, { k: 'me', n: v }); });
}
LANP.onclick = e => { const b = e.target.closest('[data-l]'); if (!b || !NET) return; const [k, v] = b.dataset.l.split(':'), r = NET.room; if (k === 'leave') return lanLeave(); if (k === 'go') return lanGo(); snd('order'); if (k === 'emp') { Pro.set.emp = +v; Pro.set.cmd = +v * 2; if (NET.host) { r.men[0].emp = +v; lanRoom(); } else lanSay(0, { k: 'me', emp: +v }); } else if (NET.host) { if (k === 'type') r.type = v; if (k === 'bots') r.bots = +v; lanRoom(); } };

/* ---------- Setting out ---------- */
function lanGo() {
  const N = NET, r = N.room, men = r.men, n = men.length, bots = Math.min(r.bots, SEATS - n), w = War.create({ type: r.type, rivals: Math.max(1, n + bots - 1), diff: r.diff, emp: men[0].emp, cmd: men[0].emp * 2 }); w.lan = { host: 1 };
  const used = new Set(men.map(m => m.emp)), spare = EMPIRES.map((_, i) => i).filter(i => !used.has(i) && !men.some(m => EMPIRES[i].like === m.emp || EMPIRES[m.emp].like === i)); men.forEach((m, i) => m.seat = i);
  w.teams.forEach((t, i) => { if (t.wild) return; const m = men[i]; if (m) { Object.assign(t, { emp: m.emp, cmd: m.emp * 2, human: true, form: 'free', income: 1, nick: m.n }); } else if (used.has(t.emp) || men.some(q => EMPIRES[t.emp].like === q.emp)) { t.emp = spare.shift() ?? t.emp; t.cmd = t.emp * 2; } if (!m) used.add(t.emp); if (!m) { const k = spare.indexOf(t.emp); if (k >= 0) spare.splice(k, 1); } w.vil[i].n = EMPIRES[t.emp].city; });
  N.on = true; for (const m of men) if (m.id > 0) lanStartFor(m, w); LANP.hidden = true; enter(w); lanSeat(); snd('horn');
}
const packed = (s, k) => (k === 'foe' || k === 'px' || k === 'py' || k === 'pa' || k === 'sa' || k === 'bank' || k === 'lean' || k === 'sp0' || k === 'unseen' || k === 'line' || k === 'lan') ? undefined : slim(k, s);
const pack9 = o => JSON.stringify(o, function (k, v) { return packed(v, k); });
const lanStartFor = (m, w = S) => lanSay(m.id, `{"k":"start","seat":${m.seat},"room":${JSON.stringify({ men: NET.room.men.map(q => ({ n: q.n, emp: q.emp, seat: q.seat })) })},"S":${pack9({ ...w, ev: [], seen: {}, march: null, goal: -1, scouts: [] })}}`);
function lanEnter(s, seat, room) { NET.seat = seat; NET.on = true; NET.room = room; LANP.hidden = true; swapS(s, seat); s.lan = { host: 0 }; for (const u of s.units) { u.px = u.x; u.py = u.y; u.pa = u.a; } for (const q of s.ships) { q.px = q.x; q.py = q.y; q.pa = q.a; } enter(s); lanSeat(); snd('horn'); }
const lanSeat = () => { NET.acc = 0; NET.last = 0; teach = TIPS.length; hint(NET.host ? 'You are the host. Keep this window open' : 'You are in', 3); };

/* ---------- Seats: everyone is kingdom 0 on his own screen ---------- */
function swapS(s, c) {
  if (!c) return s; const P = t => t === c ? 0 : t === 0 ? c : t, own = (o, ...k) => { for (const q of k) if (typeof o[q] === 'number') o[q] = P(o[q]); }, two = o => { if (!o) return o; const r = {}; for (const k in o) r[P(+k)] = o[k]; return r; };
  if (s.teams) { const a = s.teams[0]; s.teams[0] = s.teams[c]; s.teams[c] = a; for (const t of s.teams) if (typeof t.join === 'number') t.join = P(t.join); } for (const u of s.units || []) own(u, 't', 'by'); for (const v of s.vil || []) own(v, 'o', 'c', 'home', 'po'); for (const k of s.camps || []) own(k, 'o'); for (const q of s.ships || []) own(q, 't', 'by');
  for (const k of ['shots', 'vol', 'rain', 'lanes']) for (const o of s[k] || []) own(o, 't'); if (s.dare) own(s.dare, 'by', 'who'); if (s.duel) { own(s.duel, 'a', 'b', 'win'); s.duel.at = two(s.duel.at); s.duel.f = two(s.duel.f); } own(s, 'winner', 'victor'); for (const e of s.ev || []) { own(e, 't', 'was', 'by', 'who'); if (e.e === 'ram') own(e, 'to'); if (e.c) own(e.c, 'who'); } return s;
}
/* ---------- What the host says is how it is ---------- */
const KEEPL = new Set(['units', 'ships', 'teams', 'vil', 'ev', 'map', 'march', 'goal', 'left', 'seen', 'scouts', 'lan', 'demo', 'seed', 'type', 'story']), LOOKS = new Set(['px', 'py', 'pa', 'gy', 'w', 'sa', 'bank', 'lean', 'sp0', 'foe', 'unseen', 'line', 'hw', 'fd', 'x', 'y', 'a', 'see']);
function onto(o, n, skip) { for (const k in o) if (!(k in n) && !skip?.has(k) && typeof o[k] !== 'object') delete o[k]; for (const k in n) if (!skip?.has(k)) o[k] = n[k]; }
function lanMerge(n) {
  swapS(n, NET.seat); const was = new Map(S.units.map(u => [u.id, u])), cap = n.teams[0].cap; S.units = n.units.map(m => { const o = was.get(m.id); if (!o) { m.px = m.x; m.py = m.y; m.pa = m.a; return m; } const me = m.id === cap, dx = m.x - o.x, dy = m.y - o.y, d = Math.hypot(dx, dy), k = d > (me ? 2.2 : 3) ? 1 : me ? d > .5 ? .16 : .05 : .34; onto(o, m, LOOKS); o.x += dx * k; o.y += dy * k; if (k === 1) { o.px = o.x; o.py = o.y; } if (!me || d > 2.2) o.a += Math.atan2(Math.sin(m.a - o.a), Math.cos(m.a - o.a)) * (k === 1 ? 1 : .4); return o; });
  const old = new Map(S.ships.map(s => [s.id, s])); S.ships = n.ships.map(m => { const o = old.get(m.id); if (!o) { m.px = m.x; m.py = m.y; m.pa = m.a; return m; } const dx = m.x - o.x, dy = m.y - o.y, k = Math.hypot(dx, dy) > 5 ? 1 : .3; onto(o, m, LOOKS); o.x += dx * k; o.y += dy * k; o.a += Math.atan2(Math.sin(m.a - o.a), Math.cos(m.a - o.a)) * k; if (k === 1) { o.px = o.x; o.py = o.y; o.pa = o.a; } return o; });
  n.teams.forEach((m, i) => { const o = S.teams[i], keep = i ? null : { stance: o.stance, af: o.af, mark: o.mark, manual: o.manual }; onto(o, m); if (keep && NET.wait > 0) o.stance = keep.stance; if (keep) { o.af = keep.af; o.mark = keep.mark; o.manual = keep.manual; } }); n.vil.forEach((m, i) => onto(S.vil[i], m)); for (const k in n) if (!KEEPL.has(k)) S[k] = n[k]; War.works(S);
  if (n.ev.length) { const e0 = S.ev; S.ev = n.ev; if (mode === 'play' || mode === 'pause') events(); S.ev = e0; }
}

/* ---------- Every frame ---------- */
const foldI = l => { const o = { ...l[l.length - 1], cmds: [] }; for (const i of l) { if (i.cmds) o.cmds.push(...i.cmds); if (i.hit) o.hit = i.hit; if (i.stance != null) o.stance = i.stance; if (i.duel) for (const k in i.duel) if (i.duel[k]) (o.duel ||= {})[k] = i.duel[k]; } return o; };
const HOMEC = new Set(['march', 'command']); // where his own leader walks is each player's own business: the host only hears the steps
const swapC = (c, s) => c.who == null || !s ? c : { ...c, who: c.who === s ? 0 : c.who === 0 ? s : c.who };
const idle9 = { x: 0, y: 0, hit: 0, stance: null, cmds: [] };
function lanTick() {
  const N = NET, playing = mode === 'play' && War.capOf(S, 0), mine = playing ? intent() : { ...idle9, cmds: cmds.splice(0), hold: 1 };
  if (N.host) { const say = [mine]; for (const m of N.room.men) { if (!m.seat) continue; const q = m.q || []; let i; if (q.length > 5) { i = foldI(q); m.q = []; } else i = q.shift(); if (i) m.lastI = { ...i, cmds: [], hit: 0, stance: null, duel: i.duel ? { g: i.duel.g, back: i.duel.back } : null }; say[m.seat] = m.id < 0 ? undefined : i || m.lastI || idle9; }
    War.step(S, say); (N.ev ||= []).push(...S.ev); if (mode === 'play') events(); if (++N.n % TICKS === 0 && N.room.men.some(m => m.id > 0)) { const { map, seen, scouts, march, goal, left, lan, ...w } = S; lanSay('*', '~' + pack9({ ...w, ev: N.ev })); N.ev = []; } else if (N.ev.length > 400) N.ev.length = 0; }
  else { if (mine.stance != null) N.wait = 8; else if (N.wait > 0) N.wait--; const cs = mine.cmds || [], out = cs.filter(c => !HOMEC.has(c.c)).map(c => swapC(c, N.seat)); if (cs.some(c => c.c === 'march' && c.all)) out.push({ c: 'reinforce' }); War.step(S, [mine]); const loc = S.ev.filter(e => e.t === 0 && (['arrived', 'contact', 'taken over', 'rallying'].includes(e.e) || (e.e === 'ok' || e.e === 'no') && HOMEC.has(e.c?.c))), s = S.lan.sent || mine; S.ev = loc; if (loc.length && mode === 'play') events(); S.ev = []; const { cmds: _, hold, ...i } = s; if (out.length) i.cmds = out; for (const k in i) if (typeof i[k] === 'number' && !Number.isInteger(i[k])) i[k] = Math.round(i[k] * 1000) / 1000; lanSay(0, { k: 'i', i }); }
}
function lanFrame(t) {
  if (!NET) return; if (mode === 'play') pace(t - last); const dt = Math.min(.25, (t - last) / 1000 || 0); last = t; pad = gamepad(); lanRun(dt); if (!S?.lan) return; if ((beat += dt) > .1) { beat = 0; const c = War.capOf(S, 0); music(!!S.duel || !!c && S.units.some(u => War.foe(S, u.t, 0) && Math.abs(u.x - c.x) < 11 && Math.abs(u.y - c.y) < 11 && !over), !over && c && c.v > 1 ? War.crewed(S, 0).length + 1 : 0, over); }
  if (mode === 'study') return; draw(NET.acc / War.DT, Math.min(.1, dt)); if (mode === 'play' && (ui += dt) > .1) { ui = 0; hud(); }
}
function lanRun(dt) { NET.acc = Math.min(NET.acc + dt, .4); while (NET && S?.lan && NET.acc >= War.DT) { NET.acc -= War.DT; if (S.winner < 0) lanTick(); else if (!NET.done) { if (NET.host) { const { map, seen, scouts, march, goal, left, lan, ...w } = S; lanSay('*', '~' + pack9({ ...w, ev: NET.ev || [] })); } lanDone(); } if (NET && !NET.out0 && S.teams[0].out && S.winner < 0) lanFell(); } }
/* When the host looks at another window the browser stops drawing. The war goes on from a small clock of its own. */
{ let w = null; const go = () => { try { w ||= new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); w.onmessage = () => { if (NET?.on && S?.lan && document.hidden) { const t = performance.now(); lanRun(Math.min(.25, (t - (NET.bg || t)) / 1000)); NET.bg = t; last = t; } else if (NET) NET.bg = performance.now(); }; } catch { } }; document.addEventListener('visibilitychange', () => { if (NET?.host) go(); }); }
const whoL = t => S.teams[t]?.nick || cmdr(t);
function lanFell() { NET.out0 = 1; snd('lose'); mode = 'end'; panel('Your leader has fallen', `${S.teams.length > 3 ? 'The others fight on.' : ''} You can watch from the map.`, { next: ['Watch the war', () => { mode = 'play'; $('#over').hidden = true; wideView(true); }], more: ['Leave', lanLeave] }); }
function lanDone() { NET.done = 1; const w = S.winner, win = w === 0 || !War.foe(S, w, 0) && !S.teams[0].out; mode = 'end'; snd(win ? 'win' : 'lose'); const m = Math.floor(S.time / 60); panel(win ? 'The land is yours' : `${whoL(w)} wins`, `${m} minute${m === 1 ? '' : 's'}, ${S.teams[0].kills} defeated by you.`, { rows: S.teams.map((t, i) => t.wild ? null : [whoL(i), `${t.taken} taken, ${t.kills} defeated`]).filter(Boolean), next: NET.host ? ['Back to the room', lanAgain] : ['Wait for the host', () => { $('#over').hidden = true; }], more: ['Leave', lanLeave] }); }
function lanAgain() { const N = NET, r = N.room; r.men = r.men.filter(m => m.id >= 0); r.men.forEach(m => { delete m.q; delete m.lastI; }); Object.assign(N, { on: false, done: 0, out0: 0, ev: [], n: 0 }); $('#over').hidden = true; S = null; hideAll(); mode = 'lobby'; LANP.hidden = false; lanSay('*', { k: 'back' }); lanRoom(); }

/* ---------- The square to scan: a QR code, versions 1 to 5, low correction ---------- */
function qrBits(text) {
  const d = new TextEncoder().encode(text), T9 = [[19, 7], [34, 10], [55, 15], [80, 20], [108, 26]], v = T9.findIndex(([c]) => d.length + 2 <= c); if (v < 0) return null; const [cap9, ecn] = T9[v], n = 21 + v * 4, b = []; const add = (x, l) => { for (let i = l - 1; i >= 0; i--) b.push(x >> i & 1); }; add(4, 4); add(d.length, 8); for (const x of d) add(x, 8); add(0, Math.min(4, cap9 * 8 - b.length)); while (b.length % 8) b.push(0); const cw = []; for (let i = 0; i < b.length; i += 8) cw.push(parseInt(b.slice(i, i + 8).join(''), 2)); for (let i = 0; cw.length < cap9; i++) cw.push(i % 2 ? 17 : 236);
  const ex = [], lg = []; for (let i = 0, x = 1; i < 255; i++) { ex[i] = x; lg[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); } const mul = (a, c) => a && c ? ex[(lg[a] + lg[c]) % 255] : 0; let g = [1]; for (let i = 0; i < ecn; i++) { const h = [...g, 0]; g.forEach((c, j) => h[j + 1] ^= mul(c, ex[i])); g = h; } const r = [...cw, ...Array(ecn).fill(0)]; for (let i = 0; i < cw.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => r[i + j] ^= mul(c, f)); } const all = [...cw, ...r.slice(cw.length)];
  const M9 = Array.from({ length: n }, () => Array(n).fill(null)), put9 = (x, y, k) => { if (x >= 0 && y >= 0 && x < n && y < n) M9[y][x] = k ? 1 : 0; }; for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) put9(ox + x, oy + y, x >= 0 && y >= 0 && x < 7 && y < 7 && (x % 6 === 0 || y % 6 === 0 || x > 1 && x < 5 && y > 1 && y < 5)); if (v) { const c = n - 7; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) put9(c + x, c + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); } for (let i = 8; i < n - 8; i++) M9[6][i] = M9[i][6] = 1 - i % 2; M9[n - 8][8] = 1;
  const F9 = 0b111011111000100; /* low correction, mask 0 */ for (let i = 0; i < 15; i++) { const k = F9 >> i & 1; i < 6 ? M9[i][8] = k : i < 8 ? M9[i + 1][8] = k : M9[n - 15 + i][8] = k; i < 8 ? M9[8][n - 1 - i] = k : i < 9 ? M9[8][7] = k : M9[8][14 - i] = k; } let i = 0; for (let x = n - 1, up = 1; x > 0; x -= 2, up ^= 1) { if (x === 6) x--; for (let q = 0; q < n; q++) { const y = up ? n - 1 - q : q; for (const X of [x, x - 1]) if (M9[y][X] === null) { const k = i < all.length * 8 ? all[i >> 3] >> 7 - i % 8 & 1 : 0; i++; M9[y][X] = k ^ ((X + y) % 2 === 0 ? 1 : 0); } } } return M9;
}
function qr9(cv9, text) { const m = qrBits(text), c = cv9.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv9.width, cv9.height); if (!m) return; const k = Math.floor(cv9.width / (m.length + 8)), o = Math.floor((cv9.width - k * m.length) / 2); c.fillStyle = '#000'; m.forEach((r, y) => r.forEach((v, x) => { if (v) c.fillRect(o + x * k, o + y * k, k, k); })); }
