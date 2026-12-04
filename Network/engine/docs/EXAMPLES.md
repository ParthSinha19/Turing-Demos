# Integration examples

The examples use the compiled public entry point. In a TypeScript consumer, use the source package export or the configured workspace alias as appropriate.

## Create and mutate a graph

```ts
import { Graph, EngineEventBus, createGraph } from "./dist/index.js";

const events = new EngineEventBus("session-1", "initial-run");
const graph = createGraph({
  directed: false,
  nodes: [
    { id: "camp", position: { x: 0, y: 0 } },
    { id: "bridge", position: { x: 5, y: 0 } },
    { id: "tower", position: { x: 10, y: 0 } },
  ],
  edges: [
    { id: "camp-bridge", source: "camp", target: "bridge", weights: { distance: 5, time: 2, cost: 1 } },
    { id: "bridge-tower", source: "bridge", target: "tower", weights: { distance: 5, time: 3, cost: 1 } },
  ],
}, events);

graph.addNode({ id: "lookout", position: { x: 5, y: 6 } });
graph.addEdge({ id: "bridge-lookout", source: "bridge", target: "lookout", weights: { distance: 6, time: 4, cost: 2 } });
```

## Run BFS or DFS and inspect the intermediate state

```ts
import { TraversalSession } from "./dist/index.js";

const search = new TraversalSession(graph, "bfs", "camp", "tower", events);
while (!search.state.completed) {
  const snapshot = search.step();
  console.log(snapshot.currentNodeId, snapshot.frontierNodeIds, snapshot.visitedNodeIds);
}
console.log(search.result.pathNodeIds);

const depthFirst = new TraversalSession(graph, "dfs", "camp", "tower", events);
const dfsResult = depthFirst.runToCompletion();
console.log(dfsResult.pathNodeIds);
```

## Run Dijkstra with an explicit metric

```ts
import { DijkstraSession, NavigationPlanner } from "./dist/index.js";

const distanceRun = new DijkstraSession(graph, "camp", "tower", "distance", events);
distanceRun.step(); // first settled node and any resulting distance updates
const distanceResult = distanceRun.runToCompletion();

const planner = new NavigationPlanner(graph, events);
planner.blockRoad("camp-bridge");
const alternative = planner.recalculateRoute("camp", "tower", "time");
console.log(alternative.reachable, alternative.pathNodeIds, alternative.totalCost);
```

## Subscribe to engine events

```ts
const unsubscribe = events.subscribe((event) => {
  switch (event.type) {
    case "NODE_VISITED":
      // Resolve event.payload.nodeId to the corresponding scene object.
      break;
    case "PATH_FOUND":
      // Highlight event.payload.edgeIds in the scene.
      break;
    case "SEARCH_COMPLETED":
      // Update the mission UI from the engine's completion state.
      break;
    default:
      // Ignore or log events that this view does not visualise.
      break;
  }
});

// Call when the view is disposed.
unsubscribe();
```

## Move an entity and process a delivery task

```ts
import { SimulationEngine } from "./dist/index.js";

const simulation = new SimulationEngine(graph, events);
simulation.addEntity({ id: "courier", startNodeId: "camp", speedUnitsPerSecond: 2 });
simulation.createDeliveryTask({
  id: "parcel-01",
  entityId: "courier",
  pickupNodeId: "bridge",
  destinationNodeId: "tower",
  metric: "time",
});

// The host simulation loop decides when to call tick.
simulation.tick(250); // advance by 250 milliseconds
```

## Load and validate a level configuration

```ts
import { validateLevelConfig, evaluateMission } from "./dist/index.js";

const issues = validateLevelConfig(levelConfig);
if (issues.length > 0) throw new Error(JSON.stringify(issues));

const mission = evaluateMission(
  levelConfig.id,
  levelConfig.mission.successConditions,
  {
    reachedTarget: true,
    pathNodeIds: ["camp", "bridge", "tower"],
  },
  events,
);
```

## Use execution controls

```ts
import { ExecutionController } from "./dist/index.js";

const controller = new ExecutionController({
  step: () => search.step(),
  reset: () => search.reset(),
  isCompleted: () => search.state.completed,
}, 450);

controller.play();
controller.pause();
controller.step();
controller.setSpeed(2);
controller.replay();
```
