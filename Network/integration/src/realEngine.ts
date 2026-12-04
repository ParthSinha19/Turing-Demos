import {
  AssessmentTracker,
  DijkstraSession,
  EngineEventBus,
  ExecutionController,
  GeometryService,
  Graph,
  NavigationPlanner,
  TraversalSession,
  analyseNetwork,
  createRuntimeId,
  publishEngineError,
  type EngineEvent,
  type LevelConfig,
  type BearingMeasurement,
  type WeightMetric,
} from '@world-network/engine';
import { evaluateCurriculumMission, type EngineEvidence } from './missionEvaluator.js';
import type {
  AlgorithmChoice,
  FrontendEvent,
  FrontendEventType,
  MetricChoice,
  RealFrontendPort,
} from './contracts.js';

interface Steppable {
  step(): unknown;
  reset(): void;
  isCompleted(): boolean;
}

interface EventLike {
  type: string;
  payload: Record<string, unknown>;
  eventId: string;
  sequence: number;
  timestamp: number;
  sessionId: string;
  runId: string;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textArray(value: unknown): string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string') ? value : [];
}

function getConditions(level: LevelConfig): Array<Record<string, unknown>> {
  return (level.mission.successConditions as unknown as unknown[]).filter(record);
}

function metricFromLevel(level: LevelConfig): WeightMetric {
  const candidate = getConditions(level).find(condition =>
    condition['metric'] === 'distance' || condition['metric'] === 'time' || condition['metric'] === 'cost',
  )?.['metric'];
  if (candidate === 'distance' || candidate === 'time' || candidate === 'cost') return candidate;
  const edges = level.graph?.edges ?? [];
  for (const metric of ['distance', 'time', 'cost'] as const) {
    if (edges.every(edge => edge.blocked || edge.weights?.[metric] !== undefined)) return metric;
  }
  return 'distance';
}

function algorithmFromLevel(level: LevelConfig): AlgorithmChoice {
  const requirements = level.engineRequirements;
  if (requirements.includes('traversal.dfs') && !requirements.includes('traversal.bfs')) return 'dfs';
  return 'bfs';
}

function toFrontendEvent(event: EngineEvent, graph: Graph | null): FrontendEvent | null {
  const raw = event as unknown as EventLike;
  const allowed: FrontendEventType[] = [
    'GRAPH_INITIALISED', 'NODE_DISCOVERED', 'NODE_VISITED', 'EDGE_TRAVERSED', 'FRONTIER_UPDATED',
    'BACKTRACK_STARTED', 'PATH_FOUND', 'SEARCH_COMPLETED', 'DISTANCE_UPDATED', 'NODE_SELECTED',
    'ROAD_BLOCKED', 'ROAD_UNBLOCKED', 'ROUTE_RECALCULATED', 'COMPONENTS_UPDATED',
    'POSITION_ESTIMATED', 'SIMULATION_UPDATED', 'MISSION_STATE_UPDATED', 'ASSESSMENT_UPDATED', 'ERROR_OCCURRED',
  ];
  if (!allowed.includes(raw.type as FrontendEventType)) return null;
  let payload: unknown = raw.payload;
  if (raw.type === 'ASSESSMENT_UPDATED') {
    payload = raw.payload['result'] ?? raw.payload;
  } else if (raw.type === 'ROUTE_RECALCULATED') {
    const nodeIds = textArray(raw.payload['pathNodeIds'] ?? raw.payload['nodeIds']);
    const suppliedEdges = textArray(raw.payload['pathEdgeIds'] ?? raw.payload['edgeIds']);
    const edgeIds = suppliedEdges.length > 0 || nodeIds.length <= 1
      ? suppliedEdges
      : nodeIds.slice(1).map((nodeId, index) => {
          const previous = nodeIds[index];
          return previous && graph ? graph.getEdgeBetween(previous, nodeId)?.id : undefined;
        }).filter((edgeId): edgeId is string => edgeId !== undefined);
    payload = {
      nodeIds,
      edgeIds,
      totalCost: raw.payload['totalCost'],
      metric: raw.payload['metric'],
    };
  }
  return {
    eventId: raw.eventId,
    type: raw.type as FrontendEventType,
    sequence: raw.sequence,
    timestamp: raw.timestamp,
    sessionId: raw.sessionId,
    runId: raw.runId,
    payload,
  };
}

class AnalysisExecution implements Steppable {
  private completed = false;

  constructor(
    private readonly graph: Graph,
    private readonly level: LevelConfig,
    private readonly eventBus: EngineEventBus,
    private readonly onComplete: () => void,
  ) {}

  step(): void {
    if (this.completed) return;
    analyseNetwork(this.graph, this.eventBus);
    const measurements = this.level.geometry?.referencePoints
      ?.filter(point => point.measuredDistance !== undefined)
      .map(point => ({ anchor: point.position, distance: point.measuredDistance! })) ?? [];
    const visualMetadata = this.level.environment.visualMetadata;
    const rawBearings = record(visualMetadata) && Array.isArray(visualMetadata['bearingMeasurements'])
      ? visualMetadata['bearingMeasurements']
      : [];
    const bearings: BearingMeasurement[] = rawBearings.flatMap((item): BearingMeasurement[] => {
      if (!record(item) || typeof item['originId'] !== 'string' || typeof item['angleDegrees'] !== 'number') return [];
      const anchor = this.level.geometry?.referencePoints?.find(point => point.id === item['originId'])?.position;
      if (!anchor || !Number.isFinite(item['angleDegrees'])) return [];
      return [{ anchor, bearingRadians: item['angleDegrees'] * Math.PI / 180 }];
    });
    try {
      const geometry = new GeometryService(this.eventBus);
      if (bearings.length >= 2) geometry.estimateByBearings(bearings);
      else if (measurements.length >= 3) geometry.estimateByDistances(measurements);
    } catch (error) {
      publishEngineError(error, this.eventBus, 'engine', true);
    }
    this.completed = true;
    this.onComplete();
  }

  reset(): void {
    this.completed = false;
  }

  isCompleted(): boolean {
    return this.completed;
  }
}

class SessionExecution implements Steppable {
  private failed = false;

  constructor(
    private readonly session: TraversalSession | DijkstraSession,
    private readonly eventBus: EngineEventBus,
  ) {}

  step(): void {
    if (this.isCompleted()) return;
    try {
      this.session.step();
    } catch (error) {
      this.failed = true;
      publishEngineError(error, this.eventBus, 'engine', true);
    }
  }

  reset(): void {
    this.failed = false;
    this.session.reset();
  }

  isCompleted(): boolean {
    return this.failed || this.session.state.completed;
  }
}

/**
 * Integration-side adapter: it owns no graph or pathfinding algorithms. It translates
 * Agent 1 events and controls into Agent 3's FrontendPort contract.
 */
export class RealEnginePort implements RealFrontendPort {
  private readonly listeners = new Set<(event: FrontendEvent) => void>();
  private readonly eventBus = new EngineEventBus(createRuntimeId('game-session'));
  private readonly unsubscribeEngine: () => void;
  private graph: Graph | null = null;
  private execution: Steppable | null = null;
  private controller: ExecutionController<unknown> | null = null;
  private assessment: AssessmentTracker;
  private selectedAlgorithm: AlgorithmChoice;
  private selectedMetric: MetricChoice;
  private algorithmExplicit = false;
  private metricExplicit = false;
  private attemptRecorded = false;
  private visitedNodeIds: string[] = [];
  private pathNodeIds: string[] = [];
  private pathEdgeIds: string[] = [];
  private backtrackCount = 0;
  private routeCost: number | null = null;
  private routeMetric: WeightMetric | null = null;
  private routeRecalculatedAfterChange = false;
  private readonly changedEdgeIds = new Set<string>();
  private submittedPosition: { x: number; y: number } | undefined;
  private submittedNumericValues: Record<string, number> = {};
  private submittedChoices: Record<string, string | boolean | number> = {};

  constructor(private readonly level: LevelConfig) {
    this.selectedAlgorithm = algorithmFromLevel(level);
    this.selectedMetric = metricFromLevel(level);
    this.assessment = new AssessmentTracker(this.eventBus.sessionId, level.id, this.eventBus);
    this.unsubscribeEngine = this.eventBus.subscribe(event => this.handleEngineEvent(event));
  }

  subscribe(listener: (event: FrontendEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  play(): void {
    if (!this.attemptRecorded) {
      this.assessment.recordAttempt();
      this.attemptRecorded = true;
    }
    this.controller?.play();
  }

  pause(): void {
    this.controller?.pause();
  }

  step(): void {
    if (!this.attemptRecorded) {
      this.assessment.recordAttempt();
      this.attemptRecorded = true;
    }
    this.controller?.step();
  }

  reset(): void {
    this.startNewRun();
  }

  replay(): void {
    this.startNewRun();
    this.play();
  }

  setSpeed(multiplier: number): void {
    this.controller?.setSpeed(multiplier);
  }

  selectAlgorithm(algorithm: AlgorithmChoice): void {
    const allowed = this.allowedAlgorithms();
    if (!allowed.includes(algorithm)) {
      publishEngineError(new Error(`Algorithm '${algorithm}' is not configured for level '${this.level.id}'.`), this.eventBus, 'integration', true);
      return;
    }
    this.selectedAlgorithm = algorithm;
    this.algorithmExplicit = true;
    this.startNewRun();
    for (const condition of getConditions(this.level)) {
      if (condition['type'] === 'choice-selected' && ['search-strategy', 'best-strategy'].includes(String(condition['interactionId']))) {
        this.submittedChoices[String(condition['interactionId'])] = algorithm.toUpperCase();
      }
    }
    this.assessment.recordAlgorithmSelection(algorithm.toUpperCase());
  }

  selectMetric(metric: MetricChoice): void {
    if (!this.level.engineRequirements.includes('navigation.dijkstra')) return;
    const required = (this.level.graph?.edges ?? []).filter(edge => !edge.blocked);
    if (required.some(edge => edge.weights?.[metric] === undefined)) {
      publishEngineError(new Error(`This level does not provide a '${metric}' weight for every available road.`), this.eventBus, 'integration', true);
      return;
    }
    this.selectedMetric = metric;
    this.metricExplicit = true;
    this.startNewRun();
    for (const condition of getConditions(this.level)) {
      if (condition['type'] === 'choice-selected' && condition['interactionId'] === 'route-metric') {
        this.submittedChoices['route-metric'] = metric;
      }
    }
    this.assessment.recordAlgorithmSelection(`DIJKSTRA:${metric}`);
  }

  getSelectedAlgorithm(): AlgorithmChoice {
    return this.selectedAlgorithm;
  }

  getSelectedMetric(): MetricChoice {
    return this.selectedMetric;
  }

  recordHintUsed(): void {
    this.assessment.recordHintUsed();
  }

  setEdgeBlocked(edgeId: string, blocked: boolean): void {
    if (!this.graph) return;
    try {
      this.graph.setEdgeBlocked(edgeId, blocked);
      this.changedEdgeIds.add(edgeId);
      this.eventBus.publish(blocked ? 'ROAD_BLOCKED' : 'ROAD_UNBLOCKED', { edgeId });
      if (this.level.engineRequirements.includes('navigation.dijkstra') && this.level.mission.startNodeId && this.level.mission.targetNodeId) {
        const result = new NavigationPlanner(this.graph, this.eventBus).recalculateRoute(
          this.level.mission.startNodeId,
          this.level.mission.targetNodeId,
          this.selectedMetric,
        );
        this.routeRecalculatedAfterChange = true;
        this.pathNodeIds = [...result.pathNodeIds];
        this.pathEdgeIds = [...result.pathEdgeIds];
        this.routeCost = result.totalCost;
        this.routeMetric = result.metric;
        this.evaluateAndPublish();
      } else {
        analyseNetwork(this.graph, this.eventBus);
        this.evaluateAndPublish();
      }
    } catch (error) {
      publishEngineError(error, this.eventBus, 'integration', true);
    }
  }

  /** Submit a learner-placed marker for geometry missions; no estimate is fabricated. */
  submitPosition(position: { x: number; y: number }): void {
    if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) return;
    this.submittedPosition = { ...position };
    this.evaluateAndPublish();
  }

  /** Submit a learner-entered numeric answer for authored numeric conditions. */
  submitNumericAnswer(interactionId: string, value: number): void {
    if (!Number.isFinite(value)) return;
    this.submittedNumericValues[interactionId] = value;
    this.evaluateAndPublish();
  }

  /** Record an explicit learner choice; the curriculum decides what value is correct. */
  submitChoice(interactionId: string, value: string | boolean | number): void {
    if (!interactionId.trim()) return;
    if (typeof value === 'string' && !value.trim()) return;
    this.submittedChoices[interactionId] = value;
    this.evaluateAndPublish();
  }

  dispose(): void {
    this.controller?.dispose();
    this.controller = null;
    this.execution = null;
    this.unsubscribeEngine();
    this.listeners.clear();
  }

  private allowedAlgorithms(): AlgorithmChoice[] {
    const requirements = this.level.engineRequirements;
    const choices: AlgorithmChoice[] = [];
    if (requirements.includes('traversal.bfs')) choices.push('bfs');
    if (requirements.includes('traversal.dfs')) choices.push('dfs');
    return choices.length ? choices : [this.selectedAlgorithm];
  }

  private startNewRun(): void {
    this.controller?.dispose();
    this.controller = null;
    this.execution = null;
    this.graph = null;
    this.eventBus.beginRun(createRuntimeId(`run-${this.level.id}`));
    this.visitedNodeIds = [];
    this.pathNodeIds = [];
    this.pathEdgeIds = [];
    this.backtrackCount = 0;
    this.routeCost = null;
    this.routeMetric = null;
    this.routeRecalculatedAfterChange = false;
    this.changedEdgeIds.clear();
    this.submittedPosition = undefined;
    this.submittedNumericValues = {};
    this.submittedChoices = {};
    this.attemptRecorded = false;

    try {
      // Geometry-only curriculum levels still receive an empty authoritative Graph so
      // the same engine session, event stream and mission evaluator can be used.
      this.graph = new Graph(this.level.graph ?? { nodes: [], edges: [] });
      this.eventBus.publish('GRAPH_INITIALISED', {
        nodeIds: this.graph.getNodes().map(node => node.id),
        edgeIds: this.graph.getEdges().map(edge => edge.id),
      });
      this.applyInitialNetworkChanges();
      this.execution = this.createExecution();
      this.controller = new ExecutionController<unknown>(this.execution, 620);
    } catch (error) {
      publishEngineError(error, this.eventBus, 'integration', false);
    }
  }

  private applyInitialNetworkChanges(): void {
    if (!this.graph) return;
    const alreadyBlocked = new Set(this.graph.getEdges().filter(edge => edge.blocked).map(edge => edge.id));
    for (const edgeId of alreadyBlocked) this.eventBus.publish('ROAD_BLOCKED', { edgeId });

    const constraints = record(this.level.mission.constraints) ? this.level.mission.constraints : {};
    const changes = Array.isArray(constraints['initialNetworkChanges']) ? constraints['initialNetworkChanges'] : [];
    const obstacleEdges = (this.level.environment.obstacles ?? []).flatMap(obstacle => obstacle.blocksEdgeIds ?? []);
    const requestedBlocks = [
      ...changes.filter(record).filter(change => change['type'] === 'block-edge').map(change => change['edgeId']),
      ...obstacleEdges,
    ].filter((edgeId): edgeId is string => typeof edgeId === 'string');
    for (const edgeId of requestedBlocks) {
      if (!this.graph.getEdge(edgeId)) {
        publishEngineError(new Error(`Configured closure refers to missing edge '${edgeId}'.`), this.eventBus, 'curriculum', true);
        continue;
      }
      this.changedEdgeIds.add(edgeId);
      if (!this.graph.getEdge(edgeId)?.blocked) {
        this.graph.setEdgeBlocked(edgeId, true);
        this.eventBus.publish('ROAD_BLOCKED', { edgeId });
      }
    }
  }

  private createExecution(): Steppable {
    if (!this.graph) throw new Error('Graph must be initialised before an execution is created.');
    const start = this.level.mission.startNodeId;
    const target = this.level.mission.targetNodeId;
    const requirements = this.level.engineRequirements;

    if (requirements.includes('navigation.dijkstra') && start && target) {
      const session = new DijkstraSession(this.graph, start, target, this.selectedMetric, this.eventBus);
      return new SessionExecution(session, this.eventBus);
    }
    if ((requirements.includes('traversal.bfs') || requirements.includes('traversal.dfs') || requirements.includes('traversal.path-reconstruction')) && start) {
      const session = new TraversalSession(
        this.graph,
        this.selectedAlgorithm,
        start,
        target,
        this.eventBus,
      );
      return new SessionExecution(session, this.eventBus);
    }
    return new AnalysisExecution(this.graph, this.level, this.eventBus, () => this.evaluateAndPublish());
  }

  private handleEngineEvent(event: EngineEvent): void {
    const raw = event as unknown as EventLike;
    if (raw.type === 'NODE_VISITED') {
      const nodeId = raw.payload['nodeId'];
      if (typeof nodeId === 'string') this.visitedNodeIds.push(nodeId);
    } else if (raw.type === 'BACKTRACK_STARTED') {
      this.backtrackCount += 1;
    } else if (raw.type === 'PATH_FOUND') {
      this.pathNodeIds = textArray(raw.payload['nodeIds']);
      this.pathEdgeIds = textArray(raw.payload['edgeIds']);
      const cost = raw.payload['totalCost'];
      if (typeof cost === 'number' && Number.isFinite(cost)) this.routeCost = cost;
      const metric = raw.payload['metric'];
      if (metric === 'distance' || metric === 'time' || metric === 'cost') this.routeMetric = metric;
    } else if (raw.type === 'ROUTE_RECALCULATED') {
      this.routeRecalculatedAfterChange = true;
      this.pathNodeIds = textArray(raw.payload['pathNodeIds']);
      this.pathEdgeIds = textArray(raw.payload['pathEdgeIds']);
      const cost = raw.payload['totalCost'];
      if (typeof cost === 'number' && Number.isFinite(cost)) this.routeCost = cost;
      const metric = raw.payload['metric'];
      if (metric === 'distance' || metric === 'time' || metric === 'cost') this.routeMetric = metric;
    }

    const frontendEvent = toFrontendEvent(event, this.graph);
    if (frontendEvent) for (const listener of [...this.listeners]) listener(frontendEvent);

    if (raw.type === 'SEARCH_COMPLETED') this.evaluateAndPublish();
  }

  private currentEvidence(): EngineEvidence {
    const dijkstra = this.level.engineRequirements.includes('navigation.dijkstra');
    const algorithm = dijkstra ? 'dijkstra' : (this.level.engineRequirements.includes('traversal.dfs') && !this.level.engineRequirements.includes('traversal.bfs') ? 'dfs' : this.selectedAlgorithm);
    const target = this.level.mission.targetNodeId;
    return {
      algorithm: this.execution instanceof SessionExecution && dijkstra ? 'dijkstra' : algorithm,
      selectedAlgorithmExplicitly: this.algorithmExplicit,
      metric: this.selectedMetric,
      selectedMetricExplicitly: this.metricExplicit,
      pathNodeIds: [...this.pathNodeIds],
      pathEdgeIds: [...this.pathEdgeIds],
      visitedNodeIds: [...this.visitedNodeIds],
      backtrackCount: this.backtrackCount,
      reachedTarget: !!target && this.pathNodeIds.at(-1) === target,
      routeCost: this.routeCost,
      routeMetric: this.routeMetric,
      routeRecalculatedAfterChange: this.routeRecalculatedAfterChange,
      submittedPosition: this.submittedPosition,
      submittedNumericValues: this.submittedNumericValues,
      submittedChoices: this.submittedChoices,
      changedEdgeIds: this.changedEdgeIds,
    };
  }

  private evaluateAndPublish(): void {
    if (!this.graph) return;
    const result = evaluateCurriculumMission(this.level, this.graph, this.currentEvidence());
    if (result.completed && !this.assessment.getResult().completed) {
      const skill = this.level.assessment.skillIds[0];
      if (skill) this.assessment.recordEvidence({
        skillId: skill,
        evidenceType: 'engine-verified-mission-condition',
        value: true,
        description: `All ${result.conditions.length} configured core success conditions were satisfied by engine evidence.`,
      });
      this.assessment.setCompleted(this.assessment.getResult().hintsUsed === 0);
    }
    this.eventBus.publish('MISSION_STATE_UPDATED', {
      missionId: this.level.id,
      completed: result.completed,
      conditions: result.conditions,
    });
  }
}

export function createRealFrontendPort(level: LevelConfig): RealFrontendPort {
  return new RealEnginePort(level);
}
