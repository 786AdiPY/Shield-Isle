# Shield Isles: Level 1 Outpost kit

Everything the Level 1 Outpost is built from, as separate GLB files, exported from the same code that draws it in the game.

## Folders

| Folder | What is in it |
|---|---|
| `visual/` | 50 pieces: walls, corner, towers, gatehouse, gate, drawbridge, stairs, ramp, ladder, doors, windows, roofs, keep, houses, props and plants |
| `collision/` | A matching collision mesh for every built piece, same file name. Plants have none |
| `outpost/outpost.glb` | The whole outpost, assembled |
| `outpost/outpost_far.glb` | The light version for distant views, about a quarter of the triangles |
| `outpost/outpost_collision.glb` | Collision for the whole outpost |
| `outpost/layout.json` | Where each piece stands, guard posts on the walls, places in the yard |
| `textures/` | The 13 seamless material tiles as PNG |

## Measurements

- One module is 2 units. Every piece snaps to it.
- Y is up. The gate looks towards +Z. Pieces turn in quarter circles around Y.
- A soldier is about 1.3 units tall and 0.7 wide.
- Floors: ground 0, rampart 2.0, high deck 2.9 (towers, gatehouse, keep roof), lookout 4.5.
- Steps up to 0.55 can be walked. Every stair and ramp stays under that.

## Collision meshes

Mesh names tell you what they do: `floor_*` can be stood on, `ramp_*` can be walked up, `block_*` is solid. The same flag is stored in `extras.walkable`.

## Materials

`stone`, `weathered_stone`, `timber`, `plaster`, `terracotta`, `cobblestone`, `dirt`, `grass`, `ivy`, `metal`, `cloth`, `straw`, `window_glow`, and `foliage` for the plants. They keep the same name in every file, so an engine can merge them into one shared set. `cloth` is white: tint it with the team colour.

## Adding a new castle level

1. Add new pieces to `kit.js` and their collision shapes, under the same name, to `sim/fort.js`.
2. Add a plan (pieces, blocked tiles, posts, yard) to `TIERS` in `sim/fort.js`.

Walkable floors and paths are worked out from the collision shapes, so they need no extra work.
