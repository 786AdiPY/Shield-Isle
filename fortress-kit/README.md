# Shield Isles: Level 2 Fortress kit

Everything the Level 2 Fortress is built from, as separate GLB files, exported from the same code that draws it in the game.

## Folders

| Folder | What is in it |
|---|---|
| `visual/` | 51 pieces: stone walls, corner, curve and T-junction, round towers, bastion, gatehouse, gate, drawbridge, stairs, two-storey keep, barracks, armory, workshop, storehouse, cottage, props and plants |
| `collision/` | A matching collision mesh for every built piece, same file name. Plants have none |
| `fortress/fortress.glb` | The whole fortress, assembled |
| `fortress/fortress_far.glb` | The light version for distant views, about a third of the triangles |
| `fortress/fortress_collision.glb` | Collision for the whole fortress |
| `fortress/layout.json` | Where each piece stands, guard posts on the walls, places in the yard |
| `textures/` | The 16 seamless material tiles as PNG |

The assembled file leaves out what the game draws separately: the ground, the water and the leaves. Trees in it are bare. Add `tree_leaves` or `blossom_leaves` to them, and `ivy`, `shrub`, `flowers`, `reeds` and `lilies` where you want green.

## Measurements

- One module is 2 units. Every piece snaps to it.
- Y is up. The gate looks towards +Z. Pieces turn in quarter circles around Y.
- A soldier is about 1.3 units tall and 0.7 wide.
- Floors: ground 0, rampart 2.6, high deck 3.5 (towers, gatehouse), keep roof 5.2.
- Steps up to 0.55 can be walked. Every stair and ramp stays under that.

## Collision meshes

Mesh names tell you what they do: `floor_*` can be stood on, `ramp_*` can be walked up, `block_*` is solid. The same flag is stored in `extras.walkable`. The gate is not part of the assembled collision file, because it opens and closes. Use `collision/gate2.glb` for it.

## Materials

`stone`, `weathered_stone`, `moss`, `timber`, `plank`, `plaster`, `terracotta`, `cobblestone`, `dirt`, `metal`, `cloth`, `straw`, `window_glow`, and `foliage` for the plants. They keep the same name in every file and in the other castle kits, so an engine can merge them into one shared set. `cloth` is white: tint it with the team colour.

## Upgrading between levels

All levels share the same module, scale, materials and origin. The origin is the middle of the castle, so a higher level can replace a lower one at the same spot. The Fortress needs a clear square of about 34 units including the water.
