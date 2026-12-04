import type { Graph, LevelConfig, WeightMetric } from '@world-network/engine';

export interface EngineEvidence {
  algorithm: 'bfs' | 'dfs' | 'dijkstra' | 'analysis';
  selectedAlgorithmExplicitly: boolean;
  metric: WeightMetric;
  selectedMetricExplicitly: boolean;
  pathNodeIds: string[];
  pathEdgeIds: string[];
  visitedNodeIds: string[];
  backtrackCount: number;
  reachedTarget: boolean;
  routeCost: number | null;
  routeMetric: WeightMetric | null;
  routeRecalculatedAfterChange: boolean;
  submittedPosition?: { x: number; y: number } | undefined;
  submittedNumericValues?: Record<string, number>;
  submittedChoices?: Record<string, string | boolean | number>;
  changedEdgeIds: Set<string>;
}

export interface EvaluatedMission {
  completed: boolean;
  conditions: Array<{ type: string; satisfied: boolean; explanation: string }>;
  supportedConditionTypes: string[];
  unsupportedConditionTypes: string[];
}

const supportedTypes = new Set([
  'reach-target', 'path-uses-existing-edges', 'choice-selected', 'path-is-unweighted-shortest',
  'backtracked-at-least', 'each-node-visited-at-most-once', 'node-degree-at-least', 'graph-connected',
  'no-isolated-nodes', 'connected-components-at-most', 'network-connected-after-block',
  'path-cost-at-most', 'path-is-optimal-for-metric', 'path-avoids-blocked-edges', 'graph-reachable',
  'visit-nodes-in-order', 'position-within-tolerance', 'coordinate-match', 'numeric-value-within-tolerance',
  'route-recalculated-after-change', 'edge-unblocked',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string') ? value : [];
}

function within(actual: number, expected: number, tolerance: number): boolean {
  return Math.abs(actual - expected) <= tolerance;
}

export function evaluateCurriculumMission(
  level: LevelConfig,
  graph: Graph,
  evidence: EngineEvidence,
): EvaluatedMission {
  const conditions = (level.mission.successConditions as unknown as unknown[]).map((rawCondition) => {
    const condition = isRecord(rawCondition) ? rawCondition : {};
    const type = typeof condition['type'] === 'string' ? condition['type'] : 'unknown-condition';
    let satisfied = false;
    let explanation = 'This condition needs an interaction or engine capability that has not been supplied.';

    switch (type) {
      case 'reach-target': {
        const target = typeof condition['targetNodeId'] === 'string' ? condition['targetNodeId'] : level.mission.targetNodeId;
        satisfied = evidence.reachedTarget && !!target && evidence.pathNodeIds.at(-1) === target;
        explanation = satisfied ? 'The engine found a route to the target.' : 'The target has not been reached by the current engine run.';
        break;
      }
      case 'path-uses-existing-edges': {
        satisfied = evidence.pathNodeIds.length > 0 && evidence.pathEdgeIds.length === Math.max(0, evidence.pathNodeIds.length - 1)
          && evidence.pathEdgeIds.every(edgeId => graph.getEdge(edgeId) !== undefined);
        explanation = satisfied ? 'Every route segment is an existing graph edge.' : 'The current run has not supplied a complete route using existing edges.';
        break;
      }
      case 'choice-selected': {
        const interactionId = condition['interactionId'];
        const expected = condition['value'];
        const chosen = interactionId === 'search-strategy'
          ? evidence.selectedAlgorithmExplicitly && evidence.algorithm.toUpperCase() === String(expected).toUpperCase()
          : interactionId === 'best-strategy'
            ? evidence.selectedAlgorithmExplicitly && evidence.algorithm.toUpperCase() === String(expected).toUpperCase()
            : interactionId === 'route-metric'
              ? evidence.selectedMetricExplicitly && evidence.metric === expected
              : (() => {
                  const actual = evidence.submittedChoices?.[String(interactionId)];
                  if (typeof expected === 'boolean') return actual === expected;
                  if (typeof expected === 'number') return actual === expected;
                  if (typeof expected === 'string' && typeof actual === 'string') {
                    return actual.trim().toLowerCase() === expected.trim().toLowerCase();
                  }
                  return false;
                })();
        satisfied = chosen;
        explanation = satisfied ? 'The required strategy or route metric was selected.' : 'Choose the required strategy or metric in the mission controls.';
        break;
      }
      case 'path-is-unweighted-shortest':
        satisfied = evidence.algorithm === 'bfs' && evidence.reachedTarget && evidence.pathNodeIds.length > 0;
        explanation = satisfied ? 'Breadth-first search found a fewest-edge route.' : 'Run breadth-first search to verify a fewest-edge route.';
        break;
      case 'backtracked-at-least': {
        const minimum = number(condition['minimumCount']) ?? 1;
        satisfied = evidence.algorithm === 'dfs' && evidence.backtrackCount >= minimum;
        explanation = `DFS backtracked ${evidence.backtrackCount} time(s); ${minimum} required.`;
        break;
      }
      case 'each-node-visited-at-most-once':
        satisfied = new Set(evidence.visitedNodeIds).size === evidence.visitedNodeIds.length;
        explanation = satisfied ? 'No location was visited more than once.' : 'The visited-location record contains a repeat.';
        break;
      case 'node-degree-at-least': {
        const nodeId = typeof condition['nodeId'] === 'string' ? condition['nodeId'] : '';
        const minimum = number(condition['minimumDegree']) ?? 0;
        const degree = graph.getNode(nodeId) ? graph.degree(nodeId) : -1;
        satisfied = degree >= minimum;
        explanation = `The selected location has degree ${degree}; ${minimum} required.`;
        break;
      }
      case 'graph-connected': {
        const nodeIds = strings(condition['nodeIds']);
        satisfied = nodeIds.length > 0 && nodeIds.every(id => graph.getNode(id) !== undefined)
          && nodeIds.every(id => graph.isReachable(nodeIds[0]!, id));
        explanation = satisfied ? 'All required locations are connected in the network.' : 'At least one required location is not connected.';
        break;
      }
      case 'no-isolated-nodes':
        satisfied = graph.getIsolatedNodes().length === 0;
        explanation = satisfied ? 'There are no isolated locations.' : `${graph.getIsolatedNodes().length} isolated location(s) remain.`;
        break;
      case 'connected-components-at-most': {
        const maximum = number(condition['maximumComponents']) ?? 0;
        const count = graph.connectedComponents().length;
        satisfied = count <= maximum;
        explanation = `The network has ${count} connected component(s); maximum ${maximum}.`;
        break;
      }
      case 'network-connected-after-block':
        satisfied = evidence.changedEdgeIds.has(String(condition['blockedEdgeId'] ?? '')) && graph.isConnected();
        explanation = satisfied ? 'The network remains connected after the road closure.' : 'Apply the required closure and check whether the network remains connected.';
        break;
      case 'path-cost-at-most': {
        const maximum = number(condition['maximumCost']);
        satisfied = evidence.routeCost !== null && maximum !== undefined && evidence.routeCost <= maximum;
        explanation = satisfied ? `The route cost is within the ${maximum} limit.` : 'Run the weighted route calculation to check the budget.';
        break;
      }
      case 'path-is-optimal-for-metric':
        satisfied = evidence.algorithm === 'dijkstra' && evidence.reachedTarget && evidence.routeMetric === condition['metric'];
        explanation = satisfied ? `The engine calculated an optimal route for ${String(condition['metric'])}.` : `Run Dijkstra using ${String(condition['metric'])} to verify this route.`;
        break;
      case 'path-avoids-blocked-edges': {
        const blocked = new Set(graph.getEdges().filter(edge => edge.blocked).map(edge => edge.id));
        satisfied = evidence.pathEdgeIds.length > 0 && evidence.pathEdgeIds.every(id => !blocked.has(id));
        explanation = satisfied ? 'The selected route avoids every blocked road.' : 'The current route has not been confirmed to avoid blocked roads.';
        break;
      }
      case 'graph-reachable': {
        const from = typeof condition['fromNodeId'] === 'string' ? condition['fromNodeId'] : '';
        const to = typeof condition['toNodeId'] === 'string' ? condition['toNodeId'] : '';
        satisfied = !!from && !!to && !!graph.getNode(from) && !!graph.getNode(to) && graph.isReachable(from, to);
        explanation = satisfied ? 'The destination is reachable from the starting location.' : 'The destination is not currently reachable.';
        break;
      }
      case 'visit-nodes-in-order': {
        const expected = strings(condition['nodeIds']);
        let cursor = 0;
        for (const nodeId of evidence.visitedNodeIds) if (nodeId === expected[cursor]) cursor += 1;
        satisfied = expected.length > 0 && cursor === expected.length;
        explanation = satisfied ? 'The required locations were visited in order.' : 'The required visit order has not been demonstrated.';
        break;
      }
      case 'position-within-tolerance':
      case 'coordinate-match': {
        const target = condition['targetPosition'];
        const tolerance = number(condition['tolerance']) ?? 0;
        if (evidence.submittedPosition && isRecord(target)) {
          const x = number(target['x']); const y = number(target['y']);
          if (x !== undefined && y !== undefined) {
            const error = Math.hypot(evidence.submittedPosition.x - x, evidence.submittedPosition.y - y);
            satisfied = error <= tolerance;
            explanation = `Submitted position error is ${error.toFixed(2)}; tolerance is ${tolerance}.`;
          }
        }
        break;
      }
      case 'numeric-value-within-tolerance': {
        const interactionId = String(condition['interactionId'] ?? '');
        const actual = evidence.submittedNumericValues?.[interactionId];
        const expected = number(condition['expectedValue']);
        const tolerance = number(condition['tolerance']) ?? 0;
        if (actual !== undefined && expected !== undefined) {
          satisfied = within(actual, expected, tolerance);
          explanation = `Submitted value ${actual} is ${satisfied ? 'within' : 'outside'} the accepted tolerance.`;
        }
        break;
      }
      case 'route-recalculated-after-change':
        satisfied = evidence.routeRecalculatedAfterChange;
        explanation = satisfied ? 'The route was recalculated after the network changed.' : 'Change a road and recalculate the route.';
        break;
      case 'edge-unblocked': {
        const edgeId = String(condition['edgeId'] ?? '');
        satisfied = evidence.changedEdgeIds.has(edgeId) && graph.getEdge(edgeId)?.blocked === false;
        explanation = satisfied ? 'The road has been reopened.' : 'The road has not been reopened in this run.';
        break;
      }
      case 'network-cost-at-most':
        explanation = 'Network-wide cost aggregation is not implemented in the specialist engine; this condition is deliberately not inferred.';
        break;
      default:
        explanation = `Unsupported curriculum condition '${type}' is deliberately left unmet.`;
    }
    return { type, satisfied, explanation };
  });

  const allMet = conditions.length > 0 && conditions.every(condition => condition.satisfied);
  const types = [...new Set((level.mission.successConditions as unknown as Array<Record<string, unknown>>).map(c => String(c['type'] ?? 'unknown')) )];
  return {
    completed: allMet,
    conditions,
    supportedConditionTypes: types.filter(type => supportedTypes.has(type)),
    unsupportedConditionTypes: types.filter(type => !supportedTypes.has(type)),
  };
}
