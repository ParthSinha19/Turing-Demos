# Engine integration — Agent 4

## Replacement seam
Import `Game` from `src/game/Game.tsx` and provide `createEngine(level): FrontendPort`, `curriculum: CurriculumPort` and `mockMode={false}`. Do not modify scene components to call algorithms. The port is an Agent 3 integration wrapper, not an assumed API on Agent 1's implementation.

```tsx
<Game curriculum={loadedCurriculum} createEngine={createRealFrontendPort} mockMode={false} />
```

`FrontendPort` uses the contract's `play`, `pause`, `step`, `reset`, `replay`, `setSpeed` controls plus a frontend-owned `subscribe(listener): unsubscribe` and `dispose()` lifecycle. Wrap Agent 1's actual subscription and teardown APIs. `reset()` must emit a fresh `GRAPH_INITIALISED` event before subsequent run events. UI subscribes before resetting and disposes on level changes/unmount. Reset and replay must create new run IDs.

## Envelope
All events use `{ eventId, type, sequence, timestamp, sessionId, runId, payload }`. Sequence increases within a run. Use stable string IDs matching the level graph. Logical `{x,y}` positions are mapped to scene `{x, y: elevation, z: logicalY}`; visual objects do not become graph authorities.

## Consumed payload catalogue
The contract fully specifies only some payloads. **Provisional bindings below require Agent 4 agreement/mapping against Agent 1's complete discriminated union; do not treat them as invented engine requirements.**

| Type | Consumed payload | Status |
| --- | --- | --- |
| GRAPH_INITIALISED | object; resets view, graph is supplied by level | provisional |
| NODE_VISITED, NODE_DISCOVERED, NODE_SELECTED | `{nodeId}` | visited specified; other bindings provisional |
| EDGE_TRAVERSED | `{edgeId, sourceNodeId, targetNodeId}` | contract example |
| FRONTIER_UPDATED | `{nodeIds: string[]}` | provisional |
| BACKTRACK_STARTED | `{fromNodeId, toNodeId}` | contract example |
| PATH_FOUND, ROUTE_RECALCULATED | `{nodeIds, edgeIds, totalCost?, metric?}` | path specified; recalculation provisional |
| ROAD_BLOCKED, ROAD_UNBLOCKED | `{edgeId}` | provisional |
| DISTANCE_UPDATED | `{nodeId, previousDistance, newDistance}` | contract example |
| COMPONENTS_UPDATED | `{components: string[][]}` | provisional |
| POSITION_ESTIMATED | `{position:{x,y}, confidence?, residualError?}` | contract example |
| SIMULATION_UPDATED | object, currently stored as opaque visual state | provisional |
| MISSION_STATE_UPDATED | `{completed: boolean}` | provisional; sole completion authority |
| ASSESSMENT_UPDATED | `AssessmentResult` | result baseline specified; event binding provisional |
| ERROR_OCCURRED | `{message}` | provisional |
| SEARCH_COMPLETED | object; does not complete a mission | provisional |

## Presentation
Visited/discovered states change node rings and labels. Edge events illuminate paths. Backtracking redirects the marker. Frontier and component arrays are stored; component differentiation is currently a two-group marker treatment. Distances appear in labels. Route events draw supplied edges only; route costs are not calculated. Road closure displays a physical barrier. Space rings come from configured measurements; estimated position/confidence come from events. Marker is a generic exploration token or licensed delivery truck; no character AI.

## Known integration work
The supplied contract leaves success-condition, failure-condition, landmark, obstacle and extension subtypes incomplete. `Record<string,unknown>` preserves these fields pending Agent 1/2 types. Agent 4 should replace baseline type declarations with the authoritative shared package, retain the adapter seam, validate external unknown input before giving typed configuration to `Game`, and map interaction commands if the engine requires learner node/edge input. Current pointer picking is frontend selection only, not a fabricated engine command.

Test reset ordering, error messages, stale events, pausing, replay, blocked routes and engine-driven mission/assessment outcomes with the real engine. This delivery intentionally does not include Agent 1 algorithms.
