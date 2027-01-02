# Tools

- `blender/`: Python scripts for Blender 5.3 (as the `bpy` module) that model, bake and export the commander, the soldiers and the archer into `hero/`. Order: `build`, `finish`, `export` for the commander; `men`, `finish_men`, `arch`, `finish_arch`, `export_men` for the soldiers. The paths at the top of each file point to the machine they were written on.
- `blender/` for the cavalry: `horse` models the horse, the rider and the lance, `finish_cav` bakes and paints them, `export_cav` writes `hero/cav.json` and the two `hero/e-*.webp` pictures, `shot_c` renders a test view.
- `motion/`: turns the Mixamo walk and run found in the three.js sample character `Xbot.glb` (three.js r147, `examples/models/gltf`) into the tables in `gait.js`. The character file itself is not included.
- `pwa/`: builds the installable offline copy. `play-on-wifi.mjs` (Node 18 or newer, no packages to install) serves that copy on a home network and passes messages between the players; `play-on-wifi.bat` starts it on Windows. `HOW-TO-HOST.md` has the steps.

## sound

`voice.py` holds synthesised singers, horns, strings, drums and a room. `cry.py` makes `sounds/warcry.mp3` with it, `score.py` the trailer's score. `meas.py` prints a sound's level by band over time. The drums and the crowd come from `sounds/foley.mp3`, first decoded to a mono 44.1 kHz WAV.

## film

Films the trailer inside the running game, one picture at a time. `rig.js` turns the page into a film set, `scenes.js` holds the four scenes and their cameras, `film.py` records one scene, `cut.sh` grades and joins them and adds the score. `cut_tall.sh` does the same for the upright 1080 x 1920 version, with the upright cameras in `scenes.js`.
