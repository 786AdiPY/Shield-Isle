/* Shield Isles: screens, panels, camera and drawing. Rules live in sim/, models in art.js, saving in storage.js, controls in input.js. */
let mode = 'title', bits = [], bodies = [], shake = 0, clock = 0, fall = 0, over = false;

let campM = null, campKey = ''; const campMat = mat;
function campsite() { const key = S.camps.map(c => [c.i, c.x.toFixed(1), c.y.toFixed(1)]).join('|'); if (key === campKey && campM?.parent === isle) return; campKey = key; if (campM) { campM.parent?.remove(campM); campM.geometry.dispose(); campM = null; } if (S.camps.length) { campM = new THREE.Mesh(build(S.camps.flatMap(c => shift(camp(hex(c.o)), c.x, c.y))), campMat); campM.castShadow = campM.receiveShadow = true; isle.add(campM); } gl.shadowMap.needsUpdate = true; }
function drawMap() {
  const c = $('#map').getContext('2d'), k = 208 / Math.SQRT2 / W; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 208, 208); c.translate(104, 104); c.rotate(YAW); c.scale(k * .96, k * .96); c.translate(-W / 2, -W / 2); c.fillStyle = '#17233f'; c.fillRect(-2, -2, W + 4, W + 4); c.imageSmoothingEnabled = false; c.drawImage(mini, 0, 0, W, W);
  for (const v of S.vil) { const s = v.home >= 0 ? 8 : 6; c.fillStyle = v.alarm > 0 && clock % .6 < .3 ? '#fff' : '#17233f'; c.fillRect(v.x - s / 2 - 1.3, v.y - s / 2 - 1.3, s + 2.6, s + 2.6); c.fillStyle = hex(v.o); c.fillRect(v.x - s / 2, v.y - s / 2, s, s); }
  for (const k of S.camps) { c.fillStyle = '#17233f'; c.beginPath(); c.arc(k.x, k.y, 3.6, 0, 7); c.fill(); c.fillStyle = hex(k.o); c.beginPath(); c.arc(k.x, k.y, 2.4, 0, 7); c.fill(); }
  if (!over) { const m = War.capOf(S, 0); if (m) { c.fillStyle = '#ffffff66'; c.beginPath(); c.moveTo(m.x, m.y); c.arc(m.x, m.y, 15, view.yaw - .5, view.yaw + .5); c.fill(); } }
  for (const u of S.units) if (u.g < 0 || u.g < 100 && S.vil[u.g].o !== u.t) { const q = u.k === 3 ? 4 : 1.8; if (u.k === 3) { c.fillStyle = '#fff'; c.beginPath(); c.arc(u.x, u.y, 3.4, 0, 7); c.fill(); } c.fillStyle = hex(u.t); if (u.k === 3) { c.beginPath(); c.arc(u.x, u.y, 2.3, 0, 7); c.fill(); } else c.fillRect(u.x - q / 2, u.y - q / 2, q, q); }
}

/* ---------- Events and drawing ---------- */
const near = e => Math.abs(e.x - look.x) + Math.abs(e.y - look.z) < 44;
const burst = (x, y, c, n, up = 3, h = .8) => { for (let i = 0; i < n && bits.length < 240; i++) bits.push({ x, y: h, z: y, vx: (Math.random() - .5) * 5, vz: (Math.random() - .5) * 5, vy: Math.random() * up + 1, c, l: .6 + Math.random() * .4, s: .5 + Math.random() * .8 }); };
const DUST = new THREE.Color('#a8815c').convertSRGBToLinear();
function events() {
  const me = !S.demo;
  for (const e of S.ev) {
    if (e.e === 'hit') { if (near(e)) { burst(e.x, e.y, WHITE, 2); if (me) snd('hit'); } } else if (e.e === 'block') { if (near(e)) { burst(e.x, e.y, teamCol[2], 2, 2, 1); if (me) snd('block'); } }
    else if (e.e === 'boom') { if (near(e)) { burst(e.x, e.y, DUST, 14, 6, .2); if (me) { snd('boom'); shake = Math.max(shake, .22); } } }
    else if (e.e === 'fling' || e.e === 'slam') { if (near(e)) { if (e.e === 'slam') burst(e.x, e.y, DUST, 6, 4, .2); if (me) snd(e.e); } }
    else if (e.e === 'breach') { villages(); burst(e.x, e.y, DUST, 30, 8, 1); if (me && e.t === 0) hint(S.vil[e.v].w ? 'Walls cracked, one level down' : 'The walls are down!', 2); }
    else if (e.e === 'die') { if (near(e)) { if (e.k !== 4) bodies.push({ ...e, l: 0 }); burst(e.x, e.y, e.k === 4 ? DUST : teamCol[colOf(e.t)], e.k > 2 ? 18 : 6, 5); if (me) snd('die'); } if (me && e.k === 3) { if (e.t === 0) { shake = .5; fall = .9; } else if (e.by === 0) { Pro.gems++; hint(`You beat the ${TEAM[e.t].n} captain. +1 gem`, 3); } } }
    else if (e.e === 'shot') { if (me && near(e)) snd('shot'); }
    else if (e.e === 'taken') { villages(); burst(e.x, e.y, teamCol[colOf(e.t)], 26, 7, 2); if (me) { const n = S.vil[e.v].n; if (e.t === 0) { snd('flag'); shut = -1; if (!S.ev.some(x => x.e === 'report')) hint(`${n} is yours. Leave some guards here.`, 3); } else if (e.was === 0) { snd('lost'); hint(`The ${TEAM[e.t].n} took ${n}`, 3); } } }
    else if (e.e === 'up') { villages(); if (e.t === 0 && me) snd('flag'); } else if (!me) continue;
    else if (e.e === 'alarm' && e.t === 0) { snd('lost'); hint(`${S.vil[e.v].n} is under attack`, 3); }
    else if (e.e === 'no' && e.t === 0) hint(e.no, 1.8); else if (e.e === 'ok' && e.t === 0 && !['up', 'launch', 'command', 'camp', 'campat'].includes(e.c.c)) { snd('buy'); if (e.c.c === 'train') Pro.did = 1; if (e.c.c === 'send') Pro.sent = 1; if (e.c.c === 'atk') hint('Sharper blades for everyone', 1.5); if (e.c.c === 'arm') hint('Thicker armor for everyone', 1.5); }
    else if (e.e === 'launch') { snd('horn'); open = -1; far.x = War.capOf(S, 0).x; far.z = War.capOf(S, 0).y; hint(`${e.n} troops march on ${S.vil[e.v].n}`, 2.5); $('#lead').textContent = 'Take command now'; }
    else if (e.e === 'battle') { $('#tomap').textContent = 'Retreat'; snd('horn'); const v = S.vil[e.v], c = War.capOf(S, 0); if (c) view.face = Math.atan2(v.y - c.y, v.x - c.x); }
    else if (e.e === 'report') report(e);
    else if (e.e === 'arrived' || e.e === 'contact') { { wideView(false); open = -1; snd('horn'); hint(e.e === 'contact' ? 'Enemies ahead! You have command.' : `${S.vil[e.v].n} lies ahead. Lead the assault!`, 3); } }
    else if (e.e === 'camp' && e.t === 0) { snd('order'); if (over) hint(`${e.n} troops walk to ${War.post(S, e.v)?.n || 'camp'}`, 2); else { hint(`${e.n} dug in here. Walk on, they hold this ground.`, 2.5); } }
    else if (e.e === 'scouted') { snd('buy'); hint(`Scout report from ${S.vil[e.v].n} is in`, 2.5); }
    else if (e.e === 'out') { Pro.gems++; snd('win'); hint(`The ${TEAM[e.t].n} are out of the war. +1 gem`, 3.5); }
    else if (e.e === 'order' && e.t === 0) snd(e.s === 2 ? 'horn' : 'order');
  }
}
const STEPS = [1.8, 1.45, 1.15, .9, .72]; let q = Math.min(4, mem.get('si-q', 1)), slow = 0, sample = 0, took = 0, wpx = 1, hpx = 1; // resolution follows the phone
function pace(ms) { if (ms > 120) return; took += ms; if (++sample < 50) return; const a = took / sample; sample = took = 0; slow = a > 21 ? slow + 1 : 0; if (slow > 1 && q < 4) { q++; slow = 0; mem.set('si-q', q); size(); } }
function size() { wpx = $('#gl').clientWidth || innerWidth || 390; hpx = $('#gl').clientHeight || innerHeight || 700; gl.setPixelRatio(Math.min(devicePixelRatio || 1, STEPS[q])); gl.setSize(wpx, hpx, false); cam.aspect = wpx / hpx; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size(); $('#gl').addEventListener('webglcontextlost', e => e.preventDefault()); $('#gl').addEventListener('webglcontextrestored', () => gl.shadowMap.needsUpdate = true);
const far = { x: W / 2, z: W / 2, d: 120 }; let dist = 60, turnBy = () => 0;
function draw(al, dt) {
  clock += dt; for (const m of live.children) m.count = 0; const wide = over || view.mix > .3 ? 999 : 64;
  for (const u of S.units) {
    const x = u.px + (u.x - u.px) * al, z = u.py + (u.y - u.py) * al; if (Math.abs(x - look.x) > wide || Math.abs(z - look.z) > wide) continue; const st = War.stance(S, u), run = Math.min(1, Math.hypot(u.x - u.px, u.y - u.py) * 30 / 3.5);
    u.w = (u.w || u.id) + dt * (u.k === 5 ? 7 : u.k === 4 ? 5 : 13) * run; if (u.k === 4) { catapult(colOf(u.t), x, z, u.pa + Math.atan2(Math.sin(u.a - u.pa), Math.cos(u.a - u.pa)) * al, { walk: u.w, run, cd: u.cd, flash: u.hurt < .09 }); continue; } soldier(u.k, colOf(u.t), x, z, u.pa + Math.atan2(Math.sin(u.a - u.pa), Math.cos(u.a - u.pa)) * al, { walk: u.w, run, sw: u.sw, flash: u.hurt < .09, brace: st === 1 });
  }
  for (const s of S.scouts || []) soldier(4, 0, s.px + (s.x - s.px) * al, s.py + (s.y - s.py) * al, s.a, { walk: clock * 20, run: 1, sw: 0 });
  for (const d of bodies) { d.l += dt; const f = Math.min(1, d.l * 3), fl = Math.min(d.l, .35) * 4; soldier(d.k, colOf(d.t), d.x + d.fx * fl, d.y + d.fy * fl, d.a, { walk: 0, run: 0, sw: 0, rx: -f * 1.5, y: .15 + Math.sin(f * Math.PI) * .7 - Math.max(0, d.l - 1.2) * .8 }); } bodies = bodies.filter(d => d.l < 2);
  for (const s of S.shots) { if (s.k === 4) { B.makeTranslation(s.x + (s.gx - s.x) * s.p, Math.sin(s.p * Math.PI) * (3 + s.life * 1.6) + 1.8 * (1 - s.p), s.y + (s.gy - s.y) * s.p); B.scale(V.setScalar(1.25)); put(STONE, B, WHITE); continue; } const h = Math.sin(s.p * Math.PI) * (1.2 + s.life * 1.6) + 1, x = s.x + (s.gx - s.x) * s.p, z = s.y + (s.gy - s.y) * s.p; A.compose(V.set(x, h, z), Q.setFromEuler(E.set(-Math.cos(s.p * Math.PI) * .7, Math.atan2(s.gx - s.x, s.gy - s.y), 0, 'YXZ')), V2.setScalar(s.k === 2 ? .7 : 1)); E.order = 'XYZ'; put(JAV, A, WHITE); }
  for (const b of bits) { b.l -= dt; b.vy -= 14 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(.06, b.y + b.vy * dt); A.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.l * 5, b.l * 7, 0)), V2.setScalar(b.s * Math.min(1, b.l * 3))); put(BIT, A, b.c); } bits = bits.filter(b => b.l > 0);
  for (const m of live.children) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  S.vil.forEach((v, i) => { const m = vilM[i]; m.arc.material.color.copy(teamCol[colOf(v.c)]); m.arc.geometry.setDrawRange(0, Math.round(v.p * 64) * 6); });
  const me = S.units.find(u => u.id === S.teams[0].cap); ring.visible = !!me && mode !== 'title'; if (me) ring.position.set(me.px + (me.x - me.px) * al, .09, me.py + (me.y - me.py) * al); shake = Math.max(0, shake - dt);
  camera(me, al, dt); over || view.mix > .6 && mode !== 'title' ? bake(W / 2, W / 2, 62) : bake(look.x, look.z, 40); meadow(look.x, look.z, mode === 'title' || view.mix < .55); gl.render(scene, cam); if (mode !== 'title') place();
}

/* ---------- Labels on villages ---------- */
const tags = new Map(); let list = [];
function labels() {
  list = S.vil.map(v => { const g = S.units.filter(u => u.g === v.i && u.t === v.o).length, p = v.q.length && v.o === 0 ? `<i style="--p:${Math.round(v.pr * 100)}%"></i>` : ''; return ['v' + v.i, v.x + 2.6, v.y + 2.6 + 1.4, `<div style="--c:${hex(v.o)}" class="${v.o === 0 && v.alarm > 0 ? 'hot' : ''}"><b>${v.o === 0 || War.known(S, v.i) ? g : '?'}</b>${v.n}${p}</div>`, [v.x, v.y, 6.2]]; });
  for (const c of S.camps) list.push(['c' + c.i, c.x + 2.2, c.y + 3.4, `<div style="--c:${hex(c.o)}"><b>${War.at(S, c.o, c.i).length}</b>${c.n}</div>`, [c.x, c.y, 2.8]]); for (const [k, e] of tags) if (k[0] === 'c' && !S.camps.some(c => 'c' + c.i === k)) { e.remove(); tags.delete(k); } campsite();
  if (over) { const me = S.units.find(u => u.id === S.teams[0].cap); if (me) list.push(['me', me.x - 2.6, me.y - 2.6, `<div style="--c:#fff"><b style="color:#17233f">${War.squad(S, 0).length}</b>You</div>`]); } else if (tags.has('me')) { tags.get('me').remove(); tags.delete('me'); }
  for (const l of list) { let e = tags.get(l[0]); if (!e) { e = document.createElement('div'); e.className = 'tag'; $('#tags').append(e); tags.set(l[0], e); } if (e.h !== l[3]) { e.h = l[3]; e.innerHTML = l[3]; } }
}
function place() { for (const l of list) { const e = tags.get(l[0]); if (!e) continue; const f = !over && l[4], dd = f ? Math.hypot(l[4][0] - look.x, l[4][1] - look.z) : 0; f ? V.set(l[4][0], l[4][2], l[4][1]) : V.set(l[1], .2, l[2]); V.project(cam); const x = (V.x + 1) / 2 * wpx, y = (1 - V.y) / 2 * hpx, off = V.z > 1 || dd > 36 || x < -70 || y < -30 || x > wpx + 70 || y > hpx + 30; e.style.display = off ? 'none' : ''; if (!off) e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; } }

/* ---------- Controls ---------- */
let cmds = [], wantS = null, joy = { x: 0, y: 0 }, keys = {}, hintT = 0, open = -1, shut = -1, tab = 0, cardH = '', wasNear = -1;
function hint(t, s = 2.5) { $('#hint').textContent = t; $('#hint').hidden = false; hintT = s; }
const ORD = [['wall', 'Wall', 1], ['volley', 'Throw', 3], ['line', 'Line', 0], ['charge', 'Charge', 2]];
ICON.tent = '<path d="M16 5l13 21H3z" fill="currentColor"/><path d="M16 13l6 13H10z" fill="#17233f"/>';
$('#orders').innerHTML = ORD.map(([i, n, s]) => `<button id="o${s}">${svg(i)}${n}<em></em></button>`).join('');
const press = (el, f) => { el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(e); }); el.addEventListener('click', e => { if (!e.detail) f(e); }); };
$('#orders').insertAdjacentHTML('beforeend', `<button id="ocamp">${svg('tent')}<span>Camp here</span></button>`); press($('#ocamp'), () => cmds.push({ c: 'camp' }));
ORD.forEach(([, , s]) => press($('#o' + s), () => wantS = s));
const atOpen = () => War.post(S, open); let cardPx = 0, spotFrom = -1;
/* The village card: train and station here, or charge a village that isn't yours */
const buyB = (a, ic, n, add, cost, ok) => `<button class="buy ${ok ? '' : 'off'}" data-a="${a}">${svg(ic)}${add ? `<u>${add}</u>` : ''}<span>${n}</span><small>${cost ? COIN + cost : 'Top level'}</small></button>`, act = (a, t, ok, soft) => `<button class="act ${ok ? soft ? 'soft' : '' : 'off'}" data-a="${a}">${t}</button>`;
/* Command panel for a settlement that isn't yours, on the strategic map */
let sel = {}, side = 2, planV = -1, planAt = 0, plans = [];
const WAYS = ['From top left', 'From top right', 'From bottom left', 'From bottom right'], SPIN = [135, 225, 45, -45], DEF = ['Open', 'Fenced', 'Walled', 'Fortified'];
const garrisons = v => [...War.owns(S, 0), ...S.camps.filter(c => c.o === 0)].map(w => ({ w, n: War.at(S, 0, w.i).length, d: Math.round(Math.hypot(w.x - v.x, w.y - v.y) / 2) })).filter(g => g.n).sort((a, b) => a.d - b.d).slice(0, 4);
function planFor(v) { if (planV !== v.i) { planV = v.i; planAt = 0; const g = garrisons(v); sel = {}; let left = War.SQUAD - War.squad(S, 0).length; g.forEach(({ w, n }) => { const k = Math.min(left, Math.max(0, n - 2)); sel[w.i] = k; left -= k; }); } if (S.time - planAt > 1.5 || !planAt || S.time < planAt) { planAt = S.time; plans = War.plan(S, v.i); const ok = plans.filter(p => p.ok).sort((a, b) => a.tiles - b.tiles); if (!plans[side]?.ok || planSide !== v.i) { side = ok[0]?.side ?? 0; planSide = v.i; } } }
let planSide = -1;
function commandHTML(v) {
  planFor(v); const seen = War.known(S, v.i), foes = War.defenders(S, v), n = foes.length, wild = S.teams[v.o].wild, low = Math.max(1, Math.floor(n * .6)), sq = War.squad(S, 0).length, gs = garrisons(v), p = plans[side]; let tot = sq; for (const g of gs) tot += Math.min(g.n, sel[g.w.i] || 0);
  const on = S.scouts.some(s => s.v === v.i), mix = [0, 1, 2, 3, 4, 5].map(k => foes.filter(u => u.k === k).length), full = War.SQUAD;
  return `<header><h2>${v.n}<small>${wild ? 'Free village' : `Settlement of the ${TEAM[v.o].n}`}</small></h2><button class="x" data-a="close" aria-label="Close">×</button></header>
  <dl><dt>Intelligence</dt><dd>${seen ? 'Scouted' : 'Discovered'}</dd><dt>Enemy strength</dt><dd>${seen ? `${n} troops</dd><dt>Their mix</dt><dd>${mix.map((m, k) => m ? `${m} ${['sword', 'spear', 'bow', 'captain', 'catapult', 'giant'][k]}` : '').filter(Boolean).join(', ') || 'None'}` : `about ${low} to ${low + 6}`}</dd><dt>Defences</dt><dd>${DEF[v.w]}</dd><dt>Access</dt><dd>${p?.ok ? `Land route, ${p.tiles} tiles` : 'Blocked'}</dd></dl>
  ${seen ? '' : act('scout', on ? 'Scout is on the way' : `Send a scout ${COIN} 10`, !on && S.teams[0].gold >= 10, 1)}
  <h3>Attacking force</h3><dl><dt>Available troops</dt><dd>${sq + gs.reduce((a, g) => a + g.n, 0)} soldiers</dd><dt>Selected</dt><dd>${Math.min(full, tot)} soldiers${tot >= full ? ', the most one captain can lead' : ''}</dd></dl><div class="pick"><span>With your captain</span><b>${sq}</b></div>${gs.map(({ w, n, d }) => `<div class="pick"><span>${w.n} <small>${d} tiles away</small></span><button data-a="sel:${w.i}:-1" aria-label="Fewer">−</button><b>${Math.min(n, sel[w.i] || 0)}/${n}</b><button data-a="sel:${w.i}:1" aria-label="More">+</button></div>`).join('')}
  <h3>Approach</h3><div class="ways">${plans.map(p => `<button data-a="side:${p.side}" aria-label="${WAYS[p.side]}" aria-pressed="${p.side === side}" class="${p.ok ? '' : 'off'}"><svg viewBox="0 0 24 24" style="rotate:${SPIN[p.side]}deg"><path d="M12 2l8 10h-5v10H9V12H4z" fill="currentColor"/></svg>${p.ok ? p.forest ? 'Forest' : 'Open' : 'Blocked'}</button>`).join('')}</div>
  <button class="go" data-a="launch" ${tot && p?.ok ? '' : 'disabled'}>${tot ? `Launch attack with ${Math.min(full, tot)}` : 'Train troops first'}</button>`;
}
function cardHTML(v) {
  if (over && v.o !== 0) return commandHTML(v);
  if (v.camp) { const n = War.at(S, 0, v.i).length, q = War.squad(S, 0).length, big = [[4, 'catapult'], [5, 'giant']].map(([k, w]) => { const m = S.units.filter(u => u.g === v.i && u.k === k).length; return m ? `, ${m} ${w}${m > 1 ? 's' : ''}` : ''; }).join(''); return `<header><h2>${v.n}<small>${n} dug in${big}. They hold this ground.</small></h2><button class="x" data-a="close" aria-label="Close">×</button></header><div class="g3">${act('take', over ? 'Call to captain' : 'Take all', n && q < War.SQUAD)}${act('send:99', over ? 'Send all here' : 'Station all', q, 1)}${over ? act('spot', 'Move camp', n, 1) : act('half', 'Take half', n > 1 && q < War.SQUAD, 1)}</div>`; }
  const tm = S.teams[0], mine = v.o === 0, here = War.at(S, 0, v.i).length, sq = War.squad(S, 0).length, X = '<button class="x" data-a="close" aria-label="Close">×</button>';
  if (!mine) { const foe = S.units.filter(u => u.t !== 0 && Math.hypot(u.x - v.x, u.y - v.y) < 8).length; return `<header><h2>${v.n}<small>${S.teams[v.o].wild ? 'Free village' : TEAM[v.o].n}, ${foe} defending${here ? `, ${here} of yours charging` : ''}</small></h2>${X}</header><div class="g3">${act('send:5', 'Send 5 to charge', sq)}${act('send:99', `Send all ${sq}`, sq)}${act('take', 'Call back', here, 1)}</div>`; }
  const g = tm.gold, room = War.room(v), left = War.total(S, 0) - War.men(S, 0).length - War.queued(S, 0), free = Math.min(left, room - here - v.q.length), T2 = `<button data-a="tab">${tab ? 'Troops' : 'Upgrades'}</button>`;
  const head = `<header><h2>${v.n}, level ${War.lv(v)}<small>${here}/${room} stationed${v.q.length ? `, ${v.q.length} training` : ''}</small></h2>${T2}${X}</header>`;
  if (tab) { const B = (w, ic, n) => buyB('up:' + w, ic, n, v[w] < 3 ? 'Lv ' + (v[w] + 1) : '', v[w] < 3 ? War.upCost(v, w) : 0, v[w] < 3 && g >= War.upCost(v, w)), F = (w, n) => buyB(w, w, n, tm[w] < 4 ? 'Lv ' + (tm[w] + 1) : '', tm[w] < 4 ? War.forge(tm[w]) : 0, tm[w] < 4 && g >= War.forge(tm[w])); return head + `<div class="g5">${B('f', 'farm', 'Farm')}${B('b', 'hold2', 'Barracks')}${B('w', 'wall2', 'Walls')}${F('atk', 'Blades')}${F('arm', 'Armor')}</div><p class="note">Farm: more coins. Barracks: more room, faster training. Walls: tougher guards. Blades and armor: whole army.</p>`; }
  const T6 = [['sword', 'Sword', '+1', 12, 0], ['spear', 'Spear', '+1', 16, 1], ['bow', 'Bow', '+1', 20, 2], ['squad', 'Squad', '+5', 60, 9], ['cat', 'Catapult', '+1', 60, 4], ['giant', 'Giant', '+1', 90, 5]];
  return head + `<div class="g6">${T6.map(([i, n, p, c, k]) => { const K = War.KIND[k], full = K?.max <= War.heavy(S, 0, k), low = K?.need > v.b; return `<button class="buy side ${g >= c && free >= (k === 9 ? 5 : 1) && !full && !low ? '' : 'off'}" data-a="train:${k}">${svg(i)}<span>${n}<small>${full ? 'Max ' + K.max : low ? 'Barracks ' + K.need : COIN + c}</small></span><u>${p}</u></button>`; }).join('')}</div><div class="${over ? 'g4 four' : 'g3'}">${act('take', over ? 'Call to captain' : 'Take all', here && sq < War.SQUAD)}${act('send:3', over ? 'Send 3 here' : 'Station 3', sq && here < room, 1)}${act('send:99', over ? 'Send all here' : 'Station all', sq && here < room, 1)}${over ? act('spot', 'Camp on map', here, 1) : ''}</div>`;
}
ICON.cat = '<path d="M4 22h24v4H4z" fill="#8a5532"/><path d="M17 22l3-11 3 11z" fill="#a9683a"/><path d="M20 12L6 6" stroke="#c98e58" stroke-width="3.500"/><circle cx="5" cy="6" r="4" fill="#62728c"/><circle cx="9" cy="27" r="4" fill="#3a2c33"/><circle cx="23" cy="27" r="4" fill="#3a2c33"/>';
ICON.giant = '<path d="M8 13h16v10H8z" fill="#d99a72"/><path d="M11 4h10v9H11z" fill="#e3a77e"/><path d="M11 4h10v3H11z" fill="#8a4a2c"/><path d="M8 21h16v5H8z" fill="#2f6bff"/><path d="M10 26h4v4h-4zM18 26h4v4h-4z" fill="#d99a72"/><path d="M26 6l4 2-3 13h-3z" fill="#a9683a"/><path d="M13 9h2v2h-2zM17 9h2v2h-2z" fill="#3a2c33"/>';
ICON.farm = '<path d="M16 30V12" stroke="#b57d18" stroke-width="3"/><path d="M16 3c4 4 4 8 0 11-4-3-4-7 0-11zM8 10c5 0 8 3 8 8-5 0-8-3-8-8zM24 10c-5 0-8 3-8 8 5 0 8-3 8-8zM8 18c5 0 8 3 8 8-5 0-8-3-8-8zM24 18c-5 0-8 3-8 8 5 0 8-3 8-8z" fill="#e8a91f"/>';
ICON.wall2 = '<path d="M3 12V6h5v3h5V6h6v3h5V6h5v22H3z" fill="#8fa0b8"/><path d="M3 16h26M3 22h26M11 16v6M21 16v6M16 22v6" stroke="#62728c" stroke-width="2"/>';
ICON.hold2 = '<path d="M2 16L16 4l14 12h-4v12H6V16z" fill="#2f6bff"/><path d="M13 19h6v9h-6z" fill="#fff"/>';
function showCard(i) { open = i; tab = 0; cardH = ''; paint(); const v = War.post(S, i); if (over && v) { far.x = v.x; far.z = v.y; } }
function paint() { const c = $('#card'); if (open >= 100 && !atOpen()) open = -1; if (open < 0) { c.hidden = true; return; } const h = cardHTML(atOpen()); if (h !== cardH) { cardH = h; const y = c.scrollTop; c.innerHTML = h; c.scrollTop = y; } c.hidden = false; cardPx = c.offsetHeight; }
const ACT = { close() { shut = open; open = -1; }, tab() { tab = 1 - tab; }, train: k => cmds.push({ c: 'train', v: open, k: +k }), half: () => cmds.push({ c: 'take', v: open, n: Math.ceil(War.at(S, 0, open).length / 2) }), spot: () => { spotFrom = open; open = -1; hint('Tap open ground. They walk there and dig in.', 4); }, take: () => cmds.push({ c: 'take', v: open }), send: n => cmds.push({ c: 'send', v: open, n: +n }), up: w => cmds.push({ c: 'up', v: open, w }), scout: () => cmds.push({ c: 'scout', v: open }), side: k => { if (plans[+k]?.ok) side = +k; }, sel: (w, n) => { const g = War.at(S, 0, +w).length, tot = War.squad(S, 0).length + Object.entries(sel).reduce((a, [k, v]) => a + Math.min(v, War.at(S, 0, +k).length), 0); if (+n > 0 && tot >= War.SQUAD) return hint('24 troops is the most one captain can lead', 1.6); sel[w] = Math.max(0, Math.min(g, (sel[w] || 0) + +n)); }, launch: () => { cmds.push({ c: 'launch', v: open, side, from: { ...sel } }); planV = -1; }, atk: () => cmds.push({ c: 'atk' }), arm: () => cmds.push({ c: 'arm' }) };
let held = null; // act on release, so the panel can be scrolled with a finger
$('#card').addEventListener('pointerdown', e => { e.stopPropagation(); const b = e.target.closest('[data-a]'); held = b && !b.disabled ? [b.dataset.a, e.clientX, e.clientY] : null; });
$('#card').addEventListener('pointerup', e => { if (!held || mode !== 'play' || Math.hypot(e.clientX - held[1], e.clientY - held[2]) > 12) return held = null; const [a, ...p] = held[0].split(':'); held = null; ACT[a](...p); paint(); });
$('#card').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (e.detail || !b || b.disabled) return; const [a, ...p] = b.dataset.a.split(':'); ACT[a](...p); paint(); });
let teach = 0; const TIPS = [[() => open >= 0 && atOpen().o === 0, 'Train troops here, in your village', () => Pro.did], [() => over, 'Now tap a green-roofed village to plan an attack', () => over && open >= 0 && atOpen().o !== 0 || S.goal >= 0], [() => over && open < 0 && !S.march, 'Tap a village, pick your troops, launch the attack', () => S.goal >= 0], [() => !over, 'Left thumb walks, right thumb looks around. Wall blocks the front, Charge breaks a loose line.', () => S.teams[0].stance > 0 || War.owns(S, 0).length > 1], [() => over && open > 0 && atOpen().o === 0, 'Station a few troops here so rivals cannot walk in', () => Pro.sent]];
function hud() {
  const tm = S.teams[0], me = War.capOf(S, 0), set = (e, v) => { if (e.textContent !== v) e.textContent = v; }; set($('#gold'), String(tm.gold | 0)); set($('#rate'), `+${War.rate(S, 0).toFixed(1)}/s`); set($('#men'), `${War.squad(S, 0).length}/${War.SQUAD}`); $('#hp i').style.width = (me ? me.hp / me.mx * 100 : 0) + '%';
  S.teams.forEach((t, i) => { if (t.wild) return; const e = $('#teams').children[i], v = War.owns(S, i).length, m = War.men(S, i).length; e.className = t.out ? 'out' : ''; set(e.children[2], t.out ? '' : v + (v === 1 ? ' village' : ' villages')); set(e.children[3], t.out ? 'out' : String(m)); });
  ORD.forEach(([, , s]) => $('#o' + s).setAttribute('aria-pressed', tm.stance === s)); $('#o2 em').style.height = (tm.stance === 2 ? 0 : tm.rest / 7 * 100) + '%';
  // Walking into your own village opens its card, walking out closes it
  const v = me && [...S.vil, ...S.camps].find(v => v.o === 0 && Math.hypot(v.x - me.x, v.y - me.y) < (v.camp ? 3.6 : War.REACH + 1)), id = v ? v.i : -1; $('#here').hidden = over || id < 0 || open >= 0 || !!S.battle; if (id >= 0) set($('#here'), v.camp ? v.n : 'Enter ' + (v.i ? v.n : 'home')); if (id !== wasNear && !over) { if (id < 0 && open === wasNear && !over) open = -1; if (id < 0) shut = -1; wasNear = id; }
  paint(); labels(); drawMap(); if (hintT > 0) { if ((hintT -= .1) <= 0) $('#hint').hidden = true; } else if (teach < TIPS.length) { const [w, t, done] = TIPS[teach]; if (done()) { teach++; $('#hint').hidden = true; } else if (w()) { set($('#hint'), t); $('#hint').hidden = false; } else $('#hint').hidden = true; }
}
function wideView(on) { over = on; if (!on) { open = -1; const c = War.capOf(S, 0); if (c) { view.yaw = S.teams[0].af; view.tilt = 0; view.face = null; } } if (on) { Pro.seen = 1; const c = War.capOf(S, 0) || S.vil[0]; far.d = cam.aspect < 1 ? 150 : 100; far.x = cam.aspect < 1 ? W / 2 + 4 : c.x; far.z = cam.aspect < 1 ? W / 2 + 4 : c.y; drop();  } $('#orders').hidden = on; $('#lead').hidden = !on; $('#lead').textContent = S.march ? 'Take command now' : 'Lead captain'; $('#tomap').hidden = on; $('#tomap').textContent = S.battle ? 'Retreat' : 'Strategic map'; if (!on && open >= 0 && atOpen().o !== 0) open = -1; cardH = ''; }
const flip = () => { if (S.battle) return cmds.push({ c: 'retreat' }); if (over && S.march) cmds.push({ c: 'command' }); wideView(!over); }; $('#here').onclick = () => wasNear >= 0 && showCard(wasNear); $('#lead').onclick = $('#tomap').onclick = flip; $('#mini').onclick = () => S.battle ? hint('Finish the battle first, or tap Retreat', 2) : flip();

/* ---------- Screens ---------- */
function wake() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume() } catch { } }
const hideAll = () => { for (const i of ['#menu', '#setup', '#hud', '#over']) $(i).hidden = true; };
function title() { mode = 'title'; over = false; drop(); hideAll(); $('#menu').hidden = false; S = Pro.S ? { ...Pro.S } : War.create({ demo: true, type: Pro.set.type, rivals: 3 }); S.camps ||= []; bits = []; bodies = []; scenery(); $('#play').textContent = Pro.S ? 'Continue war' : 'Play'; $('#fresh').hidden = !Pro.S; }
function enter(s) { S = s; S.camps ||= []; spotFrom = -1; hideAll(); $('#hud').hidden = false; mode = 'play'; bits = []; bodies = []; fall = 0; cmds = []; wantS = null; open = shut = wasNear = -1; teach = Pro.wins ? TIPS.length : 0; $('#hint').hidden = true; hintT = 0; $('#tags').innerHTML = ''; tags.clear(); list = []; scenery(); wideView(!S.battle); planV = -1; const c = War.capOf(S, 0) || S.vil[0]; look.set(W / 2, 0, W / 2); dist = 130; view.mix = 1; far.lx = far.lz = undefined; if (S.time < 1) showCard(0); $('#teams').innerHTML = S.teams.map((t, i) => t.wild ? '' : `<div style="--c:${TEAM[i].c}"><i></i><b>${TEAM[i].n}</b><span></span><b style="text-align:right"></b></div>`).join(''); hud(); if (!War.capOf(S, 0)) fell(); }
function begin() { wake(); enter(War.create(Pro.set)); save(true); snd('horn'); }
let seedNew = 1 + Math.random() * 99999 | 0;
function setup() {
  hideAll(); $('#setup').hidden = false; const k = 210 / (N * 2);
  if (!$('#mlist').children.length) { $('#mlist').innerHTML = War.TYPES.map(t => `<button data-t="${t.id}"><canvas width="210" height="122"></canvas><b>${t.n}</b><small>${t.d}</small></button>`).join('');
    $('#mlist').querySelectorAll('button').forEach(b => { const ty = War.TYPES.find(t => t.id === b.dataset.t), m = War.land(ty.id, seedNew), o = BIOME[ty.biome], c = b.firstChild.getContext('2d'); for (let i = 0; i < N * N; i++) { const x = i % N, y = i / N | 0, t = m[i], X = 105 + (x - y) * k, Y = 4 + (x + y) * k * .56, up = t === 2 ? 5 : t === 1 ? 2 : t === 3 ? 2 : 0, h = k * .56; if (up || x === N - 1 || y === N - 1) { c.fillStyle = up ? shade([0, o.leaf[0], '#8f8b80', '#8a6a48'][t], .75) : '#a5744c'; c.fillRect(X - k, Y + h - up, k * 2, h + up + (up ? 0 : 5)); } c.fillStyle = [o.g[(x + y) % 2], o.leaf[(x * 7 + y * 3) % o.leaf.length], '#c9c4b6', '#fff4d8'][t]; c.beginPath(); c.moveTo(X, Y - up); c.lineTo(X + k + .3, Y + h - up); c.lineTo(X, Y + 2 * h - up + .3); c.lineTo(X - k - .3, Y + h - up); c.fill(); }
      b.onclick = () => { Pro.set.type = ty.id; marks(); }; }); }
  marks();
}
function marks() { $('#mlist').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === Pro.set.type)); [1, 2, 3].forEach(i => $('#r' + i).setAttribute('aria-pressed', Pro.set.rivals === i)); [0, 1, 2].forEach(i => $('#d' + i).setAttribute('aria-pressed', Pro.set.diff === i)); }
[1, 2, 3].forEach(i => $('#r' + i).onclick = () => { Pro.set.rivals = i; marks(); }); [0, 1, 2].forEach(i => $('#d' + i).onclick = () => { Pro.set.diff = i; marks(); });
$('#play').onclick = () => { wake(); Pro.S ? enter(S) : setup(); }; $('#fresh').onclick = setup; $('#back').onclick = title; $('#start').onclick = begin;
function panel(h, p, o) { drop(); $('#rows').hidden = !o.rows; $('#rows').innerHTML = (o.rows || []).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('#quit').hidden = !!o.rows; $('#over h2').textContent = h; $('#over p').textContent = p; for (const [id, k] of [['#next', 'next'], ['#more', 'more']]) { const e = $(id), v = o[k]; e.hidden = !v; if (v) { e.textContent = v[0]; e.onclick = v[1]; } } const c = $('#cont'); c.hidden = !o.gem; if (o.gem) { c.innerHTML = GEM + `<span>${o.gem[0]}</span>`; c.disabled = o.gem[1]; c.onclick = o.gem[2]; } $('#sound').hidden = !o.sound; $('#sound').textContent = mute ? 'Sound is off' : 'Sound is on'; $('#over').hidden = false; }
const resume = () => { mode = 'play'; $('#over').hidden = true; };
function pause() { if (mode !== 'play') return; mode = 'pause'; save(); panel('Paused', `You have ${Pro.gems} gem${Pro.gems === 1 ? '' : 's'}. The war waits for you.`, { next: ['Resume', resume], more: ['Restart war', begin], sound: 1 }); }
$('#pause').onclick = pause; $('#sound').onclick = () => { mute = !mute; mem.set('si-mute', mute); $('#sound').textContent = mute ? 'Sound is off' : 'Sound is on'; wake(); }; $('#quit').onclick = () => { if (mode !== 'end') save(true); title(); };
function fell() { // captain down: gems for a doubled squad, a free walk home, or start over
  mode = 'fallen'; snd('lose'); save(); const need = 3 * 2 ** S.revives, n = War.squad(S, 0).length, home = War.owns(S, 0).length;
  panel(S.lost ? 'Defeat' : 'Your captain fell', `Continue from this spot and your squad goes from ${n} to ${War.revived(S)}. You have ${Pro.gems} gem${Pro.gems === 1 ? '' : 's'}.${home ? ' Waking at home is free but costs half the squad.' : ''}`, { gem: [Pro.gems < need ? `Needs ${need} gems` : `Continue for ${need}`, Pro.gems < need, () => { Pro.gems -= need; War.revive(S, 0); resume(); save(true); snd('horn'); hint('Back in the fight, squad doubled', 2.5); }], ...(home ? { next: ['Wake at home', () => { War.regroup(S, 0); resume(); wideView(true); save(true); }], more: ['Restart war', begin] } : { next: ['Restart war', begin] }) });
}
/* Battle resolution: survivors, casualties, ownership, captured resources, then back to the world map */
function report(e) {
  const v = S.vil[e.v], win = e.how === 'won'; if (mode !== 'play') { hint(`${v.n}: battle lost`, 2); wideView(true); return save(true); }
  drop(); mode = 'report'; cmds = []; save(true); snd(win ? 'win' : 'lost');
  panel(win ? `${v.n} is yours` : 'You withdrew', win ? 'It joins your kingdom. Station troops there before a rival comes.' : 'Your army is walking home.', { rows: [['Survivors', `${e.alive + e.extra} of ${e.sent + e.extra}`], ['Casualties', e.sent - e.alive], ['Enemies defeated', e.foes], ['Settlement', win ? 'Captured' : 'Still theirs'], ['Captured coins', win ? '+' + e.loot : 'None']], next: ['Return to world map', () => { resume(); wideView(true); if (win) showCard(e.v); }] });
}
function finish() { mode = 'end'; const t = S.teams[0], win = S.winner === 0, g = win ? 3 + S.diff + S.rivals : 0, m = Math.floor(S.time / 60); if (win) { Pro.wins++; Pro.gems += g; } Pro.S = null; save(true); snd(win ? 'win' : 'lose'); panel(win ? 'The land is yours' : 'Defeat', `${t.taken} villages taken, ${t.kills} defeated, ${m} minutes.${win ? ` You earned ${g} gems.` : ''}`, { next: ['New war', () => { title(); setup(); }] }); }

/* ---------- Loop ---------- */
let last = 0, acc = 0, ui = 0, keep = 0;
function frame(t) {
  requestAnimationFrame(frame); if (mode === 'title' && (!$('#setup').hidden || t - last < 30)) return; if (mode === 'play') pace(t - last); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  pad = gamepad();
  if (mode === 'play' || mode === 'title' && S.demo) { acc += dt * (S.demo ? 1 : S.march && over ? 3.2 : over && open >= 0 && atOpen().o !== 0 ? .2 : 1); while (acc >= War.DT) { acc -= War.DT; War.step(S, S.demo ? [] : [intent()]); events(); if (mode === 'report') { acc = 0; break; } if (S.winner >= 0) { acc = 0; S.demo ? title() : finish(); break; } } }
  if (mode === 'play') { if (S.lost && !fall) fall = .5; if (fall > 0 && (fall -= dt) <= 0) { fall = 0; if (!War.capOf(S, 0)) fell(); } }
  draw(mode === 'play' || mode === 'title' && S.demo ? acc / War.DT : 1, dt); if (mode === 'play') { if ((ui += dt) > .1) { ui = 0; hud(); } if ((keep += dt) > 6) { keep = 0; save(); } }
}
