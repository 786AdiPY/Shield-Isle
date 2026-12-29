/* Shield Isles. Sky: the hour, the climate of each land and its weather. All of it follows from the seed and the clock, so every player sees the same. */
const DAY = 300, SPELL = 70; // seconds in a day, seconds a spell of weather lasts
const WEATHER = {
  clear: { n: 'Clear sky', d: 'Nothing in the way.', bow: 1, fire: 1, range: 13, walk: 1 },
  wind: { n: 'Windy', d: 'Arrows drift. Bows hit 10% softer.', bow: .9, fire: 1, range: 13, walk: 1 },
  rain: { n: 'Rain', d: 'Wet strings and wet embers: bows hit 20% softer, fire 35%.', bow: .8, fire: .65, range: 12, walk: .97 },
  storm: { n: 'Thunderstorm', d: 'Bows hit 30% softer, fire half as hard, and everyone walks slower.', bow: .7, fire: .5, range: 10, walk: .93 },
  fog: { n: 'Fog', d: 'Archers see only half as far. Good for getting close.', bow: 1, fire: 1, range: 7, walk: 1 },
  snow: { n: 'Snowfall', d: 'Deep snow slows every march by 10%.', bow: .95, fire: .85, range: 11, walk: .9 },
  sand: { n: 'Sandstorm', d: 'Archers see half as far and marches are 7% slower.', bow: .85, fire: 1, range: 8, walk: .93 } };
const CLIMATE = { isles: { n: 'Salt and wind', l: ['clear', 'wind', 'storm', 'clear', 'fog', 'wind', 'rain', 'clear'] }, lake: { n: 'Misty lakeland', l: ['clear', 'fog', 'clear', 'rain', 'wind', 'clear', 'storm', 'clear'] }, dry: { n: 'Hot and dry', l: ['clear', 'clear', 'sand', 'clear', 'wind', 'clear', 'sand', 'clear'] }, wild: { n: 'Cool autumn', l: ['wind', 'rain', 'clear', 'fog', 'wind', 'clear', 'rain', 'storm'] }, high: { n: 'Cold highland', l: ['snow', 'clear', 'snow', 'fog', 'clear', 'snow', 'wind', 'clear'] }, cross: { n: 'Mild spring', l: ['clear', 'rain', 'clear', 'storm', 'fog', 'clear', 'rain', 'wind'] } };
const pickOf = (S, i) => { if (i < 1) return 'clear'; let h = Math.imul((S.seed | 0) + i * 7919, 374761393); h = Math.imul(h ^ h >>> 13, 1274126177); return CLIMATE[S.type].l[((h ^ h >>> 16) >>> 0) % 8]; };
let memo = null, at = -1, of = null;
/* hour: 0 midnight, .25 sunrise, .5 noon, .75 sunset. night: 0 to 1. kind and k: the weather and how strongly it has set in. */
function sky(S) {
  if (memo && at === S.time && of === S && memo.set === S.set) return memo; at = S.time; of = S; const p = (S.time / DAY + .12) % 1, set = S.set || null; // a day takes 70% of the time, a night the rest
  const hour = set?.hour ?? (p < .7 ? .24 + p / .7 * .52 : (.76 + (p - .7) / .3 * .48) % 1), d = Math.min(Math.abs(hour - 0), Math.abs(hour - 1)), night = Math.max(0, Math.min(1, (.27 - d) / .07)), i = Math.floor(S.time / SPELL), t = S.time - i * SPELL, now = pickOf(S, i), next = pickOf(S, i + 1), was = i ? pickOf(S, i - 1) : 'clear';
  let kind = set?.kind || now, k = set?.kind ? 1 : 1; if (!set?.kind) { if (was !== now) k = Math.min(k, t / 7); if (next !== now) k = Math.min(k, (SPELL - t) / 7); } if (kind === 'clear') k = 1; const W = WEATHER[kind];
  return memo = { set: S.set, hour, night, kind, k: Math.max(0, k), n: W.n, d: W.d, bow: W.bow, fire: W.fire, walk: W.walk, range: Math.max(6, W.range - (night > .6 ? 2.5 : 0)), part: night > .6 ? 'Night' : hour < .32 ? 'Dawn' : hour > .7 ? 'Dusk' : 'Day', climate: CLIMATE[S.type].n };
}
export { sky, WEATHER, CLIMATE, DAY };
