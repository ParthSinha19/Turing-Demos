# Final Handover — The World Is a Network

## Delivery state

The repository is packaged as one four-workspace project. Agent 4 has completed source assembly and the core engine/curriculum integration bridge. It is a useful, test-backed integration build, but not a production-accepted final release. See `PROJECT_STATUS.md` and `INTEGRATION_TESTS.md` for the exact evidence.

## Architecture

```text
root
├── PROJECT_CONTRACT.md
├── PROJECT_STATUS.md
├── INTEGRATION_DECISIONS.md
├── INTEGRATION_TESTS.md
├── FINAL_HANDOVER.md
├── engine/          Agent 1 source, tests and handover
├── curriculum/      Agent 2 worlds, levels, schemas, validator and handover
├── frontend/        Agent 3 React / Three.js / R3F app and handover
├── integration/    Agent 4 adapters and integration tests
├── tools/           curriculum validator
└── docs/            specialist context and integration documentation
```

## Setup

Requires Node.js 22+, npm 10+ and Python 3.

```sh
npm install
npm run build:engine
npm run build:curriculum
npm run build:integration
npm run dev
```

The integration uses npm workspaces. Run the frontend using the root workspace command `npm run dev` once dependencies are installed. A complete production build is `npm run build`; it includes the Vite frontend build.

## Test commands

```sh
npm run test:engine
npm run test:curriculum
npm run test:integration
npm run test:frontend
```

The first three have been executed successfully in the integration environment (44 engine tests, curriculum validator/schema validation, and 15 integration tests). The frontend build and tests still need a clean dependency installation. Do not infer success from the TSX syntax check.

## Runtime modes

- **Default / production integration path:** Agent 2's real curriculum data plus Agent 1's real engine through `@world-network/integration`.
- **Mock preview:** set `VITE_GAME_MOCK_MODE=true` in the frontend environment. This deliberately uses Agent 3's own mock curriculum and event generator. It is for UI development only and must not be used to report learner mastery.

## Integration behavior

Agent 4's `RealEnginePort` exposes execution controls, engine events, strategy and metric choice, hint tracking, road block/unblock, position submission, numeric answers and generic choices. It uses the real engine for graph analysis, BFS/DFS, Dijkstra, route recalculation, geometry measurement calculation and assessment evidence.

The event adapter normalises the known Agent 1 / Agent 3 event-shape differences. The curriculum bridge uses the original Agent 2 `worlds.json` and `all-levels.json`. The frontend's completion modal and progression update consume `MISSION_STATE_UPDATED` rather than inferring success from a path or from search completion alone.

## Outstanding blockers before deployment

### 1. Frontend build and browser QA

The supplied environment did not contain the frontend's installed packages. The normal npm install attempt timed out at 120 seconds; running the Vite build therefore returned `vite: not found`. After a clean install, run the frontend tests and production build, then exercise the complete browser flow. The current integration test suite does not replace that browser QA. The authored `sd-03-angle-detectives` bearing rays are now wired to Agent 1's actual triangulation service, which emits the estimated point and residual error; the learner must still submit their own marker coordinate.

### 2. External 3D/audio assets

The frontend bundle contains asset pointer JSON for `city-building.glb`, `delivery-truck.glb`, `island-trees.glb`, `village-house.glb` and `feedback.ogg`, but not those actual binary files. They currently resolve through `/__l5e/assets-v1/...` and a Lovable asset proxy. For independent hosting, copy the licensed binaries into a public asset directory or equivalent object storage, update the pointer URLs, and verify that all models and audio load without 404s.

### 3. Missing mission-specific interactions

The current adapter and UI support core execution, route metric and BFS/DFS selection, selected edge closure/reopening, coordinate/position submissions, numeric answers and generic authored choices. The remaining curriculum still calls for richer commands and UI affordances, including:

- adding/removing graph nodes and edges for network repair / planning tasks;
- manual path, route and ordered-stop submission where the mission is designed around learner-chosen routes;
- dedicated comparison evidence for strategy-comparison missions (a generic confirmation checkbox is only self-report);
- general learner-operated bearing measurement controls and interactive marker placement beyond the coordinate submission form;
- full mission-level simulation control and interaction choreography.

A mission whose required evidence is not supplied remains incomplete; the adapter does not silently mark it complete.

### 4. Unsupported network-cost extension

`rm-05-cheapest-connection` includes `network-cost-at-most`. The supplied Agent 1 engine does not implement the curriculum's required network-wide cost / spanning-tree calculation. The condition is explicitly unsupported and always remains unmet until a specialist-owned algorithm/API and its tests are supplied. Do not advertise this level as playable to completion.

## Recommended completion sequence

1. Restore/install the frontend dependencies and fix any semantic type/build errors exposed.
2. Rehost the missing binary assets and verify all six scenes in the target deployment environment.
3. Implement the remaining learner interactions through Agent 4 adapters backed by Agent 1 graph/algorithm APIs; coordinate engine changes with Agent 1 where the current API is insufficient.
4. Add representative and full-flow browser tests, then run all frontend tests.
5. Add a minimum-spanning-tree / network-cost capability to Agent 1 or explicitly revise the curriculum condition under the shared contract.
6. Complete school-laptop/tablet performance and accessibility checks.
7. Update `PROJECT_STATUS.md` only after the actual production build and acceptance E2E suite pass.

## Maintenance guidance

- Keep algorithms and authoritative graph state in `engine/`.
- Keep success conditions, level IDs, assessment mappings and mission design in `curriculum/`.
- Keep rendering, camera, animation and presentation state in `frontend/`.
- Keep translation/validation between those packages in `integration/`.
- Record cross-boundary changes in `INTEGRATION_DECISIONS.md` and add contract tests.
