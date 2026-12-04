# PROJECT_CONTRACT.md
# THE WORLD IS A NETWORK
## Shared Technical Architecture, Interfaces & Development Agreement

**Version:** 1.0  
**Status:** Initial development contract  
**Target audience:** Agents 1, 2, 3 and 4  
**Project type:** Modular educational exploration game  
**Target users:** UK school pupils in Years 3–6

---

# 1. PROJECT OVERVIEW

The World Is a Network is an interactive educational exploration game that introduces children to the concepts behind mapping, navigation, graph theory, geometry, algorithms and computational thinking.

The project consists of six connected educational worlds:

1. Island Explorer — Graph Traversal.
2. Network City — Node and Network Analysis.
3. Space Detective — Triangulation and Trilateration.
4. Grid City — Coordinates and Mapping.
5. Route Masters — Route Optimisation.
6. Navigator HQ — Intelligent Navigation.

The development process uses four specialist agents.

| Agent | Responsibility | Ownership |
|---|---|---|
| Agent 1 | Game Logic Engine | Algorithms, simulation, events, assessment infrastructure |
| Agent 2 | Curriculum and Missions | Learning objectives, level configurations, progression, assessment design |
| Agent 3 | 3D Frontend | Visual worlds, UI, camera, animations, player interactions |
| Agent 4 | Integration Architect | Compatibility, integration, testing, debugging and final delivery |

Agents 1, 2 and 3 develop independently and simultaneously.

Agent 4 integrates their completed deliverables.

**This document is the shared technical agreement. All three development agents must follow it.**

---

# 2. CORE ARCHITECTURAL PRINCIPLES

The project must follow these principles.

### 2.1 Separation of responsibilities

- The engine determines what happens.
- The curriculum determines what children should learn and what constitutes mission success.
- The frontend determines how the experience looks and how children interact with it.
- The integration layer connects these systems.

No agent should duplicate another agent's primary responsibilities.

### 2.2 Single source of truth

| Information | Authoritative owner |
|---|---|
| Graph structure and algorithm state | Agent 1 |
| Level objectives and mission rules | Agent 2 |
| Visual representation and UI state | Agent 3 |
| Integration and compatibility decisions | Agent 4 |

The frontend must not independently calculate BFS, DFS, Dijkstra or other algorithm outcomes.

The curriculum must not implement its own graph algorithms.

The engine must not hardcode individual educational missions.

### 2.3 Data-driven architecture

Worlds and missions must be configurable through structured data.

Avoid hardcoding individual levels into frontend components or engine modules.

### 2.4 Framework independence

The engine must not depend on React, Three.js or React Three Fiber.

The curriculum must not depend on a frontend framework.

The frontend may use React and Three.js but must communicate through documented interfaces.

### 2.5 Lightweight performance

The final product must work on ordinary school laptops and tablets.

Prioritise efficient architecture and reusable assets over unnecessary complexity.

---

# 3. TECHNICAL STACK AND REPOSITORY ORGANISATION

## 3.1 Preferred technology

**Core engine**
- TypeScript.
- Framework-independent modules.
- Unit testing using an appropriate TypeScript-compatible framework.

**Curriculum**
- JSON or TypeScript-compatible data structures.
- JSON Schema or equivalent validation.
- Machine-readable configuration files.

**Frontend**
- React.
- TypeScript.
- Three.js.
- React Three Fiber.
- Drei where appropriate.
- CSS and lightweight animation libraries.

**Integration**
- TypeScript.
- Shared interfaces.
- Adapter-based communication.
- Automated integration and end-to-end testing.

Agents may recommend alternatives when there is a clear technical reason. Document the decision before introducing a major deviation.

## 3.2 Suggested repository structure

```text
the-world-is-a-network/
│
├── PROJECT_CONTRACT.md
├── PROJECT_STATUS.md
├── INTEGRATION_DECISIONS.md
├── INTEGRATION_TESTS.md
├── FINAL_HANDOVER.md
│
├── engine/                       # Agent 1
│   ├── graph/
│   ├── traversal/
│   ├── network/
│   ├── geometry/
│   ├── navigation/
│   ├── simulation/
│   └── assessment/
│
├── curriculum/                   # Agent 2
│   ├── schemas/
│   ├── worlds/
│   │   ├── island-explorer/
│   │   ├── network-city/
│   │   ├── space-detective/
│   │   ├── grid-city/
│   │   ├── route-masters/
│   │   └── navigator-hq/
│   └── docs/
│
├── frontend/                     # Agent 3
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── scenes/
│   │   ├── worlds/
│   │   ├── camera/
│   │   ├── interactions/
│   │   ├── animations/
│   │   ├── ui/
│   │   ├── adapters/
│   │   └── mocks/
│   └── public/
│
├── shared/
│   ├── types/
│   ├── events/
│   └── schemas/
│
├── integration/                  # Agent 4
│   ├── adapters/
│   ├── loaders/
│   └── configuration/
│
├── tests/
│   ├── unit/
│   ├── contract/
│   ├── integration/
│   └── e2e/
│
└── docs/
    ├── architecture/
    └── agent-handovers/
```

This is a target structure, not a requirement to reorganise existing working code unnecessarily.

---

# 4. SHARED DATA TYPES

All agents must use consistent identifiers and coordinate representations.

The following TypeScript definitions establish the shared baseline.

```ts
export type ID = string;

export type WorldId =
  | "island-explorer"
  | "network-city"
  | "space-detective"
  | "grid-city"
  | "route-masters"
  | "navigator-hq";

export type Difficulty =
  | "discover"
  | "experiment"
  | "master";

export type AgeGroup =
  | "year-3-4"
  | "year-5-6";

export interface Vector2 {
  x: number;
  y: number;
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}
```

IDs must be unique within their relevant data collection.

Use stable string identifiers rather than relying on array positions.

Use `Vector2` for graph and geometry calculations.

Use `Vector3` for frontend world positioning.

The frontend is responsible for translating between logical graph coordinates and 3D scene coordinates.

Do not assume that a graph coordinate directly corresponds to a Three.js world position.

---

# 5. GRAPH ENGINE CONTRACT — AGENT 1

Agent 1 owns the authoritative graph representation.

## 5.1 Graph types

```ts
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
```

Requirements:

- Node IDs must be unique.
- Edge IDs must be unique.
- Every edge must reference existing nodes.
- Weights must be valid non-negative values for Dijkstra.
- Blocked edges must not be used by route calculations.
- The engine must support graph mutation.

## 5.2 Required graph capabilities

Agent 1 must expose functionality for:

- Creating graphs.
- Cloning graphs.
- Adding and removing nodes.
- Adding and removing edges.
- Updating edge weights.
- Retrieving neighbours.
- Calculating node degree.
- Checking connectivity.
- Identifying isolated nodes.
- Identifying connected components.
- Checking reachability.

The exact internal implementation is Agent 1's decision.

The public API must be documented.

---

# 6. ALGORITHM EXECUTION CONTRACT — AGENT 1

All algorithms must support observable execution.

The engine must not expose only a final result.

## 6.1 Traversal state

```ts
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
```

BFS must expose its queue-based exploration.

DFS must expose its branch-based exploration and backtracking.

The engine must support path reconstruction.

BFS must find a fewest-edge path in an unweighted graph when a path exists.

DFS must not be presented as guaranteeing the shortest path.

## 6.2 Weighted navigation

Dijkstra must expose:

- Current node.
- Tentative distances.
- Updated distances.
- Previous-node relationships.
- Explored nodes.
- Selected route.
- Final route cost.

The engine must support optimisation by distance, time or cost.

```ts
export type WeightMetric =
  | "distance"
  | "time"
  | "cost";
```

A route's selected metric must be explicit.

Do not silently substitute one metric for another.

---

# 7. EVENT SYSTEM CONTRACT — AGENT 1 AND AGENT 3

The event system is the main communication mechanism between the engine and frontend.

Agent 1 produces events.

Agent 3 consumes and renders them.

Agent 4 verifies compatibility.

## 7.1 Standard event envelope

All engine events must follow a consistent structure.

```ts
export interface EngineEvent<T = unknown> {
  eventId: string;

  type: EngineEventType;

  sequence: number;

  timestamp: number;

  sessionId: ID;

  runId: ID;

  payload: T;
}
```

Requirements:

- `eventId` must uniquely identify the event.
- `sequence` must increase within a run.
- `sessionId` identifies the active gameplay session.
- `runId` identifies the current algorithm or simulation execution.
- `payload` must match the documented event type.

Events must be deterministic in their logical ordering for a reproducible execution.

The frontend must not depend on timestamps for ordering when sequence numbers are available.

## 7.2 Required event types

```ts
export type EngineEventType =
  | "GRAPH_INITIALISED"
  | "NODE_DISCOVERED"
  | "NODE_VISITED"
  | "EDGE_TRAVERSED"
  | "FRONTIER_UPDATED"
  | "BACKTRACK_STARTED"
  | "PATH_FOUND"
  | "SEARCH_COMPLETED"
  | "DISTANCE_UPDATED"
  | "NODE_SELECTED"
  | "ROAD_BLOCKED"
  | "ROAD_UNBLOCKED"
  | "ROUTE_RECALCULATED"
  | "COMPONENTS_UPDATED"
  | "POSITION_ESTIMATED"
  | "SIMULATION_UPDATED"
  | "MISSION_STATE_UPDATED"
  | "ASSESSMENT_UPDATED"
  | "ERROR_OCCURRED";
```

Each event must have a documented payload schema.

Example payloads:

```ts
export interface NodeVisitedPayload {
  nodeId: ID;
}

export interface EdgeTraversedPayload {
  edgeId: ID;
  sourceNodeId: ID;
  targetNodeId: ID;
}

export interface PathFoundPayload {
  nodeIds: ID[];
  edgeIds: ID[];
  totalCost?: number;
  metric?: WeightMetric;
}

export interface BacktrackPayload {
  fromNodeId: ID;
  toNodeId: ID;
}

export interface DistanceUpdatedPayload {
  nodeId: ID;
  previousDistance: number | null;
  newDistance: number;
}

export interface PositionEstimatedPayload {
  position: Vector2;
  confidence?: number;
  residualError?: number;
}
```

These examples establish the minimum shape, not an exhaustive list of payloads.

Agent 1 must publish the complete discriminated event union in the shared event definitions.

## 7.3 Event consumption

Agent 3 must provide an adapter that:

- Subscribes to engine events.
- Receives events in sequence.
- Maps event types to visual behaviours.
- Handles reset and replay.
- Handles missing or unexpected events safely.

Agent 3 must not calculate algorithm results from event sequences.

The engine remains authoritative.

---

# 8. ENGINE CONTROL CONTRACT — AGENT 1 AND AGENT 3

The engine must expose controls for execution.

The conceptual interface is:

```ts
export interface EngineController {
  play(): void;

  pause(): void;

  step(): void;

  reset(): void;

  replay(): void;

  setSpeed(multiplier: number): void;
}
```

This is the required public behaviour, not a mandate to use this exact class implementation.

Requirements:

- `play` starts or resumes execution.
- `pause` pauses execution.
- `step` advances one logical execution step.
- `reset` restores the initial run state.
- `replay` starts a fresh execution from the initial state.
- `setSpeed` controls presentation or execution pacing without changing algorithm correctness.

The frontend must expose appropriate controls.

The engine must define how commands behave when execution is already active, paused or completed.

---

# 9. CURRICULUM AND LEVEL DATA CONTRACT — AGENT 2

Agent 2 owns the authoritative curriculum and level configurations.

The curriculum must be machine-readable and data-driven.

## 9.1 World definition

```ts
export interface WorldConfig {
  id: WorldId;

  title: string;

  description: string;

  learningThemes: string[];

  levelIds: ID[];

  order: number;

  unlockRequirements?: ID[];
}
```

Each world must have a unique ID.

The frontend must not invent world progression rules.

## 9.2 Level definition

The following is the minimum required level configuration.

```ts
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
```

## 9.3 Environment configuration

```ts
export interface EnvironmentConfig {
  templateId: string;

  theme: string;

  spawnPosition?: Vector3;

  targetPosition?: Vector3;

  obstacles?: ObstacleConfig[];

  landmarks?: LandmarkConfig[];

  visualMetadata?: Record<string, unknown>;
}
```

`templateId` must refer to a documented frontend environment template.

Agent 3 should provide the supported template catalogue.

Agent 2 must not assume an undocumented environment template exists.

## 9.4 Mission configuration

```ts
export interface MissionConfig {
  objective: string;

  startNodeId?: ID;

  targetNodeId?: ID;

  allowedInteractions: string[];

  constraints?: Record<string, unknown>;

  successConditions: SuccessCondition[];

  failureConditions?: FailureCondition[];
}
```

Success conditions must be explicit and machine-evaluable wherever possible.

Examples:

- Reach the target node.
- Connect two isolated locations.
- Find a path with the fewest edges.
- Reach a destination within a specified cost.
- Estimate a position within an acceptable tolerance.

A condition that requires a child's written explanation must be represented separately from a purely computational condition.

## 9.5 Hints and feedback

```ts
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
```

Hints must become progressively more helpful.

Feedback must explain reasoning rather than merely report correctness.

## 9.6 Assessment configuration

```ts
export interface AssessmentConfig {
  skillIds: string[];

  criteria: AssessmentCriterion[];

  masteryRequirements?: string[];
}

export interface AssessmentCriterion {
  id: ID;

  skillId: string;

  description: string;

  evidenceType: string;

  weight?: number;
}
```

Assessment must measure understanding, reasoning and independence.

Speed must not be treated as the primary measure of mastery.

## 9.7 Geometry configuration

```ts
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
```

The actual geometry engine determines the calculated position.

The curriculum specifies the scenario and expected conditions.

## 9.8 Configuration validation

All world and level configurations must be validated before loading.

Check:

- Unique IDs.
- Valid world references.
- Valid node references.
- Valid start and target locations.
- Valid engine requirements.
- Valid environment template IDs.
- Defined objectives.
- Defined success conditions.
- Valid hint ordering.
- Valid assessment mappings.

Agent 2 must supply validation instructions and representative example levels.

---

# 10. FRONTEND CONTRACT — AGENT 3

Agent 3 owns the frontend and visual experience.

The frontend must consume the shared curriculum and engine contracts.

## 10.1 Frontend responsibilities

- Main menu.
- World selection.
- Level selection.
- Gameplay screen.
- 3D environments.
- Camera.
- Interactions.
- Animations.
- UI.
- Visual feedback.
- Accessibility.
- Audio controls.
- Performance settings.

## 10.2 Required visual worlds

The frontend must support:

| World | Environment template |
|---|---|
| Island Explorer | `island-world` |
| Network City | `network-city` |
| Space Detective | `space-environment` |
| Grid City | `grid-city` |
| Route Masters | `route-environment` |
| Navigator HQ | `navigation-hq` |

These IDs form the initial template catalogue.

Agent 3 must document any additional templates it introduces.

## 10.3 Logical-to-visual mapping

The engine uses logical node IDs and 2D positions.

The frontend maps these to visual objects.

Maintain a stable mapping:

```ts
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
```

A visual object must not become the authoritative representation of a graph node or edge.

The logical graph remains in Agent 1's engine.

## 10.4 Frontend mock mode

Agent 3 must implement a development mock mode.

Mock mode must provide:

- Sample graph data.
- Sample level configurations.
- Mock engine events.
- Mock mission completion.
- Mock assessment results.

The mock interfaces must follow the shared contracts.

Mock functionality must be isolated from production integration.

Agent 4 must be able to disable mock mode and connect the actual engine without rewriting the visual components.

## 10.5 UI and interaction state

The frontend may manage presentation state such as:

- Active world.
- Selected level.
- Selected visual object.
- Camera position.
- Current interface panel.
- Animation progress.
- Open hints panel.
- Audio settings.

It must not independently determine:

- Algorithm correctness.
- Final paths.
- Graph connectivity.
- Mission success.
- Assessment outcomes.
- Progression eligibility.

These decisions must come from the appropriate authoritative systems.

---

# 11. ASSESSMENT AND PROGRESSION CONTRACT

Agent 1 provides measurable execution and interaction evidence.

Agent 2 defines educational criteria and learning objectives.

Agent 3 displays assessment and progression information.

Agent 4 ensures these systems communicate correctly.

A conceptual result structure:

```ts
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

export interface SkillEvidence {
  skillId: ID;

  evidenceType: string;

  value: number | string | boolean;

  description?: string;
}
```

This is a shared data contract, not an instruction for Agent 1 to invent educational scoring criteria.

The curriculum determines how evidence is interpreted.

The frontend displays the result.

Progression must be driven by configured unlock requirements, not arbitrary frontend conditions.

---

# 12. COMMUNICATION AND ERROR HANDLING

All cross-module communication must be explicit and documented.

Requirements:

- Validate external configurations.
- Validate event payloads.
- Handle missing nodes and edges.
- Handle invalid level references.
- Handle unsupported environment templates.
- Handle interrupted simulations.
- Handle repeated commands safely.
- Handle missing assets.
- Report errors with useful context.

Do not silently ignore important errors.

Use structured error information.

```ts
export interface GameError {
  code: string;

  message: string;

  source: "engine" | "curriculum" | "frontend" | "integration";

  details?: Record<string, unknown>;

  recoverable: boolean;
}
```

The frontend should display child-friendly messages where appropriate while preserving technical error details for development.

---

# 13. AGENT OWNERSHIP AND FILE MODIFICATION RULES

The following ownership rules are mandatory.

| Area | Primary owner | Permitted changes by others |
|---|---|---|
| `engine/` | Agent 1 | Agent 4 may request or coordinate fixes |
| `curriculum/` | Agent 2 | Agent 4 may request or coordinate fixes |
| `frontend/` | Agent 3 | Agent 4 may make necessary integration fixes |
| `integration/` | Agent 4 | Integration agent ownership |
| `shared/` | Contract-controlled | Changes must be documented |
| `tests/` | Relevant agent / Agent 4 | Shared responsibility |

Agents 1, 2 and 3 must work in isolated branches, workspaces or directories.

They must not overwrite one another's files.

They must not modify another agent's implementation.

If a contract change is required:

1. Identify the incompatibility.
2. Explain why the existing contract cannot support the requirement.
3. Propose the smallest necessary change.
4. Record the decision in `INTEGRATION_DECISIONS.md`.
5. Ensure all affected agents are informed.

Agent 4 owns final integration decisions.

---

# 14. REQUIRED HANDOVER FORMAT

Every specialist agent must provide a complete `handover.md`.

It must contain:

1. Agent name and responsibility.
2. Completed functionality.
3. Repository structure.
4. Public APIs.
5. Shared interfaces used.
6. Dependencies.
7. Installation instructions.
8. Execution instructions.
9. Test instructions.
10. Actual test results.
11. Known limitations.
12. Outstanding issues.
13. Assumptions.
14. Integration instructions for Agent 4.

### Additional Agent 1 deliverables

- Engine API documentation.
- Event schemas.
- Algorithm test suite.
- Example engine executions.
- Lightweight demonstration harness.

### Additional Agent 2 deliverables

- Curriculum overview.
- All six world definitions.
- Level configurations.
- Schema definitions.
- Learning progression.
- Age differentiation.
- Assessment mappings.
- Engine requirements.

### Additional Agent 3 deliverables

- Frontend architecture.
- Six visual worlds.
- UI and interaction systems.
- Camera implementation.
- Animation system.
- Mock integration.
- Frontend execution instructions.
- Performance documentation.

---

# 15. INTEGRATION RESPONSIBILITIES — AGENT 4

Agent 4 must:

1. Inspect all three handovers.
2. Validate implementation against this contract.
3. Identify incompatible interfaces.
4. Establish the final repository structure.
5. Connect the actual engine.
6. Connect the curriculum data.
7. Replace mock integration.
8. Verify progression and assessment.
9. Run integration tests.
10. Run representative end-to-end missions.
11. Fix compatibility issues.
12. Produce the final runnable project.

Agent 4 must not rewrite functioning specialist systems unnecessarily.

Use adapters when practical.

All significant integration decisions must be documented.

---

# 16. ACCEPTANCE CRITERIA

The final project must satisfy the following requirements.

## Engine

- Graph engine works.
- BFS and DFS work.
- Dijkstra works.
- Network analysis works.
- Geometry calculations work.
- Simulation works.
- Events are documented.
- Automated tests pass.

## Curriculum

- All six worlds are represented.
- Target of 30–45 levels is addressed.
- Levels are data-driven.
- Learning objectives are defined.
- Success conditions are valid.
- Hints and feedback exist.
- Assessment criteria are mapped.
- Configurations pass validation.

## Frontend

- Main menu works.
- World selection works.
- Level selection works.
- Six environments are available.
- Interactions work.
- Camera controls work.
- Engine events drive visualisations.
- Mock mode works.
- Performance is appropriate for target hardware.

## Integration

- Real engine powers the frontend.
- Real curriculum configurations load.
- No duplicated algorithm logic exists.
- Mission completion works.
- Progression works.
- Assessment works.
- Reset and replay work.
- Representative missions work end to end.
- Production build succeeds.
- Documentation is complete.

A feature must not be marked complete without verification.

---

# 17. DEVELOPMENT SEQUENCE

The recommended project sequence is:

### STEP 1 — Contract approval

All three specialist agents read and follow this document.

Agent 4 retains the master copy.

### STEP 2 — Parallel development

Agents 1, 2 and 3 work independently.

- Agent 1 develops the engine and technical demonstration.
- Agent 2 develops the curriculum and level configurations.
- Agent 3 develops the frontend using mock data and events.

They do not need to wait for each other.

### STEP 3 — Independent validation

Each specialist tests its own deliverable and prepares its handover.

### STEP 4 — Integration

Agent 4 inspects and validates all three deliverables before connecting them.

### STEP 5 — Full testing

Agent 4 tests the complete experience, resolves incompatibilities and verifies the final build.

### STEP 6 — Final delivery

Agent 4 produces the final project, documentation and handover.

---

# 18. FINAL DEVELOPMENT RULES

These rules apply to all agents.

1. Do not duplicate another agent's responsibilities.
2. Do not invent undocumented APIs.
3. Do not assume unfinished functionality exists.
4. Do not overwrite specialist-owned code.
5. Do not hardcode data that should be configurable.
6. Do not claim tests have passed without executing them.
7. Do not sacrifice maintainability for unnecessary complexity.
8. Document assumptions and limitations.
9. Keep all interfaces explicit.
10. Prioritise a working integrated product over isolated demonstrations.

---

# FINAL PROJECT PRINCIPLE

**Agent 1 builds the intelligence.**

**Agent 2 designs the learning experience.**

**Agent 3 creates the world children explore.**

**Agent 4 brings everything together into one working game.**

All three specialist agents work independently, using this contract as their common technical foundation.

The final product must feel like one coherent educational exploration game, not three separate projects combined at the last minute.