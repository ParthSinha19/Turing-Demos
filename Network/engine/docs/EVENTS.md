# Engine event contract

Every event uses this envelope:

```ts
export interface EngineEventEnvelope<T> {
  eventId: string;
  type: EngineEventType;
  sequence: number;
  timestamp: number;
  sessionId: string;
  runId: string;
  payload: T;
}
```

`eventId` is `${runId}:${sequence}`. `sequence` increases within a run and is the authoritative ordering field. `timestamp` is a clock value for diagnostics only. A reset starts a new `runId` and resets the sequence.

## Contract event payloads

| Event | Payload |
|---|---|
| `GRAPH_INITIALISED` | `{ nodeIds, edgeIds }` |
| `NODE_DISCOVERED` | `{ nodeId, parentNodeId? }` |
| `NODE_VISITED` | `{ nodeId }` |
| `EDGE_TRAVERSED` | `{ edgeId, sourceNodeId, targetNodeId }` |
| `FRONTIER_UPDATED` | `{ nodeIds }` |
| `BACKTRACK_STARTED` | `{ fromNodeId, toNodeId }` |
| `PATH_FOUND` | `{ nodeIds, edgeIds, totalCost?, metric? }` |
| `SEARCH_COMPLETED` | `{ algorithm, targetFound, visitedNodeIds, pathNodeIds }` |
| `DISTANCE_UPDATED` | `{ nodeId, previousDistance, newDistance }` |
| `NODE_SELECTED` | `{ nodeId, tentativeDistance }` |
| `ROAD_BLOCKED` / `ROAD_UNBLOCKED` | `{ edgeId }` |
| `ROUTE_RECALCULATED` | `{ startNodeId, targetNodeId, metric, reachable, pathNodeIds, totalCost }` |
| `COMPONENTS_UPDATED` | `{ components, isolatedNodeIds }` |
| `POSITION_ESTIMATED` | `{ position, residualError? }` |
| `SIMULATION_UPDATED` | `{ entityId, position, status, routeNodeIds }` |
| `MISSION_STATE_UPDATED` | `{ missionId, completed, conditions }` |
| `ASSESSMENT_UPDATED` | `{ result }` |
| `ERROR_OCCURRED` | `{ code, message, source, details?, recoverable }` |

## Additional simulation events

These are additive events, not replacements for the shared project-contract event types.

| Event | Payload |
|---|---|
| `TRAFFIC_UPDATED` | `{ edgeId, multiplier, travelTime }` |
| `OBSTACLE_UPDATED` | `{ obstacleId, active, blockedEdgeIds }` |
| `DELIVERY_TASK_UPDATED` | `{ taskId, entityId, status, pickupNodeId, destinationNodeId }` |
| `HIDDEN_TARGET_REVEALED` | `{ targetId, nodeId, entityId }` |

## Frontend consumption rules

1. Subscribe once per session or integration adapter and retain the unsubscribe function.
2. Order updates by `sequence`; do not rely on timestamps.
3. Treat IDs as stable logical identifiers. Resolve visual objects through the frontend's ID-to-object mapping.
4. Do not re-run BFS, DFS or Dijkstra in the frontend. Render the engine's current state and events.
5. Treat unknown event types safely. The event union is extensible as documented changes are approved.
6. On reset/replay, clear per-run visual traces when `runId` changes.
7. Do not assume one event equals one animation frame. A logical step may publish multiple related events.
