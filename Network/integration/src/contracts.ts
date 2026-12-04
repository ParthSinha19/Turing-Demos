export type AlgorithmChoice = 'bfs' | 'dfs';
export type MetricChoice = 'distance' | 'time' | 'cost';

export type FrontendEventType =
  | 'GRAPH_INITIALISED'
  | 'NODE_DISCOVERED'
  | 'NODE_VISITED'
  | 'EDGE_TRAVERSED'
  | 'FRONTIER_UPDATED'
  | 'BACKTRACK_STARTED'
  | 'PATH_FOUND'
  | 'SEARCH_COMPLETED'
  | 'DISTANCE_UPDATED'
  | 'NODE_SELECTED'
  | 'ROAD_BLOCKED'
  | 'ROAD_UNBLOCKED'
  | 'ROUTE_RECALCULATED'
  | 'COMPONENTS_UPDATED'
  | 'POSITION_ESTIMATED'
  | 'SIMULATION_UPDATED'
  | 'MISSION_STATE_UPDATED'
  | 'ASSESSMENT_UPDATED'
  | 'ERROR_OCCURRED';

export interface FrontendEvent {
  eventId: string;
  type: FrontendEventType;
  sequence: number;
  timestamp: number;
  sessionId: string;
  runId: string;
  payload: unknown;
}

export interface RealFrontendPort {
  play(): void;
  pause(): void;
  step(): void;
  reset(): void;
  replay(): void;
  setSpeed(multiplier: number): void;
  subscribe(listener: (event: FrontendEvent) => void): () => void;
  dispose(): void;
  selectAlgorithm(algorithm: AlgorithmChoice): void;
  selectMetric(metric: MetricChoice): void;
  getSelectedAlgorithm(): AlgorithmChoice;
  getSelectedMetric(): MetricChoice;
  recordHintUsed(): void;
  setEdgeBlocked(edgeId: string, blocked: boolean): void;
  submitPosition(position: { x: number; y: number }): void;
  submitNumericAnswer(interactionId: string, value: number): void;
  submitChoice(interactionId: string, value: string | boolean | number): void;
}

export interface MissionAvailability {
  levelId: string;
  status: 'available' | 'completed' | 'locked';
  nextLevelId?: string;
}
