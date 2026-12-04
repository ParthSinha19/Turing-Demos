# Integration decisions — Agent 1

This file records additive implementation decisions made while following `PROJECT_CONTRACT.md` and `AGENT_1_BRIEF.md`.

## 1. Shared contract retained

The implementation preserves the shared `ID`, `WorldId`, `Vector2`, `Vector3`, graph, traversal, event-envelope, level, mission, assessment and visual-mapping shapes from the project contract. The frontend is not allowed to become the authority for graph/algorithm outcomes.

## 2. Additive simulation events

Four additional event types were introduced because the simulation brief includes traffic, obstacles, hidden targets and delivery tasks:

- `TRAFFIC_UPDATED`
- `OBSTACLE_UPDATED`
- `DELIVERY_TASK_UPDATED`
- `HIDDEN_TARGET_REVEALED`

These do not replace any required event type. Their payloads are in `src/shared/events.ts` and `docs/EVENTS.md`.

## 3. Explicit graph semantics

- `Graph.directed` defaults to `false`; a per-edge `directed` value overrides it.
- Directed `getNeighbours()` returns outgoing neighbours.
- `connectedComponents()` and `isConnected()` use weak connectivity for directed graphs. `isStronglyConnected()` is separately available.
- Blocked edges are excluded from traversal and route planning unless a method explicitly asks to include them for inspection.
- Parallel edges are supported. Traversal and Dijkstra retain the exact edge ID used for path reconstruction.

## 4. Weight selection

Dijkstra requires the requested `distance`, `time` or `cost` property on each explored, unblocked edge. It fails with `MISSING_EDGE_WEIGHT` instead of silently falling back to a different weight. Weights must be finite and non-negative.

`shortestUnweightedPath()` uses BFS and reports its `totalCost` as the number of edges. That value is not a physical distance.

## 5. Geometry conventions

- `Vector2` uses x/y coordinates.
- Bearing angles for triangulation are radians measured counter-clockwise from the positive x-axis.
- Trilateration uses three or more range measurements and returns an RMSE residual; it does not report a statistical confidence interval.
- Near-collinear anchor/bearing configurations are rejected as degenerate rather than returning an unstable point.

## 6. Simulation abstraction

Simulation entities move along 2D positions attached to graph nodes. Obstacles close graph edges; traffic multipliers affect the time metric and movement speed on the affected edge; hidden targets are revealed when an entity reaches their node; delivery tasks advance through pickup and destination stages.

Continuous collision meshes, 3D transforms, vehicle physics and frontend animation remain outside the engine. The frontend maps the 2D simulation position to its 3D scene representation.

## 7. Framework and runtime independence

The source uses TypeScript and standard language/runtime APIs only. It imports no React, Three.js, React Three Fiber or browser UI package. The demonstration harness is separate from production engine modules and uses a small Node HTTP server plus SVG.
