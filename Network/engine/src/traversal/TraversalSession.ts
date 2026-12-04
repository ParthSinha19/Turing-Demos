import { EngineEventBus } from "../shared/events.js";
import { Graph } from "../graph/Graph.js";
import type { ID, TraversalAlgorithm, TraversalResult, TraversalState } from "../shared/types.js";

function emptyState(): TraversalState {
  return {
    visitedNodeIds: [],
    discoveredNodeIds: [],
    frontierNodeIds: [],
    parentByNode: {},
    traversedEdgeIds: [],
    targetFound: false,
    completed: false,
  };
}

function copyState(state: TraversalState): TraversalState {
  return {
    ...state,
    visitedNodeIds: [...state.visitedNodeIds],
    discoveredNodeIds: [...state.discoveredNodeIds],
    frontierNodeIds: [...state.frontierNodeIds],
    parentByNode: { ...state.parentByNode },
    traversedEdgeIds: [...state.traversedEdgeIds],
  };
}

export class TraversalSession {
  private currentState = emptyState();
  private iterator: Generator<void, void, void>;
  private discovered = new Set<ID>();
  private visited = new Set<ID>();
  private parentEdgeByNode: Record<ID, ID> = {};
  private pathNodeIds: ID[] = [];
  private pathEdgeIds: ID[] = [];

  constructor(
    private readonly graph: Graph,
    public readonly algorithm: TraversalAlgorithm,
    public readonly startNodeId: ID,
    public readonly targetNodeId?: ID,
    private readonly eventBus: EngineEventBus = new EngineEventBus(),
  ) {
    graph.requireNode(startNodeId);
    if (targetNodeId !== undefined) graph.requireNode(targetNodeId);
    this.iterator = this.createIterator();
  }

  public get state(): TraversalState {
    return copyState(this.currentState);
  }

  public get result(): TraversalResult {
    return {
      algorithm: this.algorithm,
      state: this.state,
      pathNodeIds: [...this.pathNodeIds],
      pathEdgeIds: [...this.pathEdgeIds],
    };
  }

  public step(): TraversalState {
    if (!this.currentState.completed) this.iterator.next();
    return this.state;
  }

  public runToCompletion(): TraversalResult {
    while (!this.currentState.completed) this.step();
    return this.result;
  }

  public reset(): void {
    this.eventBus.beginRun();
    this.currentState = emptyState();
    this.discovered = new Set<ID>();
    this.visited = new Set<ID>();
    this.parentEdgeByNode = {};
    this.pathNodeIds = [];
    this.pathEdgeIds = [];
    this.iterator = this.createIterator();
  }

  private *createIterator(): Generator<void, void, void> {
    if (this.algorithm === "bfs") yield* this.breadthFirstSearch();
    else yield* this.depthFirstSearch();
  }

  private *breadthFirstSearch(): Generator<void, void, void> {
    const queue: ID[] = [this.startNodeId];
    this.discovered.add(this.startNodeId);
    this.currentState.parentByNode[this.startNodeId] = null;
    this.currentState.discoveredNodeIds.push(this.startNodeId);
    this.currentState.frontierNodeIds = [...queue];
    this.eventBus.publish("NODE_DISCOVERED", { nodeId: this.startNodeId });
    this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [...queue] });
    yield;

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) break;
      this.currentState.currentNodeId = current;
      if (!this.visited.has(current)) {
        this.visited.add(current);
        this.currentState.visitedNodeIds.push(current);
        this.eventBus.publish("NODE_VISITED", { nodeId: current });
      }

      if (this.targetNodeId !== undefined && current === this.targetNodeId) {
        this.currentState.targetFound = true;
        this.setPath(current);
        this.finishSearch();
        yield;
        return;
      }

      for (const { node, edge } of this.graph.getNeighbours(current)) {
        if (this.discovered.has(node.id)) continue;
        this.discovered.add(node.id);
        this.currentState.discoveredNodeIds.push(node.id);
        this.currentState.parentByNode[node.id] = current;
        this.parentEdgeByNode[node.id] = edge.id;
        this.currentState.traversedEdgeIds.push(edge.id);
        queue.push(node.id);
        this.eventBus.publish("EDGE_TRAVERSED", {
          edgeId: edge.id,
          sourceNodeId: current,
          targetNodeId: node.id,
        });
        this.eventBus.publish("NODE_DISCOVERED", { nodeId: node.id, parentNodeId: current });
      }
      this.currentState.frontierNodeIds = [...queue];
      this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [...queue] });
      yield;
    }

    this.finishSearch();
    yield;
  }

  private *depthFirstSearch(): Generator<void, void, void> {
    interface Frame {
      nodeId: ID;
      neighbours: ReturnType<Graph["getNeighbours"]>;
      nextIndex: number;
    }

    const stack: Frame[] = [];
    this.discovered.add(this.startNodeId);
    this.currentState.discoveredNodeIds.push(this.startNodeId);
    this.currentState.parentByNode[this.startNodeId] = null;
    this.currentState.currentNodeId = this.startNodeId;
    this.visited.add(this.startNodeId);
    this.currentState.visitedNodeIds.push(this.startNodeId);
    stack.push({ nodeId: this.startNodeId, neighbours: this.graph.getNeighbours(this.startNodeId), nextIndex: 0 });
    this.eventBus.publish("NODE_DISCOVERED", { nodeId: this.startNodeId });
    this.eventBus.publish("NODE_VISITED", { nodeId: this.startNodeId });
    this.currentState.frontierNodeIds = stack.map((frame) => frame.nodeId);
    this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [...this.currentState.frontierNodeIds] });
    yield;

    if (this.targetNodeId === this.startNodeId) {
      this.currentState.targetFound = true;
      this.setPath(this.startNodeId);
      this.finishSearch();
      yield;
      return;
    }

    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      if (!frame) break;
      const next = frame.neighbours[frame.nextIndex];

      if (next && !this.discovered.has(next.node.id)) {
        frame.nextIndex += 1;
        const childId = next.node.id;
        this.discovered.add(childId);
        this.currentState.discoveredNodeIds.push(childId);
        this.currentState.parentByNode[childId] = frame.nodeId;
        this.parentEdgeByNode[childId] = next.edge.id;
        this.currentState.traversedEdgeIds.push(next.edge.id);
        this.eventBus.publish("EDGE_TRAVERSED", {
          edgeId: next.edge.id,
          sourceNodeId: frame.nodeId,
          targetNodeId: childId,
        });
        this.eventBus.publish("NODE_DISCOVERED", { nodeId: childId, parentNodeId: frame.nodeId });
        this.currentState.currentNodeId = childId;
        this.visited.add(childId);
        this.currentState.visitedNodeIds.push(childId);
        this.eventBus.publish("NODE_VISITED", { nodeId: childId });
        stack.push({ nodeId: childId, neighbours: this.graph.getNeighbours(childId), nextIndex: 0 });
        this.currentState.frontierNodeIds = stack.map((entry) => entry.nodeId);
        this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [...this.currentState.frontierNodeIds] });

        if (this.targetNodeId !== undefined && childId === this.targetNodeId) {
          this.currentState.targetFound = true;
          this.setPath(childId);
          this.finishSearch();
          yield;
          return;
        }
        yield;
        continue;
      }

      if (frame.nextIndex < frame.neighbours.length) {
        frame.nextIndex += 1;
        yield;
        continue;
      }

      const removed = stack.pop();
      const parent = stack[stack.length - 1];
      if (removed && parent) {
        this.currentState.currentNodeId = parent.nodeId;
        this.eventBus.publish("BACKTRACK_STARTED", { fromNodeId: removed.nodeId, toNodeId: parent.nodeId });
      }
      this.currentState.frontierNodeIds = stack.map((entry) => entry.nodeId);
      this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [...this.currentState.frontierNodeIds] });
      yield;
    }

    this.finishSearch();
    yield;
  }

  private setPath(targetNodeId: ID): void {
    const nodes: ID[] = [];
    let current: ID | null | undefined = targetNodeId;
    while (current !== null && current !== undefined) {
      nodes.push(current);
      current = this.currentState.parentByNode[current];
    }
    nodes.reverse();
    this.pathNodeIds = nodes;
    this.pathEdgeIds = nodes.slice(1).map((nodeId) => this.parentEdgeByNode[nodeId]).filter((edgeId): edgeId is ID => edgeId !== undefined);
    this.eventBus.publish("PATH_FOUND", { nodeIds: [...this.pathNodeIds], edgeIds: [...this.pathEdgeIds] });
  }

  private finishSearch(): void {
    this.currentState.completed = true;
    this.currentState.frontierNodeIds = [];
    this.eventBus.publish("FRONTIER_UPDATED", { nodeIds: [] });
    this.eventBus.publish("SEARCH_COMPLETED", {
      algorithm: this.algorithm,
      targetFound: this.currentState.targetFound,
      visitedNodeIds: [...this.currentState.visitedNodeIds],
      pathNodeIds: [...this.pathNodeIds],
    });
  }
}
