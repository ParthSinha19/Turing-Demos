# The City That Thinks

A browser game that teaches graph theory through an isometric city. Static files only: no backend, no build step.

## Run
- Locally: `python3 -m http.server 8000` then open http://localhost:8000
- GitHub Pages: push this folder to a repo and enable Pages (root). All paths are relative.
- Teachers: add `?unlock=all` to the URL to unlock every mission.

## Structure
- `js/core/` graph.js (Graph, validation), algorithms.js (BFS, DFS, Dijkstra, A*, Prim, Kruskal, components, cycles), vm.js (block interpreter). No DOM.
- `js/maps/cityMap.js` the city: districts, nodes, weighted/directed roads.
- `js/levels/` one file per chapter, registered explicitly in `index.js`; `checks.js` validates block programs.
- `js/blocks/` block definitions, reference solutions, drag-and-drop editor.
- `js/render/` 3D projected canvas renderer (lit boxes, gradients, roads, traffic).
- `js/game/` level flow, Explorer tasks, progress (localStorage), audio.
- `tests/` run with `node tests/levels.mjs && node tests/vmtest.mjs`.

## Adding content
New road/place: edit `cityMap.js`. New level: add an object to a chapter file (see chapter2.js). New chapter: create `chapterN.js` and import it in `levels/index.js`. Bad node/road references are reported on load and by the tests.

## Controls
Drag to rotate and tilt, wheel/pinch to zoom, double-click to reset. Keyboard: N/P cycle places, Enter choose, arrows rotate, +/- zoom.
