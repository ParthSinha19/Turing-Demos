# Engine integration — Agent 4

The real engine integration lives in `integration/src/realEngine.ts`. It wraps Agent 1's implementation; it does not reproduce BFS, DFS, Dijkstra, graph connectivity, geometry estimation or route algorithms in the frontend.

## Adapter responsibilities

- Construct the authoritative Agent 1 `Graph` from the current curriculum level (or an empty graph for geometry-only levels).
- Run Agent 1 `TraversalSession`, `DijkstraSession`, or graph-analysis / geometry services according to authored engine requirements.
- Expose play, pause, step, reset, replay and speed controls.
- Track run evidence from actual engine events.
- Translate event envelope payloads into the Agent 3 reducer shape.
- Apply graph road closures using Agent 1's graph and route planner APIs.
- Record explicit learner position, number and choice submissions before evaluating curriculum conditions.
- Use Agent 1's `AssessmentTracker` for attempts, hint usage, skill evidence and completion updates.
- Feed authored bearing measurements to `GeometryService.estimateByBearings`; the engine's estimated position and residual error are visualised but are not substituted for a learner's submitted coordinate.

## Contract differences handled

- `ROUTE_RECALCULATED`: Agent 1 supplies `pathNodeIds` / `pathEdgeIds`; Agent 3 expects `nodeIds` / `edgeIds`. The adapter normalises field names and derives edge IDs only through the authoritative graph when required.
- `ASSESSMENT_UPDATED`: Agent 1 wraps the result in `{ result }`; the adapter unwraps it to the Agent 3 frontend shape.
- Curriculum conditions use a separate lower-case type family; Agent 4 maps those records with an explicit evaluator and leaves unsupported types unmet.
- Five Space Detective missions omit graph data. The adapter creates an empty Agent 1 graph for the common lifecycle; geometry calculations still run through Agent 1's `GeometryService`.

## Known limitations

The adapter does not yet implement the complete command surface required for add-node/add-edge, manual route/stop submissions, general learner-operated bearing measurement and full simulation interactions. The `network-cost-at-most` curriculum condition is unsupported. The actual remaining acceptance tasks are documented in `FINAL_HANDOVER.md` and `PROJECT_STATUS.md`.
