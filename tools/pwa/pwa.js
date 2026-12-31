/* Shield Isles. Installed as an app: offline files, the install button, updates, and a screen that stays awake while you play. */
(() => {
  const app = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone, ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, b = document.createElement('button'); let ask = null, next = null;
  b.className = 'alt'; b.id = 'install'; b.textContent = 'Install the game'; b.hidden = true; $('#test').before(b);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; }); addEventListener('appinstalled', () => { b.hidden = true; ask = null; });
  if (ios && !app) b.hidden = false;
  b.onclick = async () => { if (ask) { ask.prompt(); const r = await ask.userChoice; if (r.outcome === 'accepted') b.hidden = true; ask = null; } else panel('Install', 'Tap the Share button of your browser, then "Add to Home Screen". The game then opens full screen and works offline.', { next: ['Got it', () => { $('#over').hidden = true; }] }); $('#over').hidden || ($('#snds').hidden = true, $('#quit').hidden = true); };
  if ('serviceWorker' in navigator) addEventListener('load', async () => { try {
    const had = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('./sw.js'); const ready = w => { next = w; swap(); }; if (reg.waiting && had) ready(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); }); }); let done = 0; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && next && !done) { done = 1; location.reload(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
  } catch { } });
  const swap = () => { if (!next) return; if (mode === 'title' && $('#setup').hidden) next.postMessage('take-over'); else setTimeout(swap, 2000); }; // never in the middle of a war
  navigator.storage?.persist?.().catch(() => { }); // saves are not cleared when space runs low
  let lock = null; const awake = async () => { try { if (!document.hidden && mode === 'play' && !lock) { lock = await navigator.wakeLock?.request('screen') || null; lock?.addEventListener('release', () => lock = null); } else if (mode !== 'play' && lock) { lock.release(); lock = null; } } catch { } }; setInterval(awake, 4000);
  const go = new URLSearchParams(location.search).get('go'); if (go) { history.replaceState(null, '', location.pathname); if (go === 'story') $('#play').click(); if (go === 'battle') $('#war').click(); }
})();
