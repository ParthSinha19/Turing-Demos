import type { ID } from "../shared/types.js";
import { EngineEventBus } from "../shared/events.js";
import { Graph } from "./Graph.js";

export interface NetworkAnalysis {
  nodeCount: number;
  edgeCount: number;
  connected: boolean;
  components: ID[][];
  isolatedNodeIds: ID[];
  degreeByNode: Record<ID, number>;
}

export function analyseNetwork(graph: Graph, eventBus?: EngineEventBus): NetworkAnalysis {
  const components = graph.connectedComponents();
  const isolatedNodeIds = graph.getIsolatedNodes();
  const degreeByNode: Record<ID, number> = {};
  for (const node of graph.getNodes()) degreeByNode[node.id] = graph.degree(node.id);
  const result: NetworkAnalysis = {
    nodeCount: graph.nodeCount,
    edgeCount: graph.edgeCount,
    connected: graph.isConnected(),
    components,
    isolatedNodeIds,
    degreeByNode,
  };
  eventBus?.publish("COMPONENTS_UPDATED", { components, isolatedNodeIds });
  return result;
}

export interface BridgeResult {
  edgeIds: ID[];
}

export function findBridges(graph: Graph): BridgeResult {
  const visited = new Set<ID>();
  const discovery = new Map<ID, number>();
  const low = new Map<ID, number>();
  const bridges: ID[] = [];
  let time = 0;

  const visit = (nodeId: ID, parentEdgeId?: ID): void => {
    visited.add(nodeId);
    time += 1;
    discovery.set(nodeId, time);
    low.set(nodeId, time);

    for (const { node, edge } of graph.getNeighbours(nodeId)) {
      if (edge.directed ?? graph.directed) continue;
      if (edge.id === parentEdgeId) continue;
      if (!visited.has(node.id)) {
        visit(node.id, edge.id);
        low.set(nodeId, Math.min(low.get(nodeId) ?? time, low.get(node.id) ?? time));
        if ((low.get(node.id) ?? time) > (discovery.get(nodeId) ?? time)) bridges.push(edge.id);
      } else {
        low.set(nodeId, Math.min(low.get(nodeId) ?? time, discovery.get(node.id) ?? time));
      }
    }
  };

  for (const node of graph.getNodes()) if (!visited.has(node.id)) visit(node.id);
  return { edgeIds: bridges };
}
