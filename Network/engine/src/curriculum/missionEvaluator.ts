import { EngineEventBus } from "../shared/events.js";
import { euclideanDistance } from "../geometry/geometry.js";
import type { ID, SuccessCondition, Vector2, WeightMetric } from "../shared/types.js";

export interface MissionEvaluationContext {
  reachedTarget?: boolean;
  nodesConnected?: boolean;
  pathNodeIds?: ID[];
  pathCosts?: Partial<Record<WeightMetric, number>>;
  estimatedPosition?: Vector2;
  targetPosition?: Vector2;
  defaultPositionTolerance?: number;
}

export interface MissionConditionResult {
  type: string;
  satisfied: boolean;
  explanation: string;
}

export interface MissionEvaluationResult {
  missionId: ID;
  completed: boolean;
  conditions: MissionConditionResult[];
}

export function evaluateMission(
  missionId: ID,
  successConditions: SuccessCondition[],
  context: MissionEvaluationContext,
  eventBus?: EngineEventBus,
): MissionEvaluationResult {
  const conditions = successConditions.map((condition) => evaluateCondition(condition, context));
  const result: MissionEvaluationResult = {
    missionId,
    completed: conditions.length > 0 && conditions.every((condition) => condition.satisfied),
    conditions,
  };
  eventBus?.publish("MISSION_STATE_UPDATED", {
    missionId,
    completed: result.completed,
    conditions: conditions.map((condition) => ({ ...condition })),
  });
  return result;
}

function evaluateCondition(condition: SuccessCondition, context: MissionEvaluationContext): MissionConditionResult {
  switch (condition.type) {
    case "REACH_TARGET":
      return {
        type: condition.type,
        satisfied: context.reachedTarget === true,
        explanation: context.reachedTarget ? "The target was reached." : "The target has not been reached yet.",
      };
    case "CONNECT_NODES":
      return {
        type: condition.type,
        satisfied: context.nodesConnected === true,
        explanation: context.nodesConnected ? "The required nodes are connected." : "The required nodes are not connected yet.",
      };
    case "PATH_MAX_EDGES": {
      const edgeCount = Math.max(0, (context.pathNodeIds?.length ?? 0) - 1);
      const available = (context.pathNodeIds?.length ?? 0) > 0;
      const satisfied = available && edgeCount <= condition.maxEdges;
      return {
        type: condition.type,
        satisfied,
        explanation: available
          ? `The route uses ${edgeCount} edge(s); the maximum is ${condition.maxEdges}.`
          : "No route has been supplied for checking.",
      };
    }
    case "PATH_MAX_COST": {
      const cost = context.pathCosts?.[condition.metric];
      const satisfied = cost !== undefined && Number.isFinite(cost) && cost <= condition.maxCost;
      return {
        type: condition.type,
        satisfied,
        explanation: cost === undefined
          ? `No '${condition.metric}' route cost has been supplied.`
          : `The ${condition.metric} cost is ${cost}; the maximum is ${condition.maxCost}.`,
      };
    }
    case "POSITION_WITHIN_TOLERANCE": {
      if (!context.estimatedPosition || !context.targetPosition) {
        return { type: condition.type, satisfied: false, explanation: "An estimated and target position are both required." };
      }
      const error = euclideanDistance(context.estimatedPosition, context.targetPosition);
      const tolerance = condition.tolerance ?? context.defaultPositionTolerance ?? 0;
      return {
        type: condition.type,
        satisfied: error <= tolerance,
        explanation: `Position error is ${error.toFixed(3)}; allowed tolerance is ${tolerance}.`,
      };
    }
  }
}
