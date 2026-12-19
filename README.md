# kid

A small animal on a large hill. A real-time 3D scene: a path round a hill of wind-blown grass at sunset, with a ruined arch, standing stones, boulders, a dead tree and a cliff edge. Kid is a rigged, animated 3D model.

Plain files, no build step. Serve the folder with any static server and open `index.html`.

- `js/main.js`  terrain, grass, lighting, models, camera, controls, the lens pass
- `js/audio.js` sound; `audio/day.mp3` is the score
- `glb/`        the models as glTF JSON (geometry embedded as base64) plus WebP textures: kid (walk), kid_idle (idle clip), stone, arch, tree, boulder
- `img/`        sky.jpg (360 sky), env.jpg (lighting), grass/dirt/rock textures, k1-5 pictures

three.js r170 is loaded from jsDelivr. The font is Cormorant Garamond (SIL Open Font License).
To add links, fill in the contract address, Buy and X buttons under "the coin" in `index.html`.
