import { GraphValidationError } from "../shared/errors.js";
import type { GraphConfig, GraphEdge, GraphNode, ID } from "../shared/types.js";

export interface GraphNeighbour {
  node: GraphNode;
  edge: GraphEdge;
}

function cloneRecord<T extends object>(value: T): T {
  return structuredClone(value);
}

function validateWeight(value: number | undefined, edgeId: ID, metric: string): void {
  if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
    throw new GraphValidationError(
      "INVALID_EDGE_WEIGHT",
      `Edge '${edgeId}' has an invalid '${metric}' weight. Weights must be finite and non-negative.`,
      { edgeId, metric, value },
    );
  }
}

export class Graph {
  private readonly nodes = new Map<ID, GraphNode>();
  private readonly edges = new Map<ID, GraphEdge>();

  public readonly directed: boolean;

  constructor(config: GraphConfig) {
    this.directed = config.directed ?? false;

    for (const node of config.nodes) this.addNode(node);
    for (const edge of config.edges) this.addEdge(edge);
  }

  public get nodeCount(): number {
    return this.nodes.size;
  }

  public get edgeCount(): number {
    return this.edges.size;
  }

  public addNode(node: GraphNode): void {
    if (!node.id.trim()) {
      throw new GraphValidationError("EMPTY_NODE_ID", "Node IDs must be non-empty.");
    }
    if (this.nodes.has(node.id)) {
      throw new GraphValidationError("DUPLICATE_NODE_ID", `Node '${node.id}' already exists.`, { nodeId: node.id });
    }
    if (node.position && (!Number.isFinite(node.position.x) || !Number.isFinite(node.position.y))) {
      throw new GraphValidationError("INVALID_NODE_POSITION", `Node '${node.id}' has an invalid position.`, { nodeId: node.id });
    }
    this.nodes.set(node.id, cloneRecord(node));
  }

  public removeNode(nodeId: ID): boolean {
    if (!this.nodes.delete(nodeId)) return false;
    for (const [edgeId, edge] of this.edges) {
      if (edge.source === nodeId || edge.target === nodeId) this.edges.delete(edgeId);
    }
    return true;
  }

  public addEdge(edge: GraphEdge): void {
    if (!edge.id.trim()) {
      throw new GraphValidationError("EMPTY_EDGE_ID", "Edge IDs must be non-empty.");
    }
    if (this.edges.has(edge.id)) {
      throw new GraphValidationError("DUPLICATE_EDGE_ID", `Edge '${edge.id}' already exists.`, { edgeId: edge.id });
    }
    if (!this.nodes.has(edge.source) || !this.nodes.has(edge.target)) {
      throw new GraphValidationError(
        "UNKNOWN_EDGE_ENDPOINT",
        `Edge '${edge.id}' references a node that does not exist.`,
        { edgeId: edge.id, source: edge.source, target: edge.target },
      );
    }
    validateWeight(edge.weights?.distance, edge.id, "distance");
    validateWeight(edge.weights?.time, edge.id, "time");
    validateWeight(edge.weights?.cost, edge.id, "cost");
    this.edges.set(edge.id, cloneRecord(edge));
  }

  public removeEdge(edgeId: ID): boolean {
    return this.edges.delete(edgeId);
  }

  public updateEdgeWeights(edgeId: ID, weights: Partial<NonNullable<GraphEdge["weights"]>>): void {
    const edge = this.getMutableEdge(edgeId);
    const nextWeights = { ...edge.weights, ...weights };
    validateWeight(nextWeights.distance, edgeId, "distance");
    validateWeight(nextWeights.time, edgeId, "time");
    validateWeight(nextWeights.cost, edgeId, "cost");
    edge.weights = nextWeights;
  }

  public setEdgeBlocked(edgeId: ID, blocked: boolean): void {
    this.getMutableEdge(edgeId).blocked = blocked;
  }

  public getNode(nodeId: ID): GraphNode | undefined {
    const node = this.nodes.get(nodeId);
    return node ? cloneRecord(node) : undefined;
  }

  public requireNode(nodeId: ID): GraphNode {
    const node = this.nodes.get(nodeId);
    if (!node) throw new GraphValidationError("UNKNOWN_NODE", `Node '${nodeId}' does not exist.`, { nodeId });
    return cloneRecord(node);
  }

  public getEdge(edgeId: ID): GraphEdge | undefined {
    const edge = this.edges.get(edgeId);
    return edge ? cloneRecord(edge) : undefined;
  }

  public requireEdge(edgeId: ID): GraphEdge {
    return cloneRecord(this.getMutableEdge(edgeId));
  }

  public getNodes(): GraphNode[] {
    return [...this.nodes.values()].map((node) => cloneRecord(node));
  }

  public getEdges(): GraphEdge[] {
    return [...this.edges.values()].map((edge) => cloneRecord(edge));
  }

  public getNeighbours(nodeId: ID, includeBlocked = false): GraphNeighbour[] {
    this.requireNode(nodeId);
    const neighbours: GraphNeighbour[] = [];
    for (const edge of this.edges.values()) {
      if (!includeBlocked && edge.blocked) continue;
      const edgeIsDirected = edge.directed ?? this.directed;
      let neighbourId: ID | undefined;
      if (edge.source === nodeId) neighbourId = edge.target;
      else if (!edgeIsDirected && edge.target === nodeId) neighbourId = edge.source;
      if (neighbourId) {
        const node = this.nodes.get(neighbourId);
        if (node) neighbours.push({ node: cloneRecord(node), edge: cloneRecord(edge) });
      }
    }
    return neighbours;
  }

  public getNeighbors(nodeId: ID, includeBlocked = false): GraphNeighbour[] {
    return this.getNeighbours(nodeId, includeBlocked);
  }

  public getEdgeBetween(sourceNodeId: ID, targetNodeId: ID, includeBlocked = false): GraphEdge | undefined {
    for (const edge of this.edges.values()) {
      if (!includeBlocked && edge.blocked) continue;
      const directed = edge.directed ?? this.directed;
      const matches = edge.source === sourceNodeId && edge.target === targetNodeId;
      const reverseMatches = !directed && edge.source === targetNodeId && edge.target === sourceNodeId;
      if (matches || reverseMatches) return cloneRecord(edge);
    }
    return undefined;
  }

  public outDegree(nodeId: ID): number {
    this.requireNode(nodeId);
    let degree = 0;
    for (const edge of this.edges.values()) {
      const directed = edge.directed ?? this.directed;
      if (edge.source === nodeId || (!directed && edge.target === nodeId)) degree += 1;
    }
    return degree;
  }

  public inDegree(nodeId: ID): number {
    this.requireNode(nodeId);
    let degree = 0;
    for (const edge of this.edges.values()) {
      const directed = edge.directed ?? this.directed;
      if (edge.target === nodeId || (!directed && edge.source === nodeId)) degree += 1;
    }
    return degree;
  }

  public degree(nodeId: ID): number {
    this.requireNode(nodeId);
    let degree = 0;
    for (const edge of this.edges.values()) {
      const directed = edge.directed ?? this.directed;
      if (directed) {
        if (edge.source === nodeId) degree += 1;
        if (edge.target === nodeId) degree += 1;
      } else if (edge.source === nodeId && edge.target === nodeId) {
        degree += 2;
      } else if (edge.source === nodeId || edge.target === nodeId) {
        degree += 1;
      }
    }
    return degree;
  }

  public getIsolatedNodes(): ID[] {
    return this.getNodes().filter((node) => this.degree(node.id) === 0).map((node) => node.id);
  }

  public isReachable(startNodeId: ID, targetNodeId: ID): boolean {
    this.requireNode(startNodeId);
    this.requireNode(targetNodeId);
    if (startNodeId === targetNodeId) return true;
    const queue = [startNodeId];
    const visited = new Set<ID>(queue);
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      for (const { node } of this.getNeighbours(current)) {
        if (node.id === targetNodeId) return true;
        if (!visited.has(node.id)) {
          visited.add(node.id);
          queue.push(node.id);
        }
      }
    }
    return false;
  }

  public connectedComponents(): ID[][] {
    const unassigned = new Set(this.getNodes().map((node) => node.id));
    const components: ID[][] = [];
    while (unassigned.size > 0) {
      const first = unassigned.values().next().value as ID;
      const queue = [first];
      const component: ID[] = [];
      unassigned.delete(first);
      while (queue.length > 0) {
        const current = queue.shift();
        if (!current) continue;
        component.push(current);
        for (const { node } of this.getNeighbours(current)) {
          if (unassigned.delete(node.id)) queue.push(node.id);
        }
        // Components use weak connectivity for directed graphs.
        for (const edge of this.edges.values()) {
          const directed = edge.directed ?? this.directed;
          if (directed && edge.target === current && unassigned.delete(edge.source)) {
            queue.push(edge.source);
          }
        }
      }
      components.push(component);
    }
    return components;
  }

  public isConnected(): boolean {
    return this.nodeCount <= 1 || this.connectedComponents().length === 1;
  }

  public isStronglyConnected(): boolean {
    if (this.nodeCount <= 1) return true;
    const nodeIds = this.getNodes().map((node) => node.id);
    return nodeIds.every((start) => nodeIds.every((target) => this.isReachable(start, target)));
  }

  public clone(): Graph {
    return new Graph(this.toConfig());
  }

  public toConfig(): GraphConfig {
    return {
      directed: this.directed,
      nodes: this.getNodes(),
      edges: this.getEdges().map((edge) => ({ ...edge, directed: edge.directed ?? this.directed })),
    };
  }

  private getMutableEdge(edgeId: ID): GraphEdge {
    const edge = this.edges.get(edgeId);
    if (!edge) throw new GraphValidationError("UNKNOWN_EDGE", `Edge '${edgeId}' does not exist.`, { edgeId });
    return edge;
  }

}
