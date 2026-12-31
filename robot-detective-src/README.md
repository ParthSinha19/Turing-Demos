# Robot Detective

A 3D detective adventure in which pupils in Years 3–8 teach a robot to recognise creature families. No backend, accounts or AI API calls; progress stays in the browser.

## Status

All six levels are playable, each with its own surroundings, a three-step tutorial, points and stars, and a timed alien-sorting game. Headquarters is the level map. See [`docs/stage-a-handover.md`](docs/stage-a-handover.md).

## Develop

Requires Node.js 20+.

```bash
npm install
npm run dev
npm test
npm run bench   # classifier scenarios
npm run build   # writes ../robot-detective, served at /Turing-Demos/robot-detective/
```

The built folder is committed: rebuild and commit it with any source change.

## Layout

| Folder | Holds |
|---|---|
| `src/learning` | Creatures, families, decision tree, nearest neighbour, evaluation |
| `src/missions` | `build.ts` makes a level from a recipe: hidden clue, families, names |
| `src/game`, `src/save` | State and local storage (`robot-detective-v2`) |
| `src/world` | React Three Fiber scenes, movement, quality presets, map view |
| `src/labs`, `src/helper`, `src/tutorial`, `src/teacher` | Panels and teaching content |
| `src/app`, `src/brand` | Screens and Turing Education branding |

The classifiers only see eight features: colour, eyes, antennae, horns, tail, pattern, body shape and limbs.
