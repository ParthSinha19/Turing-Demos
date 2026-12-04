# Public API reference

All public exports are available from `src/index.ts` and the compiled `dist/index.js` entry point.

## Graph

### `new Graph(config: GraphConfig)`

Creates and validates a graph. `GraphConfig.directed` defaults to `false`. An edge's `directed` property overrides the graph default.

Key methods:

- `addNode(node)` / `removeNode(nodeId)`
- `addEdge(edge)` / `removeEdge(edgeId)`
- `updateEdgeWeights(edgeId, partialWeights)`
- `setEdgeBlocked(edgeId, blocked)`
- `getNode`, `getEdge`, `getNodes`, `getEdges`, `requireNode`, `requireEdge`
- `getNeighbours(nodeId, includeBlocked?)` and US-spelling alias `getNeighbors`
- `degree`, `inDegree`, `outDegree`
- `isReachable`, `connectedComponents`, `getIsolatedNodes`, `isConnected`, `isStronglyConnected`
- `clone`, `toConfig`

Returned nodes and edges are defensive copies. The graph's internal edge/node maps are not exposed.

### `createGraph(config, eventBus?)`

Creates a graph and optionally publishes `GRAPH_INITIALISED`.

### Network analysis

`analyseNetwork(graph, eventBus?)` returns node/edge counts, weak components, isolated IDs, connectivity and a degree map. `findBridges(graph)` returns bridge edge IDs for undirected edges.

## Event bus

### `new EngineEventBus(sessionId?, runId?, clock?)`

`subscribe(listener)` returns an unsubscribe function. `publish(type, payload)` emits a typed `EngineEventEnvelope`. `beginRun(runId?)` resets the sequence for a new run. Sequence numbers increase from 1 within each run.

## Traversal

### `new TraversalSession(graph, algorithm, startNodeId, targetNodeId?, eventBus?)`

`algorithm` is `"bfs"` or `"dfs"`.

- `state`: defensive snapshot of current, visited, discovered, frontier, parent and traversed-edge state.
- `step()`: advance one logical iteration.
- `runToCompletion()`: finish and return `TraversalResult`.
- `result`: current `TraversalResult` snapshot.
- `reset()`: clear state and start a new event run.

BFS finds a fewest-edge path in unweighted graphs. DFS exposes branch exploration and backtracking but makes no shortest-path guarantee.

## Navigation

### `new DijkstraSession(graph, startNodeId, targetNodeId, metric, eventBus?)`

`metric` is explicitly one of `"distance"`, `"time"` or `"cost"`. The session exposes tentative distances, previous-node relationships, explored nodes, frontier and selected route through `state`.

- `step()` advances one settled node.
- `runToCompletion()` returns `NavigationResult`.
- `reset()` resets state and begins a fresh event run.
- `result` returns the current result snapshot.

The selected metric must exist on every traversed unblocked edge. Missing values raise `EngineError` with code `MISSING_EDGE_WEIGHT`; no other metric is substituted.

### `NavigationPlanner(graph, eventBus?)`

- `shortestUnweightedPath(start, target)` uses BFS.
- `shortestWeightedPath(start, target, metric)` uses Dijkstra.
- `blockRoad(edgeId)` / `unblockRoad(edgeId)` mutate graph edge state and publish the corresponding event.
- `recalculateRoute(start, target, metric)` finds a new route and publishes `ROUTE_RECALCULATED`.

For an unweighted result, `totalCost` is the number of edges in the returned path. It is not a physical distance measurement.

## Geometry

- `euclideanDistance(a, b)` computes 2D straight-line distance.
- `circleIntersections(circleA, circleB)` returns `none`, `tangent` or `two` points.
- `trilaterate(measurements)` requires at least three distance measurements and returns a least-squares position, per-anchor residuals and RMSE residual error.
- `triangulateFromBearings(measurements)` estimates the intersection of bearing lines using radians from the positive x-axis.
- `GeometryService(eventBus?)` wraps estimators and publishes `POSITION_ESTIMATED`.

## Simulation

### `SimulationEngine(graph, eventBus?)`

Key methods:

- `addEntity({id, startNodeId, speedUnitsPerSecond})`, `removeEntity`, `getEntity`, `getEntities`
- `assignRoute(entityId, pathNodeIds)`
- `tick(deltaMs)` advances entity movement deterministically over graph node positions
- `blockRoad`, `unblockRoad`, `recalculateEntityRoute`
- `registerObstacle`, `setObstacleActive`, `removeObstacle`
- `setTrafficMultiplier(edgeId, multiplier)` scales the travel-time weight and reduces simulated movement speed over that edge
- `registerHiddenTarget`, `revealHiddenTarget`, `getHiddenTargets`
- `createDeliveryTask`, `getDeliveryTask`

A route must consist of existing, connected, unblocked edges. Simulation nodes used for movement require 2D positions. The engine intentionally does not calculate 3D scene transforms.

## Assessment

`AssessmentTracker(sessionId, levelId, eventBus?, clock?)` records attempts, decisions, hints, algorithm choices, route efficiency, sequence accuracy, debugging outcomes and explicit skill evidence. `setCompleted(independentlyCompleted)` records completion and elapsed time. `getResult()` returns the shared `AssessmentResult`; `getDiagnostics()` returns supporting behaviour counters.

The tracker does not define curriculum mastery thresholds. `createAssessmentTracker(levelId, eventBus?)` creates a tracker with a matching generated session ID and event-bus session ID.

## Curriculum validation and mission evaluation

- `validateLevelConfig(level, supportedTemplates?, engineCapabilities?)` returns structural validation issues.
- `validateCurriculum(worlds, levels)` validates IDs and cross-references.
- `assertValidLevelConfig(level)` throws a structured `ConfigurationError` when issues exist.
- `evaluateMission(missionId, successConditions, context, eventBus?)` evaluates the agreed condition types and optionally publishes `MISSION_STATE_UPDATED`.

Default frontend templates match the six IDs in the project contract. Additional templates/capabilities can be supplied to the validator when the frontend documents an approved extension.

## Execution controller

`ExecutionController(execution, baseIntervalMs?)` wraps any object implementing `step()`, `reset()` and `isCompleted()`.

Methods: `play`, `pause`, `step`, `reset`, `replay`, `setSpeed` and `dispose`. Speed must be greater than 0 and no more than 20. Timing does not change algorithm results.
