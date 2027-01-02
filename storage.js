/* Sword Isles. Storage: save files, progress, settings and world state */
/* ---------- Saving: this device at once, then the player's own private record ---------- */
let Pro = { v: 2, rev: 0, gems: 6, wins: 0, set: { type: 'dry', rivals: 2, diff: 1, emp: 0, cmd: 0, ally: false }, S: null, T: null }, cloud = null, ready = false, dirty = false, sending = false, lastSend = 0;
const okS = s => s && s.v === 2 && Array.isArray(s.units) && [3136, 7056].includes(s.map?.length) && s.scouts && s.vil?.length && s.vil[0].l != null, okP = p => { if (!p || p.v !== 2 || !p.set) return false; if (p.S && !okS(p.S)) p.S = null; if (p.T && !(okS(p.T) && p.T.story)) p.T = null; p.set.emp ??= 0; return true; };
const slim = (k, v) => k === 'gy' || k === 'w' && typeof v === 'number' && v > 9 ? undefined : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v;
{ const p = mem.get('si-war', null); if (okP(p)) Pro = p; else Pro.gems = Math.max(6, mem.get('si-realm', null)?.gems | 0); }
/* The story and the single war each keep their own place. The training arena is never saved. */
function save(now) { if (S?.arena || S?.lan) return; Pro.rev++; if (S && !S.demo && mode !== 'title') { const live = !S.over && (S.story || S.winner < 0); Pro[S.story ? 'T' : 'S'] = live ? { ...S, ev: [] } : null; } try { localStorage.setItem('si-war', JSON.stringify(Pro, slim)) } catch { } dirty = true; if (now || performance.now() - lastSend > 20000) push(); }
async function push() { if (!cloud || !ready || !dirty || sending) return; sending = true; dirty = false; lastSend = performance.now(); try { await cloud.set({ rev: Pro.rev, json: JSON.stringify(Pro, slim) }); $('#saved').textContent = 'Saved to your account'; } catch { dirty = true; } sending = false; }
async function connect() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/war');
    for (let i = 0; i < 8; i++) {
      const s = await doc.get(); if (s.metadata?.fromCache) { await new Promise(r => setTimeout(r, 2500)); continue; }
      if (s.exists) { let o = null; try { o = JSON.parse(s.data().json) } catch { } if (okP(o) && o.rev > Pro.rev) { while (mode !== 'title') await new Promise(r => setTimeout(r, 1000)); if (o.rev > Pro.rev) { Pro = o; try { localStorage.setItem('si-war', JSON.stringify(Pro)) } catch { } title(); } } }
      else if (!Pro.rev) { const k = await db.doc('data/users/' + id + '/realm').get(); try { Pro.gems = Math.max(Pro.gems, JSON.parse(k.data().json).gems | 0) } catch { } } // gems carry over from the earlier version
      cloud = doc; ready = true; dirty = true; return push();
    }
  } catch { }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (S && !S.demo && !S.arena && mode !== 'title') save(true); push(); } });

