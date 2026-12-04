export type ID = string;

export type WorldId =
  | "island-explorer"
  | "network-city"
  | "space-detective"
  | "grid-city"
  | "route-masters"
  | "navigator-hq";

export type Difficulty = "discover" | "experiment" | "master";
export type AgeGroup = "year-3-4" | "year-5-6";

export interface Vector2 {
  x: number;
  y: number;
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface GraphNode {
  id: ID;
  position?: Vector2;
  metadata?: Record<string, unknown>;
}

export interface GraphEdge {
  id: ID;
  source: ID;
  target: ID;
  directed?: boolean;
  weights?: {
    distance?: number;
    time?: number;
    cost?: number;
  };
  blocked?: boolean;
  metadata?: Record<string, unknown>;
}

export interface GraphConfig {
  directed?: boolean;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type WeightMetric = "distance" | "time" | "cost";
export type TraversalAlgorithm = "bfs" | "dfs";

export interface TraversalState {
  currentNodeId?: ID;
  visitedNodeIds: ID[];
  discoveredNodeIds: ID[];
  frontierNodeIds: ID[];
  parentByNode: Record<ID, ID | null>;
  traversedEdgeIds: ID[];
  targetFound: boolean;
  completed: boolean;
}

export interface TraversalResult {
  algorithm: TraversalAlgorithm;
  state: TraversalState;
  pathNodeIds: ID[];
  pathEdgeIds: ID[];
}

export interface NavigationState {
  currentNodeId?: ID;
  tentativeDistances: Record<ID, number>;
  previousNodeById: Record<ID, ID | null>;
  exploredNodeIds: ID[];
  frontierNodeIds: ID[];
  selectedRouteNodeIds: ID[];
  targetFound: boolean;
  completed: boolean;
  metric: WeightMetric;
}

export interface NavigationResult {
  reachable: boolean;
  pathNodeIds: ID[];
  pathEdgeIds: ID[];
  totalCost: number | null;
  metric: WeightMetric;
  exploredNodeIds: ID[];
}

export interface EnvironmentConfig {
  templateId: string;
  theme: string;
  spawnPosition?: Vector3;
  targetPosition?: Vector3;
  obstacles?: ObstacleConfig[];
  landmarks?: LandmarkConfig[];
  visualMetadata?: Record<string, unknown>;
}

export interface ObstacleConfig {
  id: ID;
  position?: Vector3;
  blocksEdgeIds?: ID[];
  metadata?: Record<string, unknown>;
}

export interface LandmarkConfig {
  id: ID;
  position?: Vector3;
  metadata?: Record<string, unknown>;
}

export interface WorldConfig {
  id: WorldId;
  title: string;
  description: string;
  learningThemes: string[];
  levelIds: ID[];
  order: number;
  unlockRequirements?: ID[];
}

export type SuccessCondition =
  | { type: "REACH_TARGET" }
  | { type: "CONNECT_NODES" }
  | { type: "PATH_MAX_EDGES"; maxEdges: number }
  | { type: "PATH_MAX_COST"; metric: WeightMetric; maxCost: number }
  | { type: "POSITION_WITHIN_TOLERANCE"; tolerance?: number };

export interface FailureCondition {
  type: string;
  params?: Record<string, unknown>;
}

export interface MissionConfig {
  objective: string;
  startNodeId?: ID;
  targetNodeId?: ID;
  allowedInteractions: string[];
  constraints?: Record<string, unknown>;
  successConditions: SuccessCondition[];
  failureConditions?: FailureCondition[];
}

export interface HintConfig {
  id: ID;
  order: number;
  message: string;
  trigger?: string;
}

export interface FeedbackConfig {
  successMessage: string;
  failureMessages?: string[];
  explanation?: string;
  retryMessage?: string;
}

export interface AssessmentCriterion {
  id: ID;
  skillId: string;
  description: string;
  evidenceType: string;
  weight?: number;
}

export interface AssessmentConfig {
  skillIds: string[];
  criteria: AssessmentCriterion[];
  masteryRequirements?: string[];
}

export interface GeometryConfig {
  coordinateSystem: "cartesian-2d" | "grid";
  referencePoints?: {
    id: ID;
    position: Vector2;
    measuredDistance?: number;
  }[];
  targetPosition?: Vector2;
  tolerance?: number;
}

export interface ExtensionConfig {
  id: ID;
  type: string;
  config: Record<string, unknown>;
}

export interface LevelConfig {
  id: ID;
  worldId: WorldId;
  title: string;
  description: string;
  difficulty: Difficulty;
  ageGroups: AgeGroup[];
  order: number;
  learningObjectives: string[];
  narrative: {
    introduction: string;
    completion?: string;
  };
  engineRequirements: string[];
  environment: EnvironmentConfig;
  graph?: GraphConfig;
  geometry?: GeometryConfig;
  mission: MissionConfig;
  hints: HintConfig[];
  feedback: FeedbackConfig;
  assessment: AssessmentConfig;
  unlockRequirements?: ID[];
  extensions?: ExtensionConfig[];
}

export interface SkillEvidence {
  skillId: ID;
  evidenceType: string;
  value: number | string | boolean;
  description?: string;
}

export interface AssessmentResult {
  sessionId: ID;
  levelId: ID;
  completed: boolean;
  skillEvidence: SkillEvidence[];
  attempts: number;
  hintsUsed: number;
  independentlyCompleted: boolean;
  completionTimeMs?: number;
}

export interface VisualNodeMapping {
  nodeId: ID;
  objectId: ID;
  worldPosition: Vector3;
}

export interface VisualEdgeMapping {
  edgeId: ID;
  objectId: ID;
  sourceNodeId: ID;
  targetNodeId: ID;
}

export interface GameError {
  code: string;
  message: string;
  source: "engine" | "curriculum" | "frontend" | "integration";
  details?: Record<string, unknown>;
  recoverable: boolean;
}
