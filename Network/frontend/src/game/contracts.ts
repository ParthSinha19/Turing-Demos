/** Contract v1 baseline. Payloads not specified in v1 are frontend bindings, not engine APIs. */
export type ID = string;
export type WorldId = 'island-explorer' | 'network-city' | 'space-detective' | 'grid-city' | 'route-masters' | 'navigator-hq';
export type Difficulty = 'discover' | 'experiment' | 'master';
export type AgeGroup = 'year-3-4' | 'year-5-6';
export interface Vector2 { x: number; y: number }
export interface Vector3 extends Vector2 { z: number }
export type WeightMetric = 'distance' | 'time' | 'cost';
export interface GraphNode { id: ID; position?: Vector2; metadata?: Record<string, unknown> }
export interface GraphEdge { id: ID; source: ID; target: ID; directed?: boolean; weights?: Partial<Record<WeightMetric, number>>; blocked?: boolean; metadata?: Record<string, unknown> }
export interface GraphConfig { directed?: boolean; nodes: GraphNode[]; edges: GraphEdge[] }
export interface WorldConfig { id: WorldId; title: string; description: string; learningThemes: string[]; levelIds: ID[]; order: number; unlockRequirements?: ID[] }
export interface EnvironmentConfig { templateId: string; theme: string; spawnPosition?: Vector3; targetPosition?: Vector3; obstacles?: Record<string, unknown>[]; landmarks?: Record<string, unknown>[]; visualMetadata?: Record<string, unknown> }
export interface GeometryConfig { coordinateSystem: 'cartesian-2d' | 'grid'; referencePoints?: { id: ID; position: Vector2; measuredDistance?: number }[]; targetPosition?: Vector2; tolerance?: number }
export interface HintConfig { id: ID; order: number; message: string; trigger?: string }
export interface AssessmentCriterion { id: ID; skillId: ID; description: string; evidenceType: string; weight?: number }
export interface LevelConfig {
 id: ID; worldId: WorldId; title: string; description: string; difficulty: Difficulty; ageGroups: AgeGroup[]; order: number;
 learningObjectives: string[]; narrative: { introduction: string; completion?: string }; engineRequirements: string[]; environment: EnvironmentConfig;
 graph?: GraphConfig; geometry?: GeometryConfig;
 mission: { objective: string; startNodeId?: ID; targetNodeId?: ID; allowedInteractions: string[]; constraints?: Record<string, unknown>; successConditions: Record<string, unknown>[]; failureConditions?: Record<string, unknown>[] };
 hints: HintConfig[]; feedback: { successMessage: string; failureMessages?: string[]; explanation?: string; retryMessage?: string };
 assessment: { skillIds: ID[]; criteria: AssessmentCriterion[]; masteryRequirements?: string[] }; unlockRequirements?: ID[]; extensions?: Record<string, unknown>[];
}
export type EngineEventType = 'GRAPH_INITIALISED' | 'NODE_DISCOVERED' | 'NODE_VISITED' | 'EDGE_TRAVERSED' | 'FRONTIER_UPDATED' | 'BACKTRACK_STARTED' | 'PATH_FOUND' | 'SEARCH_COMPLETED' | 'DISTANCE_UPDATED' | 'NODE_SELECTED' | 'ROAD_BLOCKED' | 'ROAD_UNBLOCKED' | 'ROUTE_RECALCULATED' | 'COMPONENTS_UPDATED' | 'POSITION_ESTIMATED' | 'SIMULATION_UPDATED' | 'MISSION_STATE_UPDATED' | 'ASSESSMENT_UPDATED' | 'ERROR_OCCURRED';
export interface EngineEvent<T = unknown> { eventId: ID; type: EngineEventType; sequence: number; timestamp: number; sessionId: ID; runId: ID; payload: T }
export interface EngineController { play(): void; pause(): void; step(): void; reset(): void; replay(): void; setSpeed(multiplier: number): void }
export interface SkillEvidence { skillId: ID; evidenceType: string; value: number | string | boolean; description?: string }
export interface AssessmentResult { sessionId: ID; levelId: ID; completed: boolean; skillEvidence: SkillEvidence[]; attempts: number; hintsUsed: number; independentlyCompleted: boolean; completionTimeMs?: number }
export interface VisualNodeMapping { nodeId: ID; objectId: ID; worldPosition: Vector3 }
export interface VisualEdgeMapping { edgeId: ID; objectId: ID; sourceNodeId: ID; targetNodeId: ID }
/** Integration-side port: wrap the real engine rather than expecting it to implement this. */
export interface FrontendPort extends EngineController {
 subscribe(listener: (event: EngineEvent) => void): () => void;
 dispose(): void;
 selectAlgorithm?(algorithm: 'bfs' | 'dfs'): void;
 selectMetric?(metric: WeightMetric): void;
 getSelectedAlgorithm?(): 'bfs' | 'dfs';
 getSelectedMetric?(): WeightMetric;
 recordHintUsed?(): void;
 setEdgeBlocked?(edgeId: ID, blocked: boolean): void;
 submitPosition?(position: Vector2): void;
 submitNumericAnswer?(interactionId: string, value: number): void;
 submitChoice?(interactionId: string, value: string | boolean | number): void;
}
export interface MissionAvailability { levelId: ID; status: 'available' | 'completed' | 'locked'; nextLevelId?: ID }
export interface CurriculumPort { worlds: WorldConfig[]; levels: LevelConfig[]; availability: MissionAvailability[] }
