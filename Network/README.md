# The World Is a Network — Agent 4 integrated project

This repository combines the three specialist deliverables into a single workspace while preserving their ownership boundaries:

- `engine/` — Agent 1's framework-independent TypeScript graph, algorithms, geometry, simulation and assessment engine.
- `curriculum/` — Agent 2's six-world, 36-level data set, schemas and learning documentation.
- `frontend/` — Agent 3's React / Three.js / React Three Fiber game experience and visual environments.
- `integration/` — Agent 4's real-engine adapter, curriculum bridge, event normalisation and integration tests.

The real engine and real curriculum are the default frontend configuration. The original frontend mock implementation remains available for development with `VITE_GAME_MOCK_MODE=true`.

## Requirements

- Node.js 22 or a compatible current LTS release.
- npm 10 or newer.
- Python 3 for the Agent 2 curriculum validator.

## Install and run

From the repository root:

```sh
npm install
npm run build:engine
npm run build:curriculum
npm run build:integration
npm run dev
```

The frontend dev server is provided by Agent 3's Vite / TanStack project. `npm run build` runs the three TypeScript builds followed by the frontend production build.

To run the mock presentation rather than real integration, set `VITE_GAME_MOCK_MODE=true` in the frontend environment before starting Vite.

## Verification commands

```sh
npm run test:engine       # Agent 1 unit tests
npm run test:curriculum   # Agent 2 schema and curriculum validation
npm run test:integration  # Agent 4 adapter and representative mission tests
npm run test:frontend     # Agent 3 frontend component tests
```

`npm test` runs all four suites. See `INTEGRATION_TESTS.md` for the checks actually run in this handover and the frontend build limitation encountered in the current environment.

## Integration documents

- `PROJECT_STATUS.md` — current completion / acceptance status.
- `INTEGRATION_DECISIONS.md` — adapter and compatibility choices.
- `INTEGRATION_TESTS.md` — actual executed checks and results.
- `FINAL_HANDOVER.md` — setup, operation, limitations and remaining work.
- `PROJECT_CONTRACT.md` — shared technical contract (source of truth).
- `AGENT4_MASTER_PROMPT.md` — integration task brief.

The original specialist handovers remain under `engine/handover.md`, `curriculum/docs/handover.md`, and `docs/handover.md`.

## Important acceptance note

This is an integrated source package and a verified integration-layer prototype, **not yet an accepted production release**. The engine, curriculum and adapter checks pass, but the frontend dependency install timed out in the supplied environment, so a full Vite production build and browser-level end-to-end suite could not be run. Several curriculum interactions and external 3D asset binaries also remain outstanding. The authored Space Detective bearing clues are wired to Agent 1's triangulation service, and the learner still has to submit their own target coordinate. See `PROJECT_STATUS.md` and `FINAL_HANDOVER.md` before deploying.
