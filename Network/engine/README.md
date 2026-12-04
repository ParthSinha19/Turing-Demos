# The World Is a Network — Agent 1 Engine

A framework-independent TypeScript engine for the educational exploration game **The World Is a Network**. This is the Agent 1 deliverable: graph logic, algorithm execution, simulation, events, assessment evidence, curriculum configuration validation, a browser demonstration harness, automated tests and an integration handover.

It is deliberately not the production React/Three.js frontend and does not author the six-world curriculum. Those remain Agent 3 and Agent 2 responsibilities under `PROJECT_CONTRACT.md`.

## Included

- Directed and undirected graph creation, cloning and mutation.
- BFS and DFS sessions with observable intermediate state, parent tracking, path reconstruction and DFS backtracking.
- Dijkstra sessions with a stable priority queue, explicit distance/time/cost metrics and route reconstruction.
- Network analysis: degree, reachability, weak connected components, isolated nodes, connectivity and bridge detection for undirected edges.
- 2D geometry: Euclidean distance, circle intersections, distance-based trilateration and angle-based triangulation.
- Simulation: moving entities, road closures, alternative-route recalculation, traffic multipliers, obstacles, hidden targets and delivery tasks.
- A typed event bus using the shared event envelope and monotonic sequence numbers.
- Assessment evidence collection without treating speed as mastery.
- World/level configuration validation and a generic evaluator for the agreed success-condition types.
- A lightweight SVG browser harness for map editing, BFS/DFS/Dijkstra execution, step/play/pause/reset, BFS-versus-DFS comparison and road closure experiments.

## Requirements

- Node.js 20 or later.
- npm.

## Install, build and test

```bash
npm install
npm test
```

`npm test` first compiles the strict TypeScript source to `dist/`, then runs the Node.js built-in test runner. No runtime library dependencies are required.

To build only:

```bash
npm run build
```

## Run the demonstration

```bash
npm run demo
```

Open `http://127.0.0.1:4173` in a browser. The demo server uses Node's built-in HTTP module and serves the compiled engine and local harness. No frontend framework or bundler is required.

The map starts with 12 locations and a weighted network. Select BFS, DFS or Dijkstra, choose start and destination nodes, and use Run or Step. Select an edge to close or remove it. You can add a connection and compare BFS and DFS on the same graph.

## Source layout

```text
src/
  assessment/       assessment evidence and result tracking
  controller/       play, pause, step, reset, replay and speed control
  curriculum/       level/world validation and mission condition evaluator
  geometry/         2D geometry, trilateration and triangulation
  graph/            graph model, factory and network analysis
  navigation/       priority queue, Dijkstra and route planner
  shared/           common types, structured errors and event definitions
  simulation/       entities, traffic, obstacles, targets and delivery tasks
  traversal/        BFS and DFS execution sessions
tests/              Node.js test suite
prototype/          standalone SVG browser demo and local server
docs/               API, event, architecture and integration guidance
```

## Integration entry point

Import from the public barrel:

```ts
import {
  Graph,
  EngineEventBus,
  TraversalSession,
  DijkstraSession,
  NavigationPlanner,
} from "./dist/index.js";
```

See `docs/API.md`, `docs/EVENTS.md`, `docs/EXAMPLES.md` and `handover.md` before connecting this engine to Agent 2 or Agent 3. The exact source brief and common project contract are included in this package for traceability.

## Important semantics

- Dijkstra requires a value for the selected metric on every traversed, unblocked edge. It never silently substitutes distance for time or cost.
- All Dijkstra weights must be finite and non-negative.
- BFS minimises edge count in an unweighted graph. DFS is not a shortest-path algorithm.
- For directed graphs, `connectedComponents()` and `isConnected()` report weak connectivity. `isStronglyConnected()` checks directed reachability in both directions for every node pair.
- Triangulation uses bearings in radians measured counter-clockwise from the positive x-axis. Trilateration uses distances.
- The simulation advances over graph node positions. It does not attempt to reproduce real-world vehicle physics or road geometry.

## Known limits

- The graph model is designed for classroom-scale and moderate generated graphs. Neighbour lookup currently scans the edge collection rather than maintaining a specialised adjacency index.
- The bridge detector is for undirected edges; directed-edge bridge semantics are intentionally not inferred.
- Geometry estimates use linear least-squares formulations. Trilateration returns residual error so callers can judge noisy measurements; it does not claim a statistical confidence interval.
- Obstacles operate by blocking configured graph edges. Collision meshes and continuous obstacle avoidance belong to the simulation/frontend integration layer.
- Curriculum validation checks the shared baseline configuration and known engine capabilities. Agent 2 remains responsible for educational validity, age appropriateness and mastery interpretation.
- Minimum spanning tree, full traffic-flow modelling, collision physics and advanced geospatial features are not included; MST is an optional extension in the Agent 1 brief.

## Handover

`handover.md` records what is implemented, how to run it, actual verification results, public interfaces, limitations and the steps Agent 4 should follow when integrating the real engine with the curriculum and frontend.
