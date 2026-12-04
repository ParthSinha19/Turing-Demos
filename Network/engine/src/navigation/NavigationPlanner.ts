import { EngineEventBus } from "../shared/events.js";
import { Graph } from "../graph/Graph.js";
import { TraversalSession } from "../traversal/TraversalSession.js";
import { DijkstraSession } from "./DijkstraSession.js";
import type { ID, NavigationResult, WeightMetric } from "../shared/types.js";

export class NavigationPlanner {
  constructor(private readonly graph: Graph, private readonly eventBus: EngineEventBus = new EngineEventBus()) {}

  public shortestUnweightedPath(startNodeId: ID, targetNodeId: ID): NavigationResult {
    const session = new TraversalSession(this.graph, "bfs", startNodeId, targetNodeId, this.eventBus);
    const result = session.runToCompletion();
    return {
      reachable: result.state.targetFound,
      pathNodeIds: result.pathNodeIds,
      pathEdgeIds: result.pathEdgeIds,
      totalCost: result.pathEdgeIds.length,
      metric: "distance",
      exploredNodeIds: result.state.visitedNodeIds,
    };
  }

  public shortestWeightedPath(
    startNodeId: ID,
    targetNodeId: ID,
    metric: WeightMetric,
  ): NavigationResult {
    return new DijkstraSession(this.graph, startNodeId, targetNodeId, metric, this.eventBus).runToCompletion();
  }

  public blockRoad(edgeId: ID): void {
    this.graph.setEdgeBlocked(edgeId, true);
    this.eventBus.publish("ROAD_BLOCKED", { edgeId });
  }

  public unblockRoad(edgeId: ID): void {
    this.graph.setEdgeBlocked(edgeId, false);
    this.eventBus.publish("ROAD_UNBLOCKED", { edgeId });
  }

  public recalculateRoute(startNodeId: ID, targetNodeId: ID, metric: WeightMetric): NavigationResult {
    const result = this.shortestWeightedPath(startNodeId, targetNodeId, metric);
    this.eventBus.publish("ROUTE_RECALCULATED", {
      startNodeId,
      targetNodeId,
      metric,
      reachable: result.reachable,
      pathNodeIds: [...result.pathNodeIds],
      totalCost: result.totalCost,
    });
    return result;
  }
}
