import type {
  AssessmentResult,
  ID,
  NavigationResult,
  Vector2,
  WeightMetric,
} from "./types.js";

export type EngineEventType =
  | "GRAPH_INITIALISED"
  | "NODE_DISCOVERED"
  | "NODE_VISITED"
  | "EDGE_TRAVERSED"
  | "FRONTIER_UPDATED"
  | "BACKTRACK_STARTED"
  | "PATH_FOUND"
  | "SEARCH_COMPLETED"
  | "DISTANCE_UPDATED"
  | "NODE_SELECTED"
  | "ROAD_BLOCKED"
  | "ROAD_UNBLOCKED"
  | "ROUTE_RECALCULATED"
  | "COMPONENTS_UPDATED"
  | "POSITION_ESTIMATED"
  | "SIMULATION_UPDATED"
  | "MISSION_STATE_UPDATED"
  | "ASSESSMENT_UPDATED"
  | "ERROR_OCCURRED"
  | "TRAFFIC_UPDATED"
  | "OBSTACLE_UPDATED"
  | "DELIVERY_TASK_UPDATED"
  | "HIDDEN_TARGET_REVEALED";

export interface EngineEventPayloadMap {
  GRAPH_INITIALISED: { nodeIds: ID[]; edgeIds: ID[] };
  NODE_DISCOVERED: { nodeId: ID; parentNodeId?: ID };
  NODE_VISITED: { nodeId: ID };
  EDGE_TRAVERSED: { edgeId: ID; sourceNodeId: ID; targetNodeId: ID };
  FRONTIER_UPDATED: { nodeIds: ID[] };
  BACKTRACK_STARTED: { fromNodeId: ID; toNodeId: ID };
  PATH_FOUND: { nodeIds: ID[]; edgeIds: ID[]; totalCost?: number; metric?: WeightMetric };
  SEARCH_COMPLETED: {
    algorithm: "bfs" | "dfs" | "dijkstra";
    targetFound: boolean;
    visitedNodeIds: ID[];
    pathNodeIds: ID[];
  };
  DISTANCE_UPDATED: { nodeId: ID; previousDistance: number | null; newDistance: number };
  NODE_SELECTED: { nodeId: ID; tentativeDistance: number };
  ROAD_BLOCKED: { edgeId: ID };
  ROAD_UNBLOCKED: { edgeId: ID };
  ROUTE_RECALCULATED: {
    startNodeId: ID;
    targetNodeId: ID;
    metric: WeightMetric;
    reachable: boolean;
    pathNodeIds: ID[];
    totalCost: number | null;
  };
  COMPONENTS_UPDATED: { components: ID[][]; isolatedNodeIds: ID[] };
  POSITION_ESTIMATED: { position: Vector2; residualError?: number };
  SIMULATION_UPDATED: {
    entityId: ID;
    position: Vector2;
    status: "idle" | "moving" | "blocked" | "completed";
    routeNodeIds: ID[];
  };
  MISSION_STATE_UPDATED: {
    missionId: ID;
    completed: boolean;
    conditions: { type: string; satisfied: boolean; explanation: string }[];
  };
  ASSESSMENT_UPDATED: { result: AssessmentResult };
  ERROR_OCCURRED: {
    code: string;
    message: string;
    source: "engine" | "curriculum" | "frontend" | "integration";
    details?: Record<string, unknown>;
    recoverable: boolean;
  };
  TRAFFIC_UPDATED: { edgeId: ID; multiplier: number; travelTime: number };
  OBSTACLE_UPDATED: { obstacleId: ID; active: boolean; blockedEdgeIds: ID[] };
  DELIVERY_TASK_UPDATED: {
    taskId: ID;
    entityId: ID;
    status: "to-pickup" | "in-transit" | "blocked" | "delivered";
    pickupNodeId: ID;
    destinationNodeId: ID;
  };
  HIDDEN_TARGET_REVEALED: { targetId: ID; nodeId: ID; entityId: ID };
}

export interface EngineEventEnvelope<T extends EngineEventType = EngineEventType> {
  eventId: string;
  type: T;
  sequence: number;
  timestamp: number;
  sessionId: ID;
  runId: ID;
  payload: EngineEventPayloadMap[T];
}

export type EngineEvent = {
  [K in EngineEventType]: EngineEventEnvelope<K>;
}[EngineEventType];

export type EngineEventListener = (event: EngineEvent) => void;

let runtimeIdCounter = 0;
export function createRuntimeId(prefix: string): string {
  runtimeIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${runtimeIdCounter.toString(36)}`;
}

export class EngineEventBus {
  private sequence = 0;
  private listeners = new Set<EngineEventListener>();
  private runId: ID;

  constructor(
    public readonly sessionId: ID = createRuntimeId("session"),
    runId: ID = createRuntimeId("run"),
    private readonly clock: () => number = () => Date.now(),
  ) {
    this.runId = runId;
  }

  public beginRun(runId: ID = createRuntimeId("run")): void {
    this.runId = runId;
    this.sequence = 0;
  }

  public get currentRunId(): ID {
    return this.runId;
  }

  public subscribe(listener: EngineEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public publish<T extends EngineEventType>(
    type: T,
    payload: EngineEventPayloadMap[T],
  ): EngineEventEnvelope<T> {
    this.sequence += 1;
    const event: EngineEventEnvelope<T> = {
      eventId: `${this.runId}:${this.sequence}`,
      type,
      sequence: this.sequence,
      timestamp: this.clock(),
      sessionId: this.sessionId,
      runId: this.runId,
      payload,
    };
    for (const listener of [...this.listeners]) listener(event as EngineEvent);
    return event;
  }
}
