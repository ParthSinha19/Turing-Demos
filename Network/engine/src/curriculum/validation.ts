import { Graph } from "../graph/Graph.js";
import { ConfigurationError } from "../shared/errors.js";
import type { GraphConfig, LevelConfig, WorldConfig, WorldId } from "../shared/types.js";

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
}

export const SUPPORTED_ENVIRONMENT_TEMPLATES = [
  "island-world",
  "network-city",
  "space-environment",
  "grid-city",
  "route-environment",
  "navigation-hq",
] as const;

export const ENGINE_CAPABILITIES = [
  "graph",
  "bfs",
  "dfs",
  "network-analysis",
  "dijkstra",
  "triangulation",
  "trilateration",
  "simulation",
  "assessment",
] as const;

const VALID_WORLD_IDS: WorldId[] = [
  "island-explorer",
  "network-city",
  "space-detective",
  "grid-city",
  "route-masters",
  "navigator-hq",
];

export function validateGraphConfig(config: GraphConfig): ValidationIssue[] {
  try {
    new Graph(config);
    return [];
  } catch (error) {
    if (error instanceof ConfigurationError) {
      return [{ code: error.code, path: "graph", message: error.message }];
    }
    const maybeError = error as { code?: string; message?: string };
    return [{ code: maybeError.code ?? "INVALID_GRAPH", path: "graph", message: maybeError.message ?? "Graph configuration is invalid." }];
  }
}

export function validateLevelConfig(
  level: LevelConfig,
  supportedTemplates: readonly string[] = SUPPORTED_ENVIRONMENT_TEMPLATES,
  engineCapabilities: readonly string[] = ENGINE_CAPABILITIES,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (code: string, path: string, message: string): void => { issues.push({ code, path, message }); };
  const mission = level.mission;
  const environment = level.environment;
  const assessment = level.assessment;
  const successConditions = Array.isArray(mission?.successConditions) ? mission.successConditions : [];
  const hints = Array.isArray(level.hints) ? level.hints : [];

  if (!level.id?.trim()) add("EMPTY_LEVEL_ID", "id", "Level ID is required.");
  if (!VALID_WORLD_IDS.includes(level.worldId)) add("INVALID_WORLD_ID", "worldId", `World '${level.worldId}' is not supported.`);
  if (!level.title?.trim()) add("MISSING_TITLE", "title", "Level title is required.");
  if (!level.description?.trim()) add("MISSING_DESCRIPTION", "description", "Level description is required.");
  if (!Array.isArray(level.ageGroups) || level.ageGroups.length === 0) add("MISSING_AGE_GROUP", "ageGroups", "At least one age group is required.");
  if (!Array.isArray(level.learningObjectives) || level.learningObjectives.length === 0) add("MISSING_OBJECTIVE", "learningObjectives", "At least one learning objective is required.");
  if (!environment?.templateId || !supportedTemplates.includes(environment.templateId)) {
    add("UNSUPPORTED_TEMPLATE", "environment.templateId", `Environment template '${environment?.templateId ?? ""}' is not in the supported catalogue.`);
  }
  if (!mission?.objective?.trim()) add("MISSING_MISSION_OBJECTIVE", "mission.objective", "Mission objective is required.");
  if (!Array.isArray(mission?.successConditions) || successConditions.length === 0) {
    add("MISSING_SUCCESS_CONDITIONS", "mission.successConditions", "At least one success condition is required.");
  }
  if (!Array.isArray(mission?.allowedInteractions)) add("INVALID_INTERACTIONS", "mission.allowedInteractions", "Allowed interactions must be an array.");
  if (!level.feedback?.successMessage?.trim()) add("MISSING_SUCCESS_FEEDBACK", "feedback.successMessage", "Success feedback is required.");
  if (!Array.isArray(level.hints)) add("INVALID_HINTS", "hints", "Hints must be an array.");
  if (!level.assessment || !Array.isArray(level.assessment.skillIds) || !Array.isArray(level.assessment.criteria)) {
    add("INVALID_ASSESSMENT", "assessment", "Assessment skill IDs and criteria must be arrays.");
  }

  if (!Array.isArray(level.engineRequirements)) add("INVALID_ENGINE_REQUIREMENTS", "engineRequirements", "Engine requirements must be an array.");
  for (const requirement of Array.isArray(level.engineRequirements) ? level.engineRequirements : []) {
    if (!engineCapabilities.includes(requirement)) {
      add("UNKNOWN_ENGINE_REQUIREMENT", "engineRequirements", `Engine requirement '${requirement}' is not supported by this engine build.`);
    }
  }

  const hintIds = new Set<string>();
  const hintOrders = new Set<number>();
  for (const [index, hint] of hints.entries()) {
    if (!hint.id?.trim() || hintIds.has(hint.id)) add("DUPLICATE_HINT_ID", `hints[${index}].id`, "Hint IDs must be non-empty and unique within the level.");
    hintIds.add(hint.id);
    if (!Number.isFinite(hint.order) || hint.order < 0 || hintOrders.has(hint.order)) {
      add("INVALID_HINT_ORDER", `hints[${index}].order`, "Hint order values must be finite, non-negative and unique.");
    }
    hintOrders.add(hint.order);
    if (!hint.message?.trim()) add("MISSING_HINT_MESSAGE", `hints[${index}].message`, "Hint message is required.");
  }

  if (level.graph) {
    for (const issue of validateGraphConfig(level.graph)) add(issue.code, issue.path, issue.message);
    const nodeIds = new Set(level.graph.nodes.map((node) => node.id));
    if (mission?.startNodeId && !nodeIds.has(mission.startNodeId)) {
      add("UNKNOWN_START_NODE", "mission.startNodeId", `Start node '${mission.startNodeId}' does not exist in the level graph.`);
    }
    if (mission?.targetNodeId && !nodeIds.has(mission.targetNodeId)) {
      add("UNKNOWN_TARGET_NODE", "mission.targetNodeId", `Target node '${mission.targetNodeId}' does not exist in the level graph.`);
    }
    for (const [index, obstacle] of (environment?.obstacles ?? []).entries()) {
      for (const edgeId of obstacle.blocksEdgeIds ?? []) {
        if (!level.graph.edges.some((edge) => edge.id === edgeId)) {
          add("UNKNOWN_OBSTACLE_EDGE", `environment.obstacles[${index}].blocksEdgeIds`, `Edge '${edgeId}' does not exist in the level graph.`);
        }
      }
    }
  } else if (mission?.startNodeId || mission?.targetNodeId) {
    add("MISSION_NODE_WITHOUT_GRAPH", "graph", "Mission start/target node IDs require a graph configuration.");
  }

  for (const [index, condition] of successConditions.entries()) {
    if (condition.type === "PATH_MAX_EDGES" && (!Number.isInteger(condition.maxEdges) || condition.maxEdges < 0)) {
      add("INVALID_MAX_EDGES", `mission.successConditions[${index}].maxEdges`, "Maximum edge count must be a non-negative integer.");
    }
    if (condition.type === "PATH_MAX_COST" && (!Number.isFinite(condition.maxCost) || condition.maxCost < 0)) {
      add("INVALID_MAX_COST", `mission.successConditions[${index}].maxCost`, "Maximum route cost must be finite and non-negative.");
    }
    if (condition.type === "POSITION_WITHIN_TOLERANCE" && condition.tolerance !== undefined && (!Number.isFinite(condition.tolerance) || condition.tolerance < 0)) {
      add("INVALID_TOLERANCE", `mission.successConditions[${index}].tolerance`, "Position tolerance must be finite and non-negative.");
    }
  }

  const skillIds = new Set(assessment?.skillIds ?? []);
  const criterionIds = new Set<string>();
  for (const [index, criterion] of (assessment?.criteria ?? []).entries()) {
    if (!criterion.id?.trim() || criterionIds.has(criterion.id)) {
      add("DUPLICATE_CRITERION_ID", `assessment.criteria[${index}].id`, "Assessment criterion IDs must be non-empty and unique.");
    }
    criterionIds.add(criterion.id);
    if (!skillIds.has(criterion.skillId)) {
      add("UNKNOWN_CRITERION_SKILL", `assessment.criteria[${index}].skillId`, `Skill '${criterion.skillId}' is not declared in assessment.skillIds.`);
    }
  }

  return issues;
}

export function validateCurriculum(worlds: WorldConfig[], levels: LevelConfig[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const worldById = new Map<string, WorldConfig>();
  const levelById = new Map<string, LevelConfig>();

  for (const [index, world] of worlds.entries()) {
    if (worldById.has(world.id)) issues.push({ code: "DUPLICATE_WORLD_ID", path: `worlds[${index}].id`, message: `World '${world.id}' is duplicated.` });
    worldById.set(world.id, world);
    if (!VALID_WORLD_IDS.includes(world.id)) issues.push({ code: "INVALID_WORLD_ID", path: `worlds[${index}].id`, message: `World '${world.id}' is not supported.` });
    for (const levelId of world.levelIds) {
      if (!levels.some((level) => level.id === levelId)) {
        issues.push({ code: "UNKNOWN_WORLD_LEVEL", path: `worlds[${index}].levelIds`, message: `Level '${levelId}' referenced by world '${world.id}' does not exist.` });
      }
    }
  }

  for (const [index, level] of levels.entries()) {
    if (levelById.has(level.id)) issues.push({ code: "DUPLICATE_LEVEL_ID", path: `levels[${index}].id`, message: `Level '${level.id}' is duplicated.` });
    levelById.set(level.id, level);
    if (!worldById.has(level.worldId)) {
      issues.push({ code: "UNKNOWN_LEVEL_WORLD", path: `levels[${index}].worldId`, message: `World '${level.worldId}' referenced by level '${level.id}' does not exist.` });
    }
    issues.push(...validateLevelConfig(level).map((issue) => ({ ...issue, path: `levels[${index}].${issue.path}` })));
    const parentWorld = worldById.get(level.worldId);
    if (parentWorld && !parentWorld.levelIds.includes(level.id)) {
      issues.push({ code: "LEVEL_NOT_LISTED_IN_WORLD", path: `levels[${index}].id`, message: `Level '${level.id}' is not listed in world '${level.worldId}'.` });
    }
  }
  return issues;
}

export function assertValidLevelConfig(level: LevelConfig): void {
  const issues = validateLevelConfig(level);
  if (issues.length > 0) {
    throw new ConfigurationError("INVALID_LEVEL_CONFIG", `Level '${level.id}' has ${issues.length} configuration issue(s).`, {
      issues,
    });
  }
}
