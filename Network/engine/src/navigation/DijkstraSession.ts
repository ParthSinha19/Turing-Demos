import { EngineEventBus } from "../shared/events.js";
import { EngineError } from "../shared/errors.js";
import { Graph } from "../graph/Graph.js";
import { PriorityQueue } from "./PriorityQueue.js";
import type { ID, NavigationResult, NavigationState, WeightMetric } from "../shared/types.js";

function copyState(state: NavigationState): NavigationState {
  return {
    ...state,
    tentativeDistances: { ...state.tentativeDistances },
    previousNodeById: { ...state.previousNodeById },
    exploredNodeIds: [...state.exploredNodeIds],
    frontierNodeIds: [...state.frontierNodeIds],
    selectedRouteNodeIds: [...state.selectedRouteNodeIds],
  };
}

export class DijkstraSession {
  private currentState: NavigationState;
  private queue = new PriorityQueue<ID>();
  private explored = new Set<ID>();
  private previousEdgeByNode: Record<ID, ID | null> = {};
  private pathEdgeIds: ID[] = [];

  constructor(
    private readonly graph: Graph,
    public readonly startNodeId: ID,
    public readonly targetNodeId: ID,
    public readonly metric: WeightMetric,
    private readonly eventBus: EngineEventBus = new EngineEventBus(),
  ) {
    graph.requireNode(startNodeId);
    graph.requireNode(targetNodeId);
    const distances: Record<ID, number> = {};
    const previous: Record<ID, ID | null> = {};
    for (const node of graph.getNodes()) {
      distances[node.id] = Number.POSITIVE_INFINITY;
      previous[node.id] = null;
    }
    distances[startNodeId] = 0;
    this.previousEdgeByNode = Object.fromEntries(graph.getNodes().map((node) => [node.id, null]));
    this.currentState = {
      tentativeDistances: distances,
      previousNodeById: previous,
      exploredNodeIds: [],
      frontierNodeIds: [startNodeId],
      selectedRouteNodeIds: [],
      targetFound: false,
      completed: false,
      metric,
    };
    this.queue.push(startNodeId, 0);
    this.eventBus.publish("DISTANCE_UPDATED", {
      nodeId: startNodeId,
      previousDistance: null,
      newDistance: 0,
    });
  }

  public get state(): NavigationState {
    return copyState(this.currentState);
  }

  public get result(): NavigationResult {
    const totalCost = this.currentState.targetFound
      ? this.currentState.tentativeDistances[this.targetNodeId] ?? null
      : null;
    return {
      reachable: this.currentState.targetFound,
      pathNodeIds: [...this.currentState.selectedRouteNodeIds],
      pathEdgeIds: [...this.pathEdgeIds],
      totalCost,
      metric: this.metric,
      exploredNodeIds: [...this.currentState.exploredNodeIds],
    };
  }

  public step(): NavigationState {
    if (this.currentState.completed) return this.state;

    let current: ID | undefined;
    while (this.queue.size > 0) {
      const candidate = this.queue.pop();
      if (candidate !== undefined && !this.explored.has(candidate)) {
        current = candidate;
        break;
      }
    }

    if (current === undefined) {
      this.finish();
      return this.state;
    }

    this.explored.add(current);
    this.currentState.currentNodeId = current;
    this.currentState.exploredNodeIds.push(current);
    this.eventBus.publish("NODE_SELECTED", {
      nodeId: current,
      tentativeDistance: this.currentState.tentativeDistances[current] ?? Number.POSITIVE_INFINITY,
    });

    if (current === this.targetNodeId) {
      this.currentState.targetFound = true;
      this.reconstructPath();
      this.finish();
      return this.state;
    }

    const currentDistance = this.currentState.tentativeDistances[current] ?? Number.POSITIVE_INFINITY;
    for (const { node, edge } of this.graph.getNeighbours(current)) {
      if (this.explored.has(node.id)) continue;
      const weight = edge.weights?.[this.metric];
      if (weight === undefined) {
        throw new EngineError(
          "MISSING_EDGE_WEIGHT",
          `Edge '${edge.id}' does not define the '${this.metric}' metric required by Dijkstra.`,
          { edgeId: edge.id, metric: this.metric },
        );
      }
      if (!Number.isFinite(weight) || weight < 0) {
        throw new EngineError("INVALID_EDGE_WEIGHT", `Edge '${edge.id}' has an invalid '${this.metric}' weight.`, {
          edgeId: edge.id,
          metric: this.metric,
          weight,
        });
      }
      const alternative = currentDistance + weight;
      const previousDistance = this.currentState.tentativeDistances[node.id] ?? Number.POSITIVE_INFINITY;
      if (alternative < previousDistance) {
        this.currentState.tentativeDistances[node.id] = alternative;
        this.currentState.previousNodeById[node.id] = current;
        this.previousEdgeByNode[node.id] = edge.id;
        this.queue.push(node.id, alternative);
        this.eventBus.publish("EDGE_TRAVERSED", {
          edgeId: edge.id,
          sourceNodeId: current,
          targetNodeId: node.id,
        });
        this.eventBus.publish("DISTANCE_UPDATED", {
          nodeId: node.id,
          previousDistance: Number.isFinite(previousDistance) ? previousDistance : null,
          newDistance: alternative,
        });
      }
    }

    this.currentState.frontierNodeIds = [...new Set(this.queue.values().filter((nodeId) => !this.explored.has(nodeId)))];
    this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [...this.currentState.frontierNodeIds] });
    if (this.queue.size === 0) this.finish();
    return this.state;
  }

  public runToCompletion(): NavigationResult {
    while (!this.currentState.completed) this.step();
    return this.result;
  }

  public reset(): void {
    this.eventBus.beginRun();
    this.queue = new PriorityQueue<ID>();
    this.explored = new Set<ID>();
    this.pathEdgeIds = [];
    const distances: Record<ID, number> = {};
    const previous: Record<ID, ID | null> = {};
    this.previousEdgeByNode = {};
    for (const node of this.graph.getNodes()) {
      distances[node.id] = Number.POSITIVE_INFINITY;
      previous[node.id] = null;
      this.previousEdgeByNode[node.id] = null;
    }
    distances[this.startNodeId] = 0;
    this.currentState = {
      tentativeDistances: distances,
      previousNodeById: previous,
      exploredNodeIds: [],
      frontierNodeIds: [this.startNodeId],
      selectedRouteNodeIds: [],
      targetFound: false,
      completed: false,
      metric: this.metric,
    };
    this.queue.push(this.startNodeId, 0);
    this.eventBus.publish("DISTANCE_UPDATED", {
      nodeId: this.startNodeId,
      previousDistance: null,
      newDistance: 0,
    });
  }

  private reconstructPath(): void {
    const reversed: ID[] = [];
    let current: ID | null | undefined = this.targetNodeId;
    while (current !== null && current !== undefined) {
      reversed.push(current);
      current = this.currentState.previousNodeById[current];
    }
    this.currentState.selectedRouteNodeIds = reversed.reverse();
    this.pathEdgeIds = this.currentState.selectedRouteNodeIds
      .slice(1)
      .map((nodeId) => this.previousEdgeByNode[nodeId])
      .filter((edgeId): edgeId is ID => edgeId !== null && edgeId !== undefined);
    this.eventBus.publish("PATH_FOUND", {
      nodeIds: [...this.currentState.selectedRouteNodeIds],
      edgeIds: [...this.pathEdgeIds],
      totalCost: this.currentState.tentativeDistances[this.targetNodeId] ?? 0,
      metric: this.metric,
    });
  }

  private finish(): void {
    if (this.currentState.completed) return;
    this.currentState.completed = true;
    this.currentState.frontierNodeIds = [];
    this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [] });
    this.eventBus.publish("SEARCH_COMPLETED", {
      algorithm: "dijkstra",
      targetFound: this.currentState.targetFound,
      visitedNodeIds: [...this.currentState.exploredNodeIds],
      pathNodeIds: [...this.currentState.selectedRouteNodeIds],
    });
  }
}
