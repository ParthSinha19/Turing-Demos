# Machine Learning Lab: The Classification Challenge

A browser game in which children join the Glasshouse Institute and teach a robot, Dot, to classify things:
explore → prepare → train → test → investigate → improve → report.

## Run it

No build step, no install, no backend.

```bash
npm start          # or: python3 -m http.server 8000
npm test           # engine and mission tests (Node 20+)
```

Open <http://localhost:8000>. Opening `index.html` as a file will not work, because browsers block module and CSV loading from `file://`.

On GitHub Pages the existing workflow copies this folder as it is (`package.json` has no `build` script). All paths are relative.

## For teachers

`teacher.html` (linked from the title screen) has objectives, timings, misconceptions, assessment and discussion notes for every level and mission.
`./?unlock=all` opens every mission for the profile you then use.
Reports print, or save as PDF, from the report screen.

See [HANDOVER.md](HANDOVER.md) for architecture, testing and limitations, and [datasets/README.md](datasets/README.md) for data sources.

## Motion and the 3D landing page

- `js/world/landing.js` draws the title-screen dome with Three.js. The parts it needs are bundled in
  `vendor/three.min.js` (MIT, see `vendor/THREE-LICENSE`), so nothing is fetched from another site and
  there is still no build step. Without WebGL the title screen shows a painted background and works as before.
- `js/ui/motion.js` and the `--ease-*` tokens in `css/game.css` hold the transitions. Keyboard actions do not
  animate, and "reduce motion" keeps fades while removing movement.
