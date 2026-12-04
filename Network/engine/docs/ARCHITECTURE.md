# Engine architecture

## Ownership boundary

The engine is the authoritative source for graph structure, graph algorithms, route calculations, geometric estimates, simulation state and execution evidence. It does not own level narratives, visual objects, camera state or 3D scene positioning.

The frontend consumes public APIs and events. It maps stable node/edge IDs to visual objects and maps logical `Vector2` positions to scene `Vector3` positions. The curriculum supplies `WorldConfig` and `LevelConfig` data. Integration code validates and loads those configurations and connects the three systems.

## Module responsibilities

| Module | Responsibility |
|---|---|
| `shared/types.ts` | Shared identifiers, graph, level, world, geometry, assessment and visual mapping types |
| `shared/events.ts` | Typed event union, event envelope and event bus |
| `shared/errors.ts` | Structured engine, graph, geometry, simulation and configuration errors |
| `graph/` | Authoritative graph model, graph factory and network analysis |
| `traversal/` | Stepwise BFS and DFS sessions |
| `navigation/` | Stable priority queue, stepwise Dijkstra and route/road planning |
| `geometry/` | 2D calculations and position estimators |
| `simulation/` | Entity movement, traffic weights, road blocks, obstacles, hidden targets and delivery tasks |
| `assessment/` | Collection of raw interaction evidence and assessment result snapshots |
| `curriculum/` | Structural validation and evaluation of explicit success conditions |
| `controller/` | Execution pacing and run controls independent of any UI framework |

## State ownership

- A `Graph` instance owns nodes and edges. Mutations must go through its methods.
- A traversal or Dijkstra session owns one algorithm run and exposes read-only snapshots through its `state` getter.
- `EngineEventBus` owns event sequence numbers and run identifiers. Sequence order is authoritative; timestamps are informational.
- `SimulationEngine` owns entity and simulation-task state. It uses the graph and route planner but does not render movement.
- `AssessmentTracker` records evidence. Agent 2 defines how evidence maps to learning criteria; the engine does not invent mastery rules.

## Determinism

Algorithm tie-breaking follows graph insertion order and priority-queue insertion order. The algorithms do not use random choices. Event IDs contain the run ID and increasing sequence number. Timestamps use the injected clock and must not be used as the ordering key.

## Execution pattern

A session's `step()` advances one logical unit and returns a state snapshot. `runToCompletion()` is a convenience method for tests and non-animated consumers. `ExecutionController` adds play/pause/step/reset/replay and speed pacing without changing algorithm decisions.

## Performance considerations

The code favours clear, inspectable state transitions and maintainable classroom-scale graph operations. `Graph.getNeighbours()` scans edges, and `isStronglyConnected()` performs repeated reachability searches. If generated maps grow substantially, Agent 4 can add adjacency indexing while preserving the public graph API and contract tests.
