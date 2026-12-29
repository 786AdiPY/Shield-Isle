/* Shield Isles. Research screen: a small tree. The world waits while it is open, and everything works the moment it is bought. */
ICON.medic = '<path d="M5 6l11-3 11 3v11c0 6-5 10-11 13C10 27 5 23 5 17z" fill="#fffdf6"/><path d="M13 9h6v5h5v6h-5v5h-6v-5H8v-6h5z" fill="#d8433b"/>';
ICON.roads = '<path d="M12 3h8l7 26H5z" fill="#cfa06a"/><path d="M15 5h2v5h-2zM14.500 13h3v6h-3zM14 22h4v7h-4z" fill="#fffdf6"/>';
ICON.trade = '<path d="M3 12h20v11H3z" fill="#a9683a"/><path d="M3 12c0-7 20-7 20 0z" fill="#fff4d8"/><circle cx="9" cy="25" r="4.500" fill="#3a2c33"/><circle cx="19" cy="25" r="4.500" fill="#3a2c33"/><circle cx="9" cy="25" r="1.600" fill="#c98e58"/><circle cx="19" cy="25" r="1.600" fill="#c98e58"/><path d="M23 17l7-3" stroke="#8a5532" stroke-width="2.500"/>';
const TREE = { bow: [25, 0, 'bow'], drill: [75, 0, 'squad'], mage: [12.5, 1, 'mage'], medic: [37.5, 1, 'medic'], cat: [62.5, 1, 'cat'], roads: [87.5, 1, 'roads'], giant: [62.5, 2, 'giant'], trade: [25, 2, 'trade'] };
const ABOUT = {
  bow: 'Archers shoot over your front line at anyone within 13 paces. Weak up close, so keep a wall in front of them.', drill: 'Train five soldiers at once, three swords and two spears, for less than they cost one by one.',
  trade: 'Every village you hold brings in 20% more coins.', mage: 'Mages throw fireballs that burst and keep burning. Best against tight formations.', cat: 'Catapults throw boulders. Four hits bring a wall down a level. They must stand still, and need a level 2 village.',
  giant: 'Giants swing at several enemies at once and shrug off arrows. They need a level 3 village.', medic: 'Troops resting at your villages and camps heal 80% faster.', roads: 'You and everyone marching with you move 10% faster.',
  atk: 'Sharper blades for the whole army. Each level adds 13% damage.', arm: 'Thicker armor for the whole army. Each level takes away 10% of the damage they suffer.' };
let pickT = 'bow', backTo = 'play';
function study(k) { if (mode !== 'play') return; backTo = mode; mode = 'study'; drop(); const T = S.teams[0].tech; if (k) pickT = k; else if (T[pickT]) pickT = Object.keys(TREE).find(k => !T[k] && (!War.TECH[k].need || T[War.TECH[k].need])) || pickT; $('#study').hidden = false; studyPaint(); }
function studyClose() { $('#study').hidden = true; mode = backTo; cardH = ''; paint(); save(); }
const stateOf = k => { const tm = S.teams[0], R = War.TECH[k]; if (!R) return tm[k] > 3 ? 'got' : tm.gold >= War.forge(tm[k]) ? 'can' : 'poor'; return tm.tech[k] ? 'got' : R.need && !tm.tech[R.need] ? 'lock' : tm.gold >= R.cost ? 'can' : 'poor'; };
function studyPaint() {
  const tm = S.teams[0], node = (k, x, row, ic, n, foot) => `<button class="node ${stateOf(k)}" style="left:${x}%;top:${row * 33.3}%" data-k="${k}" aria-pressed="${k === pickT}"><i>${svg(ic)}</i><b>${n}</b><small>${foot}</small></button>`, foot = k => { const s = stateOf(k), R = War.TECH[k]; return s === 'got' ? 'Known' : COIN + R.cost; };
  const lines = Object.keys(TREE).filter(k => War.TECH[k].need).map(k => { const [x, r] = TREE[k], [u, q] = TREE[War.TECH[k].need], y0 = q * 33.3 + 11, y1 = r * 33.3 + 4; return `<path d="M${u} ${y0}V${(y0 + y1) / 2 + 6}H${x}V${y1}" class="${tm.tech[k] ? 'on' : tm.tech[War.TECH[k].need] ? 'near' : ''}"/>`; }).join('');
  $('#tree').innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>` + Object.entries(TREE).map(([k, [x, r, ic]]) => node(k, x, r, ic, War.TECH[k].n, foot(k))).join('');
  $('#forge').innerHTML = [['atk', 'Blades'], ['arm', 'Armor']].map(([k, n]) => `<button class="${stateOf(k)}" data-k="${k}" aria-pressed="${k === pickT}">${svg(k)}<span><b>${n}</b><u>${[0, 1, 2, 3].map(i => `<i class="${i < tm[k] ? 'on' : ''}"></i>`).join('')}</u></span></button>`).join('');
  const s = stateOf(pickT), R = War.TECH[pickT], K = R && War.KIND[R.unit], cost = R ? R.cost : War.forge(tm[pickT]), ic = R ? TREE[pickT][2] : pickT, name = R ? R.n : pickT === 'atk' ? `Blades, level ${tm.atk}` : `Armor, level ${tm.arm}`;
  $('#about').innerHTML = `<header>${svg(ic)}<h3>${name}</h3></header><p>${ABOUT[pickT]}</p>${K ? `<dl><div><dt>Health</dt><dd>${K.hp}</dd></div><div><dt>Damage</dt><dd>${pickT === 'bow' ? 13 : K.dmg}</dd></div><div><dt>Cost</dt><dd>${War.price(S, 0, R.unit)}</dd></div>${K.max ? `<div><dt>At most</dt><dd>${K.max}</dd></div>` : ''}</dl>` : ''}<button class="go" id="buyT" ${s === 'can' ? '' : 'disabled'}>${s === 'got' ? R ? 'You know this' : 'Top level' : s === 'lock' ? `Needs ${War.TECH[R.need].n} first` : s === 'poor' ? `Needs ${COIN}${cost}, you have ${tm.gold | 0}` : `Unlock now ${COIN}${cost}`}</button>`;
  
  $('#sgold').textContent = tm.gold | 0;
}
$('#study').onclick = e => {
  if (e.target.closest('#sx')) return studyClose(); if (e.target.closest('#buyT')) { const no = War.order(S, 0, War.TECH[pickT] ? { c: 'study', k: pickT } : { c: pickT }); if (no) return snd('lost'); snd('learned'); S.ev = []; const k = pickT; studyPaint(); $(`#study [data-k="${k}"]`)?.classList.add('pop'); return; }
  const b = e.target.closest('[data-k]'); if (b) { pickT = b.dataset.k; studyPaint(); }
};
