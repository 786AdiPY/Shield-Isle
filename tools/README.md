# Tools

- `blender/`: Python scripts for Blender 5.3 (as the `bpy` module) that model, bake and export the commander, the soldiers and the archer into `hero/`. Order: `build`, `finish`, `export` for the commander; `men`, `finish_men`, `arch`, `finish_arch`, `export_men` for the soldiers. The paths at the top of each file point to the machine they were written on.
- `motion/`: turns the Mixamo walk and run found in the three.js sample character `Xbot.glb` (three.js r147, `examples/models/gltf`) into the tables in `gait.js`. The character file itself is not included.
- `pwa/`: builds the installable offline copy.
