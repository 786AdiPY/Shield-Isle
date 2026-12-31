/* Shield Isles. Fortifications: the modular plan of an outpost, its collision shapes, the floors people walk on,
   and the paths that lead up to them. Nothing here draws. kit.js holds the matching pictures, piece by piece.

   Measures. One module is 2 steps, the same as one map tile, and every piece snaps to it.
   Floors of the Outpost: ground 0, rampart 2.0, high deck 2.9 (towers, gatehouse, keep roof), lookout 4.5.
   Floors of the Fortress: ground 0, rampart 2.6, high deck 3.5, keep top 5.2.
   Floors of the Citadel: outer ring as the Fortress, inner court 1.6, inner rampart and upper hall 4.2, keep roof 7.0, lookout 8.9.
   Pieces are laid out with x to the right and z towards the gate, and turn in quarter circles. */
import { torNow, N, T, DT, solid, tileOf, clearPath, steer, GRASS, WOOD, ROCK, HOUSE, WALL, CLIFF, SEA, RIVER, BRIDGE, huts } from './world.js';
import { foe } from './state.js';

const RAMP = 2, DECK = 2.9, LOOK = 4.5, STEP = .55, TALL = 1.25, GIRTH = .3;
const RAMP2 = 2.6, DECK2 = 3.5, LOOK2 = 5.2, COURT = 1.6, INNER = 4.2, ROOF3 = 7, LOOK3 = 8.9; // the Fortress stands taller

/* ---------- Collision, piece by piece ---------- */
/* B: a solid block, x0 x1 z0 z1 y0 y1. walk: people can stand on it. R: a slope along x or z, from height a to height b. */
const B = (x0, x1, z0, z1, y0, y1, walk = 0) => ({ x0, x1, z0, z1, y0, y1, walk }), R = (x0, x1, z0, z1, ax, a, b, y0 = 0) => ({ x0, x1, z0, z1, y0, y1: Math.max(a, b), walk: 1, ax, a, b });
/* D: a round block, middle x z, radius r. ring: the wall round a tower top, a circle of small round blocks, open where keep(x, z) says no */
const D = (x, z, rad, y0, y1, walk = 0) => ({ x0: x - rad, x1: x + rad, z0: z - rad, z1: z + rad, y0, y1, walk, rad });
const ring = (r, y0, y1, keep, n = 20) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r]).filter(([x, z]) => keep(x, z)).map(([x, z]) => D(x, z, .24, y0, y1));
const lane = k => k > -1.2 && k < .9, corner2 = (x, z) => !(x < 0 && lane(z)) && !(z < 0 && lane(x)), through = (x, z) => !lane(z); // where the ramparts come in
const rise2 = s => { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; return [B(-1, 1, .7, 1.3, 0, 4.75), R(...X(-1, .3), -1, .7, 'x', s > 0 ? RAMP2 : DECK2, s > 0 ? DECK2 : RAMP2), B(...X(.3, 1), -1, .7, 0, DECK2, 1), B(-1, 1, -1, -.82, 0, 4.15)]; };
const rise = s => { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; return [B(-1, 1, .7, 1.3, 0, 4, 0), B(...X(-1, -.7), -1, .7, 1.8, RAMP, 1), R(...X(-.7, .9), -1, .7, 'x', s > 0 ? RAMP : DECK, s > 0 ? DECK : RAMP, 1.8), B(...X(.9, 1), -1, .7, 1.8, DECK, 1), B(-1, 1, -1, -.9, 1.8, 3.55)]; };
/* A room: four walls h high with one doorway in the side that faces +z, and a roof nobody climbs */
const room = (w, d, h, roof) => [B(-w, w, -d, -d + .22, 0, h), B(-w, -w + .22, -d, d, 0, h), B(w - .22, w, -d, d, 0, h), B(-w, -.62, d - .22, d, 0, h), B(.62, w, d - .22, d, 0, h), B(-w - .1, w + .1, -d - .1, d + .1, h, roof)];
const SHAPE = {
  wall: [B(-1, 1, .7, 1.3, 0, 3.05), B(-1, 1, -1, .7, 1.8, RAMP, 1), B(-1, 1, -1, -.9, 1.8, 2.62)],
  wallopen: [B(-1, 1, .7, 1.3, 0, 3.05), B(-1, 1, -1, .7, 1.8, RAMP, 1)],
  riseR: rise(1), riseL: rise(-1),
  tower: [B(-1.15, 1.3, -1.15, 1.3, 0, 2.6), B(-1.15, 1.3, -1.15, 1.3, 2.6, DECK, 1), B(1.08, 1.35, -1.2, 1.35, DECK, 3.65), B(-1.2, 1.35, 1.08, 1.35, DECK, 3.65), B(-1.2, -1.05, .75, 1.3, DECK, 3.65), B(.75, 1.3, -1.2, -1.05, DECK, 3.65), B(-1.5, 1.5, -1.5, 1.5, 4.8, 6)],
  gatehouse: [B(-3, -1.3, -1.2, 1.5, 0, 2.5), B(1.3, 3, -1.2, 1.5, 0, 2.5), B(-3, 3, -1.2, 1.5, 2.5, DECK, 1), B(-3, 3, 1.1, 1.5, DECK, 3.9), B(-3, 3, -1.2, -1.05, DECK, 3.6)],
  gate: [B(-1.3, 1.3, .6, 1.3, 0, 2.5)],
  keep: [B(-3, 3, -3.3, -2.95, 0, 2.6), B(-3, -2.65, -3.3, 3, 0, 2.6), B(2.65, 3, -3.3, 3, 0, 2.6), B(-3, .35, 2.65, 3, 0, 2.6), B(1.65, 3, 2.65, 3, 0, 2.6), B(.35, 1.65, 2.65, 3, 1.9, 2.6), B(-3, 3, -3.3, 3, 2.6, DECK, 1),
    B(-3, 3, -3.3, -2.95, DECK, 3.65), B(-3, 3, 2.72, 3, DECK, 3.65), B(-3, -2.72, -1, 3, DECK, 3.65), B(2.72, 3, -1, 3, DECK, 3.65),
    B(-3, -.4, .2, 3, DECK, 4.3), B(-3, -.4, .2, 3, 4.3, LOOK, 1), B(-3, -2.75, .2, 3, LOOK, 5.25), B(-3, -.4, 2.75, 3, LOOK, 5.25), B(-3, -.4, .2, .42, LOOK, 5.25), B(-.62, -.4, 1.9, 3, LOOK, 5.25),
    R(-.4, .8, -1.9, .5, 'z', DECK, LOOK, DECK), B(-.4, .8, .5, 1.9, DECK, LOOK, 1), B(.8, .9, -1.2, 2, DECK, 5.1), B(-.4, .9, 1.9, 2.02, DECK, 5.2),
    B(-1.9, .1, -1.35, -.35, 0, .62), B(-2.6, -2, .9, 2.5, 0, .8), B(1.75, 2.6, -2.9, -2.1, 0, .8)],
  barracks: [...room(1.8, 1.8, 1.9, 3.3), B(-1.55, -.75, -1.5, .2, 0, .6), B(.75, 1.55, -1.5, .2, 0, .6)],
  storehouse: [...room(1.7, 1.6, 1.9, 3.1), B(-1.45, -.7, -1.35, .3, 0, .9), B(.8, 1.45, -1.35, -.2, 0, .9)],
  cottage: [...room(1.5, 1.4, 1.75, 3), B(-1.25, -.55, -1.15, .1, 0, .6), B(.7, 1.25, -1.15, -.55, 0, .8)],
  stairs: [R(-2.5, .9, -.55, .55, 'x', 0, RAMP), B(.9, 2, -.55, .55, 0, RAMP, 1)],
  stall: [B(-1, 1, -.5, .1, 0, .75), B(-1.05, -.95, -.6, -.5, 0, 1.8), B(.95, 1.05, -.6, -.5, 0, 1.8), B(-1.05, -.95, .6, .7, 0, 1.6), B(.95, 1.05, .6, .7, 0, 1.6)],
  table: [B(-.75, .75, -.4, .4, 0, .62)], crates: [B(-.45, .75, -.4, .4, 0, .75)], barrels: [B(-.45, .5, -.35, .35, 0, .7)], cart: [B(-.6, .6, -1, .85, 0, .85)], hay: [B(-.6, .6, -.6, .6, 0, .9)], logs: [B(-.75, .75, -.4, .4, 0, .7)],
  // Fortress
  swall: [B(-1, 1, .7, 1.3, 0, 3.45), B(-1, 1, -1, .7, 0, RAMP2, 1), B(-1, 1, -1, -.82, 0, 3.2)], swallopen: [B(-1, 1, .7, 1.3, 0, 3.45), B(-1, 1, -1, .7, 0, RAMP2, 1)], sriseR: rise2(1), sriseL: rise2(-1),
  rtower: [D(0, 0, 1.75, 0, DECK2, 1), ...ring(1.55, DECK2, 5.4, corner2), D(-1.16, -1.16, .2, DECK2, 5.4)], rtowerS: [D(0, 0, 1.75, 0, DECK2, 1), ...ring(1.55, DECK2, 5.4, through)], bastion: [D(0, 0, 1.75, 0, DECK2, 1), ...ring(1.55, DECK2, 4.3, through)],
  gatehouse2: [B(-3, -1.6, -1.2, 1.5, 0, 3.1), B(1.6, 3, -1.2, 1.5, 0, 3.1), B(-3, 3, -1.2, 1.5, 3.1, DECK2, 1), B(-3, 3, 1.1, 1.5, DECK2, 4.4), B(-3, 3, -1.2, -1.05, DECK2, 4.2)], gate2: [B(-1.6, 1.6, .6, 1.3, 0, 2.9)],
  keep2: [B(-3, 3, -3.3, -2.95, 0, 3.1), B(-3, -2.65, -3.3, 3, 0, 3.1), B(2.65, 3, -3.3, 3, 0, 3.1), B(-3, .6, 2.65, 3, 0, 3.1), B(1.9, 3, 2.65, 3, 0, 3.1), B(.6, 1.9, 2.65, 3, 2.1, 3.1), B(-3, 3, -3.3, 3, 3.1, DECK2, 1),
    B(-3, 3, -3.3, -2.98, DECK2, 4.3), B(-3, 0, 2.72, 3, DECK2, 4.3), B(-3, -2.72, -1, 3, DECK2, 4.3), B(2.72, 3, -1, 3, DECK2, 4.3), D(-1.65, 1.55, 1.4, DECK2, 9),
    B(0, 3, .2, 3, DECK2, 5), B(0, 3, .2, 3, 5, LOOK2, 1), B(2.75, 3, .2, 3, LOOK2, 6), B(0, 3, 2.75, 3, LOOK2, 6), B(0, .22, .2, 3, LOOK2, 6), B(1.2, 3, .2, .42, LOOK2, 6), R(-2.6, 0, -1, .2, 'x', DECK2, LOOK2, DECK2), B(0, 1.2, -1, .2, DECK2, LOOK2, 1), B(1.2, 1.32, -1, .2, DECK2, 6),
    B(-2, .3, -1.7, -.7, 0, .62), B(-2.65, -2, .7, 2.3, 0, .9)],
  barracks2: [...room(2.6, 1.6, 2, 3.5), ...[-2, -1.05, 1.05, 2].map(x => B(x - .38, x + .38, -1.35, -.15, 0, .6))], armory: [...room(2, 1.6, 2, 3.4), B(-1.7, 1.7, -1.4, -1, 0, .9)], workshop: [...room(1.6, 1.3, 1.9, 3.1), B(-1.3, -.5, -1, -.4, 0, .8), B(.7, 1.3, -1, -.4, 0, .8)],
  stairs2: [R(-3.2, 1, -.6, .6, 'x', 0, RAMP2), B(1, 2.1, -.6, .6, 0, RAMP2, 1)], tree: [D(0, 0, .2, 0, 3)], blossom: [D(0, 0, .2, 0, 3)], target: [B(-.5, .5, -.12, .12, 0, 1.4)], haybales: [B(-.7, .7, -.5, .5, 0, .85)], planter: [B(-.6, .6, -.28, .28, 0, .6)],
// Citadel
  octR: [D(0, 0, 1.75, 0, DECK2, 1), ...ring(1.55, DECK2, 5.4, (x, z) => !(x < 0 && lane(z)) && !(x - z > 0 && lane((x + z) * .7071)), 24)], octL: [D(0, 0, 1.75, 0, DECK2, 1), ...ring(1.55, DECK2, 5.4, (x, z) => !(x > 0 && lane(z)) && !(-x - z > 0 && lane((z - x) * .7071)), 24)],
  octRin: [D(0, 0, 1.75, 0, DECK2, 1), ...ring(1.55, DECK2, 5.4, (x, z) => !(x < 0 && lane(z)) && !(x - z > 0 && lane((x + z) * .7071)) && !(z < 0 && Math.abs(x) < 1.15), 24)], octLin: [D(0, 0, 1.75, 0, DECK2, 1), ...ring(1.55, DECK2, 5.4, (x, z) => !(x > 0 && lane(z)) && !(-x - z > 0 && lane((z - x) * .7071)) && !(z < 0 && Math.abs(x) < 1.15), 24)],
  swallhigh: [B(-1, 1, .7, 1.3, 0, 4.4), B(-1, 1, -1, .7, 0, DECK2, 1), B(-1, 1, -1, -.82, 0, 4.1)],
  sdownR: [B(-1, 1, .7, 1.3, 0, 3.45), B(-1, -.4, -1, .7, 0, RAMP2, 1), R(-.4, .8, -1, .7, 'x', RAMP2, 1.9), B(.8, 1, -1, .7, 0, 1.9, 1), B(-1, 1, -1, -.82, 0, 3.2)], sdownL: [B(-1, 1, .7, 1.3, 0, 3.45), B(.4, 1, -1, .7, 0, RAMP2, 1), R(-.8, .4, -1, .7, 'x', 1.9, RAMP2), B(-1, -.8, -1, .7, 0, 1.9, 1), B(-1, 1, -1, -.82, 0, 3.2)],
  sqtower: [B(-1, 1, -1, 1, 0, RAMP2, 1), D(.84, .84, .24, RAMP2, 4.7), D(-.84, .84, .24, RAMP2, 4.7), D(.84, -.84, .24, RAMP2, 4.7), D(-.84, -.84, .24, RAMP2, 4.7), B(.86, 1.05, -1, 1, RAMP2, 3.4), B(-1, 1, .86, 1.05, RAMP2, 3.4)],
  innergate: [B(-3, -1.3, -1, 1.3, 0, 2.35), B(1.3, 3, -1, 1.3, 0, 2.35), B(-3, 3, -1, .7, 2.35, RAMP2, 1), B(-3, 3, .7, 1.3, 2.35, 3.45), B(-3, 3, -1, -.86, 2.35, 3.2)],
  terrace: [B(-7.3, 7.3, -13, -2.7, 0, COURT, 1)], stairswide: [R(-1.6, 1.6, -1.3, 1.3, 'z', COURT, 0), B(-2, -1.6, -1.3, 1.3, 0, COURT + .7), B(1.6, 2, -1.3, 1.3, 0, COURT + .7)], stairsinner: [R(-1.85, 1.85, -.6, .6, 'x', 0, RAMP2)],
  keep3: [B(-5, 5, -2.25, -1.95, 0, 5.1), B(-5, -4.7, -2.25, 2.25, 0, 2.3), B(4.7, 5, -2.25, 2.25, 0, 2.3), B(-5, -.65, 1.95, 2.25, 0, 2.3), B(.65, 5, 1.95, 2.25, 0, 2.3), B(-.65, .65, 1.95, 2.25, 1.9, 2.3), B(-5, 5, -2.25, 2.25, 2.3, RAMP2, 1), // great hall
    B(-5, 5, 1.95, 2.25, RAMP2, 5.1), ...[-1, 1].flatMap(s => { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; return [B(...X(4.7, 5), -2.25, .1, RAMP2, 5.1), B(...X(4.7, 5), 1.4, 2.25, RAMP2, 5.1), B(...X(4.7, 5), .1, 1.4, 4.5, 5.1)]; }), R(-3.4, .8, -1.95, -.8, 'x', RAMP2, 5.4, RAMP2), // upper floor, and the stair out of it
    B(-5, -1.9, -2.25, 2.25, 5.1, 5.4, 1), B(-1.9, .8, -.8, 2.25, 5.1, 5.4, 1), B(.8, 5, -2.25, 2.25, 5.1, 5.4, 1), B(-1.9, .8, -.82, -.68, 5.4, 6.1), B(-2.02, -1.9, -1.95, -.68, 5.4, 6.1), // roof with the stairwell
    B(-5, 5, -2.25, -1.95, 5.1, 6.15), B(-5, -4.72, -2.25, 2.25, 5.4, 6.15), B(4.72, 5, -2.25, 2.25, 5.4, 6.15), B(-5, 5, 1.97, 2.25, 5.4, 6.15), D(-4.1, 1.35, .85, 5.4, 9), D(4.1, -1.35, .85, 5.4, 9), D(-4.1, -1.35, .85, 5.4, 9),
    B(-1.6, 1.6, .4, 2.4, 5.4, 7.1), B(-1.6, 1.6, .4, 2.4, 7.1, 7.3, 1), B(-1.6, -1.38, .4, 2.4, 7.3, 8.05), B(-1.6, 1.6, 2.18, 2.4, 7.3, 8.05), B(-1.6, 1.6, .4, .6, 7.3, 8.05), B(1.38, 1.6, 1.75, 2.4, 7.3, 8.05), R(1.6, 4.5, .55, 1.7, 'x', 7.3, 5.4, 5.4),
    B(-3.6, -1.4, -.9, 0, 0, .62), B(1.4, 3.6, -.9, 0, 0, .62), B(-1.2, 1.2, -1.95, -1.5, 0, .8), B(2.2, 3.6, -.2, .7, RAMP2, 3.24), B(-4.7, -4.3, -1.9, -.2, RAMP2, 4.4), B(1.2, 4.2, -1.95, -1.55, RAMP2, 4.4)],
  greathall: [...room(2.8, 1.7, 2.3, 4.2), B(-1.9, 1.9, -.85, -.05, 0, .62)], stables: [B(-2.2, 2.2, -1.5, -1.28, 0, 1.9), B(-2.2, -1.98, -1.5, 1.5, 0, 1.9), B(1.98, 2.2, -1.5, 1.5, 0, 1.9), ...[-.73, .73].map(x => B(x - .08, x + .08, -1.5, .3, 0, 1.2)), D(-.73, 1.4, .1, 0, 1.9), D(.73, 1.4, .1, 0, 1.9), B(-2.3, 2.3, -1.6, 1.6, 1.9, 3.2)],
  fountain: [D(0, 0, 1.45, 0, .62), D(0, 0, .3, 0, 2)], pavilion: [...ring(1.3, 0, 1.9, (x, z) => 1, 6).map(c => ({ ...c })), B(-2, 2, -2, 2, 1.95, 3)], gardenarch: [],
  archbridge: [R(-1.7, 1.7, .1, .8, 'z', 0, .36), B(-1.7, 1.7, .8, 1.6, 0, .36, 1), R(-1.7, 1.7, 1.6, 2.3, 'z', .36, 0), B(-1.95, -1.7, 0, 1.9, 0, 1.1), B(1.7, 1.95, 0, 1.9, 0, 1.1)],
  brazier: [B(-.22, .22, -.22, .22, 0, .9)], lamp: [B(-.1, .1, -.1, .1, 0, 2)], well: [B(-.55, .55, -.55, .55, 0, .8)], fence: [B(-1, 1, -.08, .08, 0, .8)], ramp: [R(-1, 1, -1, 1, 'z', 1, 0)],
  // Spare parts, used by themselves in the exported kit
  door: [B(-.86, -.62, -.2, .2, 0, 1.9), B(.62, .86, -.2, .2, 0, 1.9), B(-.86, .86, -.2, .2, 1.9, 2.25)], doorwood: [B(-.86, -.62, -.2, .2, 0, 1.8), B(.62, .86, -.2, .2, 0, 1.8), B(-.86, .86, -.2, .2, 1.8, 2)], arch: [B(-1.5, -1.3, 0, .6, 0, 2.9), B(1.3, 1.5, 0, .6, 0, 2.9), B(-1.5, 1.5, 0, .6, 2.45, 2.9)], stepswood: [R(-1.1, 1.1, -.5, .5, 'x', 0, 1.2)], drawbridge: [B(-1.25, 1.25, 0, 2.7, -.05, .17, 1)], shed: [B(-1.07, -.93, -.77, -.63, 0, 1.7), B(.93, 1.07, -.77, -.63, 0, 1.7), B(-1.07, -.93, .63, .77, 0, 1.7), B(.93, 1.07, .63, .77, 0, 1.7), B(-1, 1, -.7, .7, .4, .5, 1)] };
SHAPE.swallslit = SHAPE.swall; SHAPE.gatehouse3 = SHAPE.gatehouse2; SHAPE.towerstone = SHAPE.tower; SHAPE.wallstone = SHAPE.wall;

/* ---------- Plans ----------
   Level 1 stands here. Fortress, Citadel, Royal Bastion and Imperial Stronghold get their own entry in TIERS later:
   a list of pieces from the same kit, a table of blocked tiles, and posts. Until then the highest plan below serves.
   half: tiles from the middle to the wall. edge: steps to the outer face. gz: how far out the gatehouse stands. */
const p = (id, x, z, r = 0, y = 0) => ({ id, x, z, r, y });
const OUTPOST = {
  id: 'outpost', n: 'Outpost', no: 1, half: 4, edge: 9.3, gz: 8, gate: 'gate', gateW: 1.3, tough: 1800,
  plan: [
    p('tower', 8, 8, 0), p('tower', 8, -8, 1), p('tower', -8, -8, 2), p('tower', -8, 8, 3), p('gatehouse', 0, 8), p('keep', 0, -6),
    p('riseL', -6, 8), p('riseR', -4, 8), p('riseL', 4, 8), p('riseR', 6, 8), // front
    p('riseL', 8, 6, 1), p('wall', 8, 4, 1), p('wallopen', 8, 2, 1), p('wall', 8, 0, 1), p('wall', 8, -2, 1), p('wall', 8, -4, 1), p('riseR', 8, -6, 1), // right
    p('riseR', -6, -8, 2), p('riseL', -4, -8, 2), p('riseR', 4, -8, 2), p('riseL', 6, -8, 2), // back
    p('riseR', -8, 6, 3), p('wall', -8, 4, 3), p('wallopen', -8, 2, 3), p('wall', -8, 0, 3), p('wall', -8, -2, 3), p('wall', -8, -4, 3), p('riseL', -8, -6, 3), // left
    p('stairs', -6.4, 3.9, 1), p('stairs', 6.4, 3.9, 1), p('barracks', -5.1, -.05, 1), p('storehouse', -5.2, -5.3), p('cottage', 5.4, -5.5), p('cottage', 5.5, -.8, 3),
    p('stall', -4.3, 3.6, 0), p('cart', 5.6, 4.4, 0), p('brazier', 3.2, 6.5), p('brazier', -3.3, 6.5)],
  // One letter a tile, back row first. # is built over, everything else is open yard. The gate is the gap in the last row.
  tiles: ['#########', '#########', '#########', '###...###', '###...###', '###....##', '###...###', '###...###', '####.####'],
  hold: [-1.9, 1.9, -1.6, 5], // the open yard, where men wait while their leader is up on a wall
  yard: [5.4, 4.45, 3.5, 2.55, 1.6, .65, -.3, -1.25, -2.2].flatMap(z => [[-1.75, z], [1.75, z], [-2.6, z], [2.6, z]]),
  posts: [[-2.3, 8.45, DECK, 0], [2.3, 8.45, DECK, 0], [-.75, 8.45, DECK, 0], [.75, 8.45, DECK, 0], [8.3, 8.55, DECK, 0], [-8.3, 8.55, DECK, 0], [-2.2, -4.4, LOOK, 0], [-1.2, -4.0, LOOK, 0], [8.55, 7.5, DECK, 1], [-8.55, 7.5, DECK, 3], [8.2, 4, RAMP, 1], [-8.2, 4, RAMP, 3], [8.2, 1.3, RAMP, 1], [-8.2, 1.3, RAMP, 3], [8.2, -1.6, RAMP, 1], [-8.2, -1.6, RAMP, 3], [8.4, -8.4, DECK, 2], [-8.4, -8.4, DECK, 2], [8.2, -4, RAMP, 1], [-8.2, -4, RAMP, 3], [1.6, -8.4, DECK, 2], [-1.6, -8.4, DECK, 2]] };
const FORTRESS = {
  id: 'fortress', n: 'Fortress', no: 2, room: 'rm2', half: 5, edge: 11.3, gz: 10, gate: 'gate2', gateW: 1.6, tough: 2600,
  plan: [
    p('rtower', 10, 10, 0), p('rtower', 10, -10, 1), p('rtower', -10, -10, 2), p('rtower', -10, 10, 3), p('bastion', 10, 0, 1), p('bastion', -10, 0, 3), p('gatehouse2', 0, 10), p('rtowerS', -4, 10), p('keep2', 0, -8),
    p('sriseL', -8, 10), p('sriseR', -6, 10), p('sriseL', 4, 10), p('swall', 6, 10), p('sriseR', 8, 10), // front
    p('sriseL', 10, 8, 1), p('swall', 10, 6, 1), p('swallopen', 10, 4, 1), p('sriseR', 10, 2, 1), p('sriseL', 10, -2, 1), p('swallslit', 10, -4, 1), p('swall', 10, -6, 1), p('sriseR', 10, -8, 1), // right
    p('sriseR', -8, -10, 2), p('swall', -6, -10, 2), p('sriseL', -4, -10, 2), p('sriseR', 4, -10, 2), p('swall', 6, -10, 2), p('sriseL', 8, -10, 2), // back
    p('sriseR', -10, 8, 3), p('swall', -10, 6, 3), p('swallopen', -10, 4, 3), p('sriseL', -10, 2, 3), p('sriseR', -10, -2, 3), p('swallslit', -10, -4, 3), p('swall', -10, -6, 3), p('sriseL', -10, -8, 3), // left
    p('stairs2', -8.4, 5.15, 1), p('stairs2', 8.4, 5.15, 1), p('barracks2', -6.6, -2.3, 1), p('armory', 6.6, -2.9, 3), p('cottage', -6.6, -7.2, 1), p('storehouse', 6.6, -7.1, 3), p('workshop', 6.2, 2.8, 3),
    p('well', -4.4, 1.5), p('stall', -6.3, 5.2, 1), p('cart', 6.9, 7.2), p('target', -6.6, 8.75), p('planter', -1.6, -4.55), p('planter', 2.95, -4.55), p('brazier', 3.1, 8.3), p('brazier', -2.6, 7.9), p('tree', -4.1, -8.2), p('tree', 4.1, -8.3)],
  tiles: ['###########', '###.###.###', '###.###.###', '###.....###', '###..#..###', '##.......##', '###.....###', '###.....###', '###.....###', '##.......##', '#####.#####'],
  hold: [-3, 3, .4, 7],
  yard: [7, 6.05, 5.1, 4.15, 3.2, 2.25, 1.3, .35, -.6].flatMap(z => [[-1.75, z], [1.75, z], [-2.6, z], [2.6, z], [-3.45, z], [3.45, z]]),
  posts: [[-2.3, 10.5, DECK2, 0], [2.3, 10.5, DECK2, 0], [-.75, 10.5, DECK2, 0], [.75, 10.5, DECK2, 0], [10.3, 10.6, DECK2, 0], [-10.3, 10.6, DECK2, 0], [-4, 10.7, DECK2, 0], [.8, -5.8, LOOK2, 0], [2, -5.8, LOOK2, 0], [6.2, 10.3, RAMP2, 0], [10.7, 9.8, DECK2, 1], [-10.7, 9.8, DECK2, 3], [10.6, .5, DECK2, 1], [-10.6, .5, DECK2, 3], [10.3, 6, RAMP2, 1], [-10.3, 6, RAMP2, 3], [10.6, -.5, DECK2, 1], [-10.6, -.5, DECK2, 3], [10.3, -4, RAMP2, 1], [-10.3, -4, RAMP2, 3], [10.3, -10.6, DECK2, 2], [-10.3, -10.6, DECK2, 2], [10.3, -6, RAMP2, 1], [-10.3, -6, RAMP2, 3], [6, -10.3, RAMP2, 2], [-6, -10.3, RAMP2, 2], [1.6, -10.4, DECK2, 2], [-1.6, -10.4, DECK2, 2]] };
/* The Citadel: eight sides, so r counts quarter turns and a half (.5) lays a wall at 45 degrees. cut: how far x + z may go before the
   slanted walls. Its tiles are worked out from the walkable floor, see built(). */
const slant = (r, s) => [10 * (r === .5 || r === 1.5 ? 1 : -1) + s * Math.cos(r * Math.PI / 2), 10 * (r === .5 || r === 3.5 ? 1 : -1) - s * Math.sin(r * Math.PI / 2)];
const CITADEL = {
  id: 'citadel', n: 'Citadel', no: 3, half: 7, edge: 15.3, cut: 21.84, room: 'rm3', gz: 14, gate: 'gate2', gateW: 1.6, tough: 3400, floors: { ground: 0, court: COURT, rampart: RAMP2, deck: DECK2, innerRampart: INNER, keepRoof: ROOF3, lookout: LOOK3 },
  plan: [
    p('gatehouse3', 0, 14), p('swallhigh', 4, 14), p('swallhigh', -4, 14), p('archbridge', 0, 15.35), p('octR', 6, 14, 0), p('octL', -6, 14, 0), p('octR', 14, -6, 1), p('octL', 14, 6, 1), p('octRin', -6, -14, 2), p('octLin', 6, -14, 2), p('octR', -14, 6, 3), p('octL', -14, -6, 3),
    ...[1, 2, 3].flatMap(r => [-4, -2, 0, 2, 4].map(s => { const c = [0, 14], a = r === 1 ? [14, -s] : r === 2 ? [-s, -14] : [-14, s]; return p(s === -4 ? 'sriseL' : s === 4 ? 'sriseR' : s === 0 && r !== 2 ? 'swallopen' : s === 0 ? 'swall' : 'swallslit', a[0], a[1], r); })),
    ...[.5, 1.5, 2.5, 3.5].flatMap(r => [[-3, 'sriseL'], [-1, 'swall'], [1, 'swall'], [3, 'sriseR']].map(([s, id]) => p(id, ...slant(r, s), r))),
    p('stairs2', 12.3, 1.2, 1), p('stairs2', -12.3, 1.2, 1),
    // The inner ring, one storey up
    p('terrace', 0, 0), p('stairswide', 0, -1.4), p('innergate', 0, -4, 0, COURT), p('swall', 4, -4, 0, COURT), p('swall', -4, -4, 0, COURT), p('sqtower', 6, -4, 0, COURT), p('sqtower', -6, -4, 3, COURT),
    p('swallopen', 6, -6, 1, COURT), p('swall', 6, -8, 1, COURT), p('swallopen', 6, -10, 1, COURT), p('sdownR', 6, -12, 1, COURT), p('swall', -6, -6, 3, COURT), p('swall', -6, -8, 3, COURT), p('swallopen', -6, -10, 3, COURT), p('sdownL', -6, -12, 3, COURT), p('stairsinner', 3.17, -5.62, 0, COURT), p('keep3', 0, -10.75, 0, COURT),
    // The lower yard
    p('fountain', 0, 6), p('barracks2', -9.9, -3.1, 1), p('greathall', 9.85, -3.4, 3), p('storehouse', -9.4, 2, 1), p('armory', 9.3, 2.3, 3), p('stables', -8.3, 6.7, 1), p('workshop', 8.4, 6.6, 3), p('pavilion', -5.4, 9.9), p('stall', 6.3, 9.9, 2.5), p('gardenarch', -5.2, 1.2, 1), p('gardenarch', 5.2, 1.2, 1),
    p('brazier', 2.7, -.2), p('brazier', -2.7, -.2), p('brazier', 3.2, 12.2), p('brazier', -3.2, 12.2), p('planter', -4.2, -2.6), p('planter', 4.2, -2.6), p('planter', -3.2, -7.9, 0, COURT), p('planter', 3.2, -8.0, 0, COURT), p('tree', -8.2, -9.2), p('tree', 8.4, -9.0), p('tree', -6.2, 3.2)],
  hold: [-4, 4, 1.5, 3.8],
  yard: [2.6, 1.65, .7, 3.55, 4.5, 8.4, 9.35, 10.3, 7.45].flatMap(z => [[-1.95, z], [1.95, z], [-2.85, z], [2.85, z], [-3.75, z], [3.75, z]]).filter(q => Math.abs(q[0]) < 3 || q[1] < 10),
  posts: [[-2.3, 14.5, DECK2, 0], [2.3, 14.5, DECK2, 0], [-.75, 14.5, DECK2, 0], [.75, 14.5, DECK2, 0], [6.2, 14.7, DECK2, 0], [-6.2, 14.7, DECK2, 0], [-.95, -8.95, LOOK3, 0], [-.1, -8.95, LOOK3, 0], [10.2, 10.2, RAMP2, .5], [-10.2, 10.2, RAMP2, 3.5], [2.2, -3.75, INNER, 0], [-2.2, -3.75, INNER, 0], [14.7, 6.2, DECK2, 1], [-14.7, 6.2, DECK2, 3], [-.7, -3.75, INNER, 0], [.7, -3.75, INNER, 0], [10.9, 9.5, RAMP2, .5], [-10.9, 9.5, RAMP2, 3.5], [14.3, 2, RAMP2, 1], [-14.3, 2, RAMP2, 3], [4, -3.75, INNER, 0], [-4, -3.75, INNER, 0], [6, -4, INNER, 0], [-6, -4, INNER, 0], [14.3, -2, RAMP2, 1], [-14.3, -2, RAMP2, 3], [-2.7, -9.1, ROOF3, 0], [14.7, -6.2, DECK2, 1], [-14.7, -6.2, DECK2, 3], [2, -14.3, RAMP2, 2], [-2, -14.3, RAMP2, 2], [10.2, -10.2, RAMP2, 1.5], [-10.2, -10.2, RAMP2, 2.5]] };
const TIERS = { 1: OUTPOST, 2: FORTRESS, 3: CITADEL, 4: null, 5: null }, PLANS = [null, OUTPOST, FORTRESS, CITADEL];
/* The plan for a village: the best one drawn so far for its rank that has room on its site */
const tierOf = v => { for (let l = v.l; l > 0; l--) { const t = TIERS[l]; if (t && (!t.room || v[t.room])) return t; } return null; }, fort = v => v?.fo ? PLANS[v.fo] : null;

/* Quarter turns, plan to land and back */
const spin = (r, x, z) => r === 1 ? [z, -x] : r === 2 ? [-x, -z] : r === 3 ? [-z, x] : r ? [x * Math.cos(r * Math.PI / 2) + z * Math.sin(r * Math.PI / 2), z * Math.cos(r * Math.PI / 2) - x * Math.sin(r * Math.PI / 2)] : [x, z], out = (v, x, z) => { const q = spin(v.fr || 0, x, z); return [v.x + q[0], v.y + q[1]]; }, inn = (v, x, y) => spin((4 - (v.fr || 0)) % 4, x - v.x, y - v.y);
function placed(c, q) {
  if (q.r % 1) { // turned by an odd angle: a block keeps its own axes. cx cz the middle, hx hz half its size, k n its turn
    const [cx, cz] = spin(q.r, (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2), hx = (c.x1 - c.x0) / 2, hz = (c.z1 - c.z0) / 2, k = Math.cos(q.r * Math.PI / 2), n = Math.sin(q.r * Math.PI / 2), X = c.rad || Math.abs(hx * k) + Math.abs(hz * n), Z = c.rad || Math.abs(hx * n) + Math.abs(hz * k), o = { x0: cx + q.x - X, x1: cx + q.x + X, z0: cz + q.z - Z, z1: cz + q.z + Z, y0: c.y0 + q.y, y1: c.y1 + q.y, walk: c.walk }; if (c.rad) return { ...o, rad: c.rad }; Object.assign(o, { cx: cx + q.x, cz: cz + q.z, hx, hz, k, n }); if (c.ax) Object.assign(o, { ax: c.ax, a: c.a + q.y, b: c.b + q.y }); return o; }
  const a = spin(q.r, c.x0, c.z0), b = spin(q.r, c.x1, c.z1), o = { x0: Math.min(a[0], b[0]) + q.x, x1: Math.max(a[0], b[0]) + q.x, z0: Math.min(a[1], b[1]) + q.z, z1: Math.max(a[1], b[1]) + q.z, y0: c.y0 + q.y, y1: c.y1 + q.y, walk: c.walk }; if (c.rad) o.rad = c.rad;
  if (c.ax) { const d = spin(q.r, c.ax === 'x' ? 1 : 0, c.ax === 'z' ? 1 : 0), back = d[0] + d[1] < 0; o.ax = Math.abs(d[0]) > .5 ? 'x' : 'z'; o.a = (back ? c.b : c.a) + q.y; o.b = (back ? c.a : c.b) + q.y; } return o; }
const topAt = (c, x, z) => !c.ax ? c.y1 : c.hx ? c.a + (c.b - c.a) * Math.max(0, Math.min(1, c.ax === 'x' ? ((x - c.cx) * c.k - (z - c.cz) * c.n + c.hx) / (2 * c.hx) : ((x - c.cx) * c.n + (z - c.cz) * c.k + c.hz) / (2 * c.hz))) : c.a + (c.b - c.a) * Math.max(0, Math.min(1, c.ax === 'x' ? (x - c.x0) / (c.x1 - c.x0) : (z - c.z0) / (c.z1 - c.z0)));

/* ---------- Everything worked out once for a plan: bins for collision, a walkable graph for finding the way ---------- */
let QX = 0, QZ = 0; const closest = (c, x, z) => { // the point of a block nearest to x z, left in QX QZ
  if (c.rad) { const a = (c.x0 + c.x1) / 2, b = (c.z0 + c.z1) / 2, dx = x - a, dz = z - b, d = Math.hypot(dx, dz); if (d <= c.rad) { QX = x; QZ = z; } else { QX = a + dx / d * c.rad; QZ = b + dz / d * c.rad; } } else if (c.hx) { const dx = x - c.cx, dz = z - c.cz, a = Math.max(-c.hx, Math.min(c.hx, dx * c.k - dz * c.n)), b = Math.max(-c.hz, Math.min(c.hz, dx * c.n + dz * c.k)); QX = c.cx + a * c.k + b * c.n; QZ = c.cz - a * c.n + b * c.k; } else { QX = x < c.x0 ? c.x0 : x > c.x1 ? c.x1 : x; QZ = z < c.z0 ? c.z0 : z > c.z1 ? c.z1 : z; } };
const upon = (c, x, z, e = 0) => x >= c.x0 - e && x <= c.x1 + e && z >= c.z0 - e && z <= c.z1 + e && (!c.rad || Math.hypot(x - (c.x0 + c.x1) / 2, z - (c.z0 + c.z1) / 2) <= c.rad + e) && (!c.hx || Math.abs((x - c.cx) * c.k - (z - c.cz) * c.n) <= c.hx + e && Math.abs((x - c.cx) * c.n + (z - c.cz) * c.k) <= c.hz + e);
const CELL = .5, ready = new Map(), DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
function built(tier) {
  let K = ready.get(tier); if (K) return K; const HALF = tier.edge + 2.7, G = Math.round(HALF / CELL) * 2, NB = tier.half * 2 + 5, list = []; for (const q of tier.plan) for (const c of SHAPE[q.id] || []) list.push(placed(c, q)); const gate = placed(SHAPE[tier.gate][0], { x: 0, z: tier.gz, y: 0, r: 0 });
  const bins = Array.from({ length: NB * NB }, () => []); for (const c of list) for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) { const x = i * 2 - NB, z = j * 2 - NB; if (c.x1 > x - .5 && c.x0 < x + 2.5 && c.z1 > z - .5 && c.z0 < z + 2.5) bins[j * NB + i].push(c); }
  const H = [], X = [], Z = [], first = new Int32Array(G * G + 1); // floors of every cell, one after the other
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    first[j * G + i] = H.length; const x = (i + .5) * CELL - HALF, z = (j + .5) * CELL - HALF, near = list.filter(c => x > c.x0 - .3 && x < c.x1 + .3 && z > c.z0 - .3 && z < c.z1 + .3), at = [0]; for (const c of near) if (c.walk && upon(c, x, z, .01)) at.push(topAt(c, x, z));
    at.sort((a, b) => a - b); at.forEach((h, k) => { if (at[k + 1] - h < STEP) return; /* the step above carries him */ for (const c of near) { closest(c, x, z); if (Math.hypot(QX - x, QZ - z) < .3 && topAt(c, QX, QZ) > h + STEP - .02 && c.y0 < h + TALL) return; } H.push(h); X.push(x); Z.push(z); });
  } first[G * G] = H.length;
  const n = H.length, cell = new Int32Array(n), next = new Int32Array(n * 8).fill(-1); for (let c = 0; c < G * G; c++) for (let k = first[c]; k < first[c + 1]; k++) cell[k] = c;
  const to = (k, d) => { const c = cell[k], i = c % G + DX[d], j = (c / G | 0) + DZ[d]; if (i < 0 || j < 0 || i >= G || j >= G) return -1; const e = j * G + i; let b = -1, bd = .36; for (let m = first[e]; m < first[e + 1]; m++) { const q = Math.abs(H[m] - H[k]); if (q < bd) { bd = q; b = m; } } return b; };
  for (let k = 0; k < n; k++) { for (let d = 0; d < 4; d++) next[k * 8 + d] = to(k, d); for (let d = 4; d < 8; d++) if (next[k * 8 + (DX[d] > 0 ? 0 : 1)] >= 0 && next[k * 8 + (DZ[d] > 0 ? 2 : 3)] >= 0) next[k * 8 + d] = to(k, d); }
  if (!tier.tiles) { // which tiles are open yard: most of the tile can be walked on the ground, coming from the middle
    const at = (x, z) => ((z + HALF) / CELL | 0) * G + ((x + HALF) / CELL | 0), seen = new Uint8Array(n), Q = [first[at(.25, 1.25)]]; seen[Q[0]] = 1; for (const k of Q) for (let d = 0; d < 8; d++) { const m = next[k * 8 + d]; if (m >= 0 && !seen[m] && H[m] < .45) { seen[m] = 1; Q.push(m); } }
    const h = tier.half; tier.tiles = Array.from({ length: h * 2 + 1 }, (_, j) => Array.from({ length: h * 2 + 1 }, (_, i) => { let c = 0, mid = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const e = at((i - h) * 2 - .75 + a * .5, (j - h) * 2 - .75 + b * .5); for (let k = first[e]; k < first[e + 1]; k++) if (seen[k]) { c++; if (a % 3 && b % 3) mid++; break; } } return mid > 2 && c > 9 || i === h && j === h ? '.' : '#'; }).join('')); }
  ready.set(tier, K = { G, HALF, NB, tier, list, bins, gate, H, X, Z, first, cell, next, n, floods: new Map() }); return K;
}
function spotOn(K, x, z, h) { // the walkable cell someone at this place is on, or the closest one
  const { G, HALF } = K, ci = Math.max(0, Math.min(G - 1, (x + HALF) / CELL | 0)), cj = Math.max(0, Math.min(G - 1, (z + HALF) / CELL | 0)); let b = -1, bd = 1e9; for (let r = 0; r < 4; r++) { for (let j = Math.max(0, cj - r); j <= Math.min(G - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(G - 1, ci + r); i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue; const e = j * G + i; for (let k = K.first[e]; k < K.first[e + 1]; k++) { const d = Math.hypot(K.X[k] - x, K.Z[k] - z) + Math.abs(K.H[k] - h) * 2; if (d < bd) { bd = d; b = k; } } } if (b >= 0 && bd < 1.1 + r * .5) return b; } return b; }
function flow(K, goal) { // steps to the goal from everywhere, straight 5, slanted 7
  let D = K.floods.get(goal); if (D) return D; if (K.floods.size > 500) K.floods.clear(); D = new Uint16Array(K.n).fill(65535); D[goal] = 0; const Q = [[goal]]; for (let c = 0; c < Q.length; c++) { const l = Q[c]; if (!l) continue; for (const k of l) { if (D[k] !== c) continue; for (let d = 0; d < 8; d++) { const m = K.next[k * 8 + d], v = c + (d < 4 ? 5 : 7); if (m >= 0 && D[m] > v) { D[m] = v; (Q[v] ||= []).push(m); } } } } K.floods.set(goal, D); return D; }
function direct(K, a, b) { // can you walk straight from one cell to the other
  const { G, HALF } = K, n = Math.ceil(Math.hypot(K.X[b] - K.X[a], K.Z[b] - K.Z[a]) / .22); let h = K.H[a]; for (let i = 1; i <= n; i++) { const x = K.X[a] + (K.X[b] - K.X[a]) * i / n, z = K.Z[a] + (K.Z[b] - K.Z[a]) * i / n, e = ((z + HALF) / CELL | 0) * G + ((x + HALF) / CELL | 0); let ok = false; for (let k = K.first[e]; k < K.first[e + 1]; k++) if (Math.abs(K.H[k] - h) < .36) { h = K.H[k]; ok = true; break; } if (!ok) return false; } return Math.abs(h - K.H[b]) < .3; }

/* ---------- Where outposts stand on a land ---------- */
const lists = new WeakMap(), forts = S => lists.get(S.map) || [], zone = (S, x, y, k = 2.2) => { for (const v of forts(S)) if (Math.abs(x - v.x) < v.fe + k && Math.abs(y - v.y) < v.fe + k) return v; return null; };
const inside = (v, x, y, k = 0) => { const a = Math.abs(x - v.x), b = Math.abs(y - v.y); return a < v.fe + k && b < v.fe + k && (!v.fc || a + b < v.fc + k * 1.4); }; // v.fe: steps to the outer face of its walls, k: so much further out
/* Is there room for the walls, and which way can the gate look? Towards the bottom of the map first. 0: no room. */
function site(S, v) {
  if (v.hill && !(S.gen > 3)) return 0; const cx = v.x / T | 0, cy = v.y / T | 0, at = (a, b) => { const x = cx + a, y = cy + b; return x < 0 || y < 0 || x >= N || y >= N ? SEA : S.map[y * N + x]; }, bad = t => t === SEA || t === RIVER || t === BRIDGE || t === CLIFF;
  if (S.vil.some(o => o !== v && Math.max(Math.abs(o.x - v.x), Math.abs(o.y - v.y)) < 26 && (o.i < v.i || o.hill))) return 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (Math.abs(a) + Math.abs(b) < 8 && bad(at(a, b))) return 0;
  for (const r of v.hill && v.i !== 4 ? [1, 3] : [0, 1, 3, 2]) { let ok = true; for (let k = 5; k < 8 && ok; k++) for (let j = -1; j <= 1; j++) { const [a, b] = spin(r, j, k); if (bad(at(a, b))) ok = false; } if (ok) return r + 1; } return 0;
}
/* Room for the bigger plan on the same spot, with the gate looking the same way. Its corner towers may stand in the shallows. */
function roomy2(S, v) {
  if (!v.fit || v.hill && torNow()?.flat < 14) return 0; const cx = v.x / T | 0, cy = v.y / T | 0, at = (a, b) => { const x = cx + a, y = cy + b; return x < 0 || y < 0 || x >= N || y >= N ? SEA : S.map[y * N + x]; }, bad = t => t === SEA || t === RIVER || t === BRIDGE || t === CLIFF; if (S.vil.some(o => o !== v && Math.max(Math.abs(o.x - v.x), Math.abs(o.y - v.y)) < (o.fit ? 26.5 : o.hill ? 24 : 17.5))) return 0;
  for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (Math.abs(a) + Math.abs(b) < 9 && bad(at(a, b))) return 0; for (let k = 6; k < 8; k++) for (let j = -1; j <= 1; j++) if (bad(at(...spin(v.fr || 0, j, k)))) return 0; return 1;
}
function roomy3(S, v) { // and for the eight-sided one. No mountain top is wide enough
  if (!v.fit || v.hill) return 0; const cx = v.x / T | 0, cy = v.y / T | 0, bad = (a, b) => { const x = cx + a, y = cy + b, t = x < 0 || y < 0 || x >= N || y >= N ? SEA : S.map[y * N + x]; return t === SEA || t === RIVER || t === BRIDGE || t === CLIFF; }; if (S.vil.some(o => o !== v && Math.max(Math.abs(o.x - v.x), Math.abs(o.y - v.y)) < 34)) return 0;
  for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (Math.abs(a) + Math.abs(b) < 11 && bad(a, b)) return 0; for (let k = 8; k < 10; k++) for (let j = -1; j <= 1; j++) if (bad(...spin(v.fr || 0, j, k))) return 0; return 1;
}
/* Keeps the map in step with what stands on it. The rest of the game reads built-over tiles as solid, so long routes go through the gate. */
function works(S) {
  if (!S.map || !S.vil) return false; let m = null; const put = (v, a, b, t) => { const x = (v.x / T | 0) + a, y = (v.y / T | 0) + b; if (x >= 0 && y >= 0 && x < N && y < N) (m ||= S.map.slice())[y * N + x] = t; }, get = (v, a, b) => { const x = (v.x / T | 0) + a, y = (v.y / T | 0) + b; return x < 0 || y < 0 || x >= N || y >= N ? SEA : (m || S.map)[y * N + x]; };
  for (const v of S.vil) if (v.fit == null) { v.fit = site(S, v); if (v.fit) { v.fr = v.fit - 1; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const t = get(v, a, b); if ((t === ROCK || t === WOOD) && Math.abs(a) + Math.abs(b) < 11) put(v, a, b, GRASS); } } }
  for (const v of S.vil) {
    if (v.rm2 == null) { v.rm2 = roomy2(S, v); if (v.rm2) for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) { const t = get(v, a, b); if ((t === ROCK || t === WOOD) && Math.abs(a) + Math.abs(b) < 13) put(v, a, b, GRASS); } }
    if (v.rm3 == null) { v.rm3 = roomy3(S, v); if (v.rm3) for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const t = get(v, a, b); if ((t === ROCK || t === WOOD) && Math.abs(a) + Math.abs(b) < 14) put(v, a, b, GRASS); } }
    const P = v.fit ? tierOf(v) : null, want = P ? P.no : 0; if (P) { v.fe = P.edge; v.fc = P.cut || 0; if (!P.tiles) built(P); } if (want === (v.fo || 0)) continue; const old = v.fo; v.fo = want; v.shut = 0; v.gp = 0; v.gh = null; if (S.time > 0) (S.raised ||= []).push({ e: 'raised', v: v.i, x: v.x, y: v.y, was: old || 0 });
    if (old || want) for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (get(v, a, b) === WALL || (!old && get(v, a, b) === HOUSE && Math.abs(a) < 5 && Math.abs(b) < 5)) put(v, a, b, GRASS);
    if (want) { const g = P.tiles, h = P.half; for (let b = -h; b <= h; b++) for (let a = -h; a <= h; a++) { const [x, y] = spin(v.fr, a, b); put(v, x, y, g[b + h][a + h] === '#' ? WALL : GRASS); } }
    else { for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (get(v, a, b) === WALL) put(v, a, b, GRASS); put(v, 0, 0, HOUSE); for (const [a, b] of huts(v.i)) put(v, a, b, HOUSE); }
  }
  if (m) S.map = m; if (!lists.has(S.map)) lists.set(S.map, S.vil.filter(v => v.fo)); return !!m;
}

/* ---------- Bodies ---------- */
/* Keeps a body out of the walls and on the right floor. u.h is how high he stands above the land. */
function collide(S, u) {
  const v = zone(S, u.x, u.y, 2.6); if (!v) { if (u.h) u.h = 0; return; } const F = fort(v), K = built(F), NB = K.NB, bin = () => K.bins[Math.max(0, Math.min(NB - 1, (z + NB) / 2 | 0)) * NB + Math.max(0, Math.min(NB - 1, (x + NB) / 2 | 0))]; let [x, z] = inn(v, u.x, u.y), h = u.h || 0; const x0 = x, z0 = z;
  for (let turn = 0; turn < 2; turn++) { const L = bin(), shut = (v.gp || 0) > .4 && Math.abs(x) < 2.3 && z > F.gz - 1; let hit = false;
    for (let i = shut ? -1 : 0; i < L.length; i++) { const c = i < 0 ? K.gate : L[i]; if (c.y0 >= h + TALL || c.y1 <= h + STEP) continue; closest(c, x, z); const qx = QX, qz = QZ, dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz); if (d >= GIRTH || topAt(c, qx, qz) <= h + STEP) continue; hit = true;
      if (d > .001) { x = qx + dx / d * GIRTH; z = qz + dz / d * GIRTH; } else if (c.rad) { const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2, a = x - mx, b = z - mz, e = Math.hypot(a, b) || 1; x = mx + (a || .01) / e * (c.rad + GIRTH); z = mz + b / e * (c.rad + GIRTH); } else { const a = x - c.x0, b = c.x1 - x, e = z - c.z0, f = c.z1 - z, m = Math.min(a, b, e, f); if (m === a) x = c.x0 - GIRTH; else if (m === b) x = c.x1 + GIRTH; else if (m === e) z = c.z0 - GIRTH; else z = c.z1 + GIRTH; } }
    if (!hit) break; }
  let f = 0; for (const c of bin()) if (c.walk && upon(c, x, z)) { const t = topAt(c, x, z); if (t > f && t <= h + STEP) f = t; }
  u.h = f >= h ? f : Math.max(f, h - 8 * DT); if (x !== x0 || z !== z0) [u.x, u.y] = out(v, x, z);
}
const perched = u => (u.h || 0) > .3;

/* ---------- Finding the way ---------- */
/* Which way to walk next. Returns null when no outpost is involved and the ordinary map route will do. */
function way(S, u, gx, gy, gh = 0) {
  const v = zone(S, u.x, u.y); if (!v) return null; const within = inside(v, u.x, u.y, .3) || perched(u), g = zone(S, gx, gy) === v; if (!g && !within) return null; if (g && !within && !inside(v, gx, gy)) return null;
  const K = built(fort(v)), [x, z] = inn(v, u.x, u.y), a = spotOn(K, x, z, u.h || 0); let q; if (g) q = inn(v, gx, gy); else { q = [0, v.fe + 2]; gh = 0; } let b = spotOn(K, q[0], q[1], gh); if (a < 0 || b < 0) return null; const D = flow(K, b); if (D[a] === 65535) return null;
  let tx = q[0], tz = q[1]; if (a !== b) { const l = [a]; let k = a; for (let i = 0; i < 9 && k !== b; i++) { let m = -1, d = D[k]; for (let e = 0; e < 8; e++) { const o = K.next[k * 8 + e]; if (o >= 0 && D[o] < d) { d = D[o]; m = o; } } if (m < 0) break; l.push(k = m); } let i = l.length - 1; while (i > 1 && !direct(K, a, l[i])) i--; if (l[i] !== b) { tx = K.X[l[i]]; tz = K.Z[l[i]]; } }
  const p = out(v, tx, tz), dx = p[0] - u.x, dy = p[1] - u.y, d = Math.hypot(dx, dy); return d < .02 ? [0, 0] : [dx / d, dy / d];
}
const head = (S, u, gx, gy, gh = 0) => way(S, u, gx, gy, gh) || steer(S.map, u.x, u.y, gx, gy);
function sight(S, u, gx, gy, gh = 0) { // nothing in the way, he can walk straight there
  const v = zone(S, u.x, u.y), g = zone(S, gx, gy); if (!v && !g) return clearPath(S.map, u.x, u.y, gx, gy); if (v && v === g && (inside(v, u.x, u.y, .3) || inside(v, gx, gy, .3))) { const K = built(fort(v)), a = spotOn(K, ...inn(v, u.x, u.y), u.h || 0), b = spotOn(K, ...inn(v, gx, gy), gh); return a >= 0 && b >= 0 && direct(K, a, b); }
  return !perched(u) && clearPath(S.map, u.x, u.y, gx, gy);
}
/* A blow cannot pass a wall, or reach someone a floor above */
function parted(S, a, b) {
  if (Math.abs((a.h || 0) - (b.h || 0)) > 1.05) return true; const v = zone(S, a.x, a.y); if (!v) return false; const i = inside(v, a.x, a.y, -.4), j = inside(v, b.x, b.y, -.4); if (i === j || (a.h || 0) > 1.4) return false; const p = inn(v, a.x, a.y), q = inn(v, b.x, b.y); return !((v.gp || 0) < .4 && Math.abs(p[0]) < fort(v).gateW + .4 && Math.abs(q[0]) < fort(v).gateW + .4 && p[1] > 0 && q[1] > 0);
}
/* Where a man waits below while his leader is up on a wall or in a house */
function below(S, x, y, h) { const v = zone(S, x, y); if (!v || !inside(v, x, y) || !(h > .3) && !solid(S.map[tileOf(x, y)])) return null; const [a, b] = inn(v, x, y), q = fort(v).hold; return out(v, Math.max(q[0], Math.min(q[1], a)), Math.max(q[2], Math.min(q[3], b))); }
/* Where a long route starts for somebody who stands on a wall or in a house: the yard beside him */
const footing = (S, u) => below(S, u.x, u.y, u.h || 0) || [u.x, u.y];
const faceOf = (v, r) => { const a = Math.PI / 2 * (1 - (r + (v.fr || 0)) % 4); return a < -Math.PI ? a + Math.PI * 2 : a; };
/* The i-th place on the walls, and the i-th place in the yard: [x, y, facing, height] */
const postAt = (v, i) => { const q = fort(v).posts[i]; return q ? [...out(v, q[0], q[1]), faceOf(v, q[3]), q[2]] : null; }, yardAt = (v, i) => { const l = fort(v).yard, q = l[i % l.length]; return [...out(v, q[0], q[1] + (i / l.length | 0) * .45), faceOf(v, 0), 0]; };

/* ---------- The gate ---------- */
const tough = v => fort(v)?.tough || 1800, gateAt = v => out(v, 0, v.fe - .5); // tough: how much battering its gate takes
function gates(S, U) {
  for (const v of forts(S)) {
    v.brk = Math.max(0, (v.brk || 0) - DT); if (!v.shut && !(v.gp > 0)) continue; const [x, y] = gateAt(v); let friend = 0, danger = 0;
    if (v.shut) for (const u of U) { if (u.sea) continue; const d = Math.hypot(u.x - x, u.y - y); if (d < 2.8 && !foe(S, u.t, v.o) && (u.h || 0) < 1) friend = 1; else if (d < 7 && foe(S, u.t, v.o)) danger = 1; }
    const down = v.shut && (!friend || danger), was = v.gp || 0; v.gp = Math.max(0, Math.min(1, was + (down ? 1 : -1) * DT / 1.1)); if (v.shut && !danger && !(v.alarm > 0)) v.gh = Math.min(tough(v), (v.gh ?? tough(v)) + 40 * DT);
  }
}
function batter(S, v, dmg, by) { v.gh = (v.gh ?? tough(v)) - dmg; const [x, y] = gateAt(v); S.ev.push({ e: 'thud', x, y, v: v.i, t: by }); if (v.gh > 0) return; v.shut = 0; v.gp = 0; v.brk = 25; v.gh = null; S.ev.push({ e: 'gatebroke', x, y, v: v.i, t: v.o, by }); }
/* The barred gate somebody stands in front of, if it is an enemy's */
function barred(S, u) { const v = zone(S, u.x, u.y, 3.1); if (!v || !((v.gp || 0) > .4) || !foe(S, v.o, u.t)) return null; const [x, z] = inn(v, u.x, u.y); return Math.abs(x) < fort(v).gateW + .8 && z > v.fe - .3 && z < v.fe + 2.6 ? v : null; }

export { SHAPE, TIERS, OUTPOST, tierOf, fort, forts, zone, inside, works, built, placed, topAt, collide, perched, way, head, sight, parted, below, footing, postAt, yardAt, gates, gateAt, batter, barred, out as fortOut, inn as fortIn, spotOn, flow, tough, PLANS, FORTRESS, CITADEL };
