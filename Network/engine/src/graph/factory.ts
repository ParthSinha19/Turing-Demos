import { EngineEventBus } from "../shared/events.js";
import type { GraphConfig } from "../shared/types.js";
import { Graph } from "./Graph.js";

export function createGraph(config: GraphConfig, eventBus?: EngineEventBus): Graph {
  const graph = new Graph(config);
  eventBus?.publish("GRAPH_INITIALISED", {
    nodeIds: graph.getNodes().map((node) => node.id),
    edgeIds: graph.getEdges().map((edge) => edge.id),
  });
  return graph;
}
