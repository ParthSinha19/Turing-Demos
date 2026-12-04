# Integration Decisions — Agent 4

## 1. Ownership and package boundaries

**Decision:** retain the three specialist implementations as separate workspaces and add only `integration/` as Agent 4-owned code.

The engine remains framework-independent. The curriculum remains data-driven JSON plus schemas. The frontend remains the existing React / Three.js / React Three Fiber application. No algorithm implementation was copied into the frontend and no new source-of-truth curriculum was created.

## 2. Workspace assembly

**Decision:** create root npm workspaces `engine`, `curriculum`, `integration`, and `frontend`.

- `@world-network/engine` exposes its compiled TypeScript entry point.
- `@world-network/curriculum` compiles and exports the actual Agent 2 JSON world/level data.
- `@world-network/integration` depends on those two packages and owns adapter code.
- The original frontend package is retained under `frontend/` and consumes the integration workspace.

The root `PROJECT_CONTRACT.md` is the shared contract copy. Specialist handovers remain present in their original package locations.

## 3. Mission condition compatibility

**Problem:** Agent 1's evaluator type supports a five-case uppercase `SuccessCondition` union (`REACH_TARGET`, `CONNECT_NODES`, `PATH_MAX_EDGES`, `PATH_MAX_COST`, `POSITION_WITHIN_TOLERANCE`). Agent 2 authored 22 lower-case mission condition types. Direct structural assignment is not compatible.

**Decision:** preserve Agent 2's raw curriculum condition records and add `integration/src/missionEvaluator.ts`, an adapter that evaluates them using Agent 1's `Graph` and execution evidence. Twenty-one authored types have adapter semantics. `network-cost-at-most` remains explicitly unsupported because the supplied engine does not provide network-wide aggregate cost / minimum-spanning-tree evaluation.

Unsupported or unsubmitted evidence is false, never implicitly successful. All configured conditions must be satisfied (`conditionLogic: all` in the supplied curriculum) before mission completion is emitted.

## 4. Engine-to-frontend event normalisation

**Problem:** Agent 3's reducer expects `ROUTE_RECALCULATED` with `{nodeIds, edgeIds}` and `ASSESSMENT_UPDATED` with the direct `AssessmentResult`. Agent 1 emits route fields under `pathNodeIds` / `pathEdgeIds` and wraps assessment as `{result}`.

**Decision:** normalise these payloads in `integration/src/realEngine.ts`. When the engine route event omits explicit edge IDs, the adapter resolves the matching edge IDs through Agent 1's graph. It does not recompute the route. Events not consumed by the frontend union are ignored by the presentation adapter while remaining available in the engine event system.

## 5. Geometry-only levels

**Problem:** five Space Detective levels contain geometry data without a graph. The initial adapter threw when a level omitted `graph`.

**Decision:** instantiate an empty Agent 1 `Graph` (`nodes: [], edges: []`) for those levels, so they still receive the same engine session, event envelope and mission evaluation lifecycle. The user-provided marker coordinate is evaluated only after explicit `submitPosition`; an engine-estimated position is not substituted for the learner's answer.

## 6. Learner submissions

**Decision:** add explicit submission methods to the Agent 4 engine port for position, numeric values and generic choices. Strategy and route-metric conditions are set only by the relevant learner controls. Generic choice conditions are compared against their authored values by the adapter.

These methods are integration commands, not a duplicate algorithm engine. The calculation of graph properties and shortest routes continues to use Agent 1.

## 7. Road changes

**Decision:** close/reopen requests pass through Agent 1's `Graph.setEdgeBlocked`. Recalculation for weighted route missions uses Agent 1's `NavigationPlanner.recalculateRoute`; the frontend only receives the resulting events and route IDs.

## 8. Progression

**Decision:** use Agent 2's ordered six-world / 36-level dataset. The integration creates a sequential availability projection that unlocks the next authored level after the engine emits verified completion. The sequence naturally transitions between worlds according to the authored world order and `unlockRequirements`. The UI stores only the derived completion projection in local storage; it does not calculate mission success.

## 9. Mock mode

**Decision:** make the real engine + real curriculum the default. Keep Agent 3's existing mock curriculum and mock engine selected only by `VITE_GAME_MOCK_MODE=true` or explicit test props.

## 10. Visual preservation and outstanding work

**Decision:** retain Agent 3's frontend, scene composition, camera controls, six environment templates, renderer and visual styles. Agent 4 adds small forms for learner-submitted coordinates, numeric values and curriculum choices; it does not replace the visual architecture.

Production acceptance remains blocked by the absent external GLB/audio binaries, unimplemented mission interaction types (including graph edits and manual path/sequence controls), unavailable frontend dependency installation/build and unexecuted browser QA. These are recorded limitations, not silently accepted contract changes.

## 11. Bearing triangulation bridge for Space Detective

**Problem:** Agent 2's `sd-03-angle-detectives` includes two authored bearing rays. The Agent 2 handover labels angle triangulation an engine extension, but inspection of Agent 1's implementation confirmed `GeometryService.estimateByBearings()` already exists and publishes a `POSITION_ESTIMATED` event containing the estimated point and residual error.

**Decision:** wire the existing Agent 1 service from the Agent 4 adapter. Resolve each curriculum `originId` against `geometry.referencePoints`, convert degrees to radians, and pass the resulting measurements into `estimateByBearings`. Agent 3's scene draws the authored rays and uses the engine's real residual-error result. The visual estimate does not count as learner evidence; the child must still submit a marker coordinate against the curriculum's tolerance.

**Validation:** add an integration test that checks the estimated intersection is approximately (4, 4), residual error is numeric, and the mission remains incomplete until the learner submits the coordinate.

## 2026-12-04 — Portable frontend assets for GitHub Actions

- Replaced Lovable-only `/__l5e/assets-v1/...` URLs in the model/audio metadata with stable same-origin `/assets/models/...` and `/assets/audio/...` paths.
- Added public asset directories and instructions for the original GLB/OGG binaries.
- Added an error boundary and low-poly procedural fallbacks so absent optional models no longer crash the React Three Fiber canvas. These fallbacks are temporary and do not claim to reproduce the original specialist GLB meshes.
- Added a GitHub Actions CI workflow to install dependencies, run engine/curriculum/integration/frontend tests and build the frontend.
- Important source limitation: Agent 3's supplied archive contains only metadata for the four GLBs and one OGG; none of the binary assets are included. Exact original 3D appearance cannot be restored until those original files are supplied and placed in `frontend/public/assets/models/`.
