# Wild Detectives — Wildwood Sanctuary

A cozy, third-person 3D wildlife investigation game built with React, Three.js, React Three Fiber, and TanStack Start. Explore four biomes, discover 18 animal species, solve nine investigations, and teach Oliver the Wildlife Scanner to recognise animal groups.

## Getting started

Requirements: Node.js 20.19+ (or 22.12+) and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build and serve it locally:

```sh
npm run build
npm run preview
```

## Controls

- **Desktop:** WASD or arrow keys to move; drag the mouse on the world to rotate the camera. Click a nearby animal to read its field note, or a nearby glowing station to start an investigation.
- **Tutorial:** Oliver guides a new player through the basics and the first four cases (`src/data/tutorial.ts`). It can be skipped, and **How to play** replays it.
- **Animals:** jointed rigs in `src/game/animals/`; body plans are in `species.ts` and movement is the pure function in `motion.ts`.
- **Teachers:** [teacher notes](public/teacher-notes.html) are linked from the title screen and journal.
- **Touch devices:** Use the on-screen directional pad to move and drag the world to rotate the camera. Tap nearby animals and stations to interact.
- **Journal:** Track discovered species, completed investigations, badges, and rewards. Progress and scanner training data are saved in the browser.

## Project checks

```sh
npm run typecheck
npm run test
npm run lint
npm run build
```

The automated tests cover route matching, animal curriculum data, unique habitat rosters, the explainable k-nearest-neighbour classifier, spawn spacing/safety, and terrain/biome calculations, puzzle solvability, and that no two objects in the world share ground (`src/game/world/layout.ts`).
