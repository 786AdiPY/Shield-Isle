# Shield Isles: Level 3 Citadel kit

Everything the Level 3 Citadel is built from, as separate GLB files, exported from the same code that draws it in the game.

## Folders

| Folder | What is in it |
|---|---|
| `visual/` | 68 pieces: outer walls with diagonal corners and round towers, higher inner walls, square towers, main gatehouse and portcullis, inner gate arch, stone bridge, terrace, grand stairs, keep, great hall, armory, barracks, stables, workshop, storehouse, pavilion, fountain, garden arch, props and plants |
| `collision/` | A matching collision mesh for every built piece, same file name. Plants have none |
| `citadel/citadel.glb` | The whole citadel, assembled |
| `citadel/citadel_far.glb` | The light version for distant views, about a third of the triangles |
| `citadel/citadel_collision.glb` | Collision for the whole citadel |
| `citadel/layout.json` | Where each piece stands, guard posts on the walls, places in the yard |
| `textures/` | The 19 seamless material tiles as PNG |

The assembled file leaves out what the game draws separately: the ground, the water and the leaves. Trees in it are bare. Add `tree_leaves` or `blossom_leaves` to them, and `ivy`, `shrub`, `flowers`, `reeds` and `lilies` where you want green.

## Measurements

- One module is 2 units. Every piece snaps to it.
- Y is up. The gate looks towards +Z. Pieces turn in quarter circles around Y. The diagonal walls stand at 45 degrees, so their `r` in `layout.json` ends in .5.
- A soldier is about 1.3 units tall and 0.7 wide.
- Floors: ground 0, inner court 1.6, outer rampart 2.6, high deck 3.5, inner rampart 4.2, keep roof 7.0, lookout 8.9.
- Steps up to 0.55 can be walked. Every stair and ramp stays under that.

The keep stands on the raised inner court. Inside it are the great hall, the library above it, the roof and the lookout, all joined by real stairs.

## Collision meshes

Mesh names tell you what they do: `floor_*` can be stood on, `ramp_*` can be walked up, `block_*` is solid. The same flag is stored in `extras.walkable`. The gate is not part of the assembled collision file, because it opens and closes. Use `collision/gate2.glb` for it.

## Materials

`stone`, `weathered_stone`, `moss`, `timber`, `plank`, `plaster`, `terracotta`, `cobblestone`, `dirt`, `metal`, `cloth`, `straw`, `window_glow`, `reinforced_stone`, `carved_stone`, `slate`, and `foliage` for the plants. They keep the same name in every file and in the other castle kits, so an engine can merge them into one shared set. `cloth` is white: tint it with the team colour.

## Upgrading between levels

All levels share the same module, scale, materials and origin. The origin is the middle of the castle, so a higher level can replace a lower one at the same spot. The Citadel needs a clear square of about 40 units including the water.
