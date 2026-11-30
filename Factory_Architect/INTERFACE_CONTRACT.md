# Factory Architect — Frontend ↔ Simulation Interface Contract

This document describes the active TypeScript boundary in `src/integration/contract.ts` and the runtime fields in `src/types/factory.ts`. `LiveFactoryAdapter` currently implements the contract. `MockFactoryAdapter` remains an explicit preview/test option.

## 1. Binding Point
The store creates `LiveFactoryAdapter` by default and the root route opens the Robotics Workshop on the First Pick SCARA mission. The preserved factory builder is available from Advanced factory. An alternate adapter can be bound through the existing store action:
```ts
import { useFactoryStore } from "@/store/useFactoryStore";
import { LiveFactoryAdapter } from "@/integration/LiveFactoryAdapter";
useFactoryStore.getState().bindAdapter(new LiveFactoryAdapter("mission_colour_sorter"));
```
The preview adapter can be selected explicitly with `?adapter=mock`. UI and 3D components read adapter state through the Zustand store, not by reaching into backend internals.

## 2. Canonical Identifiers
| Entity | Format Example | Ownership |
| --- | --- | --- |
| Workstation | `ws_sort_01`, `ws_conveyor_102` | Backend creates/persists; Frontend renders |
| Robot | `robot_scara_01` | Embedded in `WorkstationInstance.robot` |
| Port | `out_main`, `in_belt`, `out_lane_a` | Defined by `WORKSTATION_CATALOG` |
| Connection | `conn_01` | Backend validates & stores |
| Product | `prod_01` | Backend spawns, moves & updates |
| Mission | `mission_colour_sorter` | Shared IDs in `src/factory/missions.ts` |

## 3. `IFactoryBackendAdapter` Methods
Every mutating method returns `OperationResult<T> = { ok: boolean; data?: T; error?: string }`.

| Method | Parameters | Return | Description |
| --- | --- | --- | --- |
| `subscribe` | `(listener: BackendEventListener)` | `() => void` | Subscribe to push updates (`factory.updated`, `telemetry.updated`, `program.updated`, `simulation.status`). |
| `getProjectSnapshot` | none | `FactoryProjectSnapshot` | Returns current workstations, connections, products, missionId, simulation status & speed. |
| `getTelemetry` | none | `TelemetrySnapshot` | Returns joint angles, robot state, sensor readings, conveyor speed, counts, cycle time, throughput history & faults. |
| `getProgramState` | none | `ProgramExecutionState` | Returns active mode, target robot, status, current line, instruction text, variables, errors & console logs. |
| `setEditorState` | `(state: FactoryEditorState)` | `void` | Persists the selected editor mode, Python source and serialized Blockly workspace in the project snapshot. |
| `loadMission` | `(missionId: string)` | `OperationResult<FactoryProjectSnapshot>` | Loads mission starter layout & resets simulation. |
| `addWorkstation` | `(type, position, rotation?)` | `OperationResult<WorkstationInstance>` | Validates bounds/collisions and adds modular station. |
| `removeWorkstation` | `(stationId)` | `OperationResult` | Removes station and cascades connected links/products. |
| `moveWorkstation` | `(stationId, position, rotation?)` | `OperationResult<WorkstationInstance>` | Moves/rotates station on the 2.0m factory grid. |
| `updateWorkstationConfig` | `(stationId, patch)` | `OperationResult<WorkstationInstance>` | Updates station name or type-specific operational parameters. |
| `connectStations` | `(fromStationId, fromPortId, toStationId, toPortId)` | `OperationResult<StationConnection>` | Validates port direction & compatibility and creates link. |
| `disconnectStations` | `(connectionId)` | `OperationResult` | Removes an existing material transfer link. |
| `configureRobotHardware` | `(stationId, patch)` | `OperationResult<RobotHardwareConfig>` | Switches arm type, gripper, motor, reach overlay, or updates `joints`. |
| `toggleStationSensor` | `(stationId, sensor)` | `OperationResult<WorkstationInstance>` | Installs or removes a sensor on the station/robot. |
| `moveRobotJoint` | `(robotId, jointId, value)` | `Promise<OperationResult>` | Moves one installed robot axis through the shared simulation engine; validates joint limits and interpolates motion. |
| `moveRobotTo` | `(robotId, targetId)` | `Promise<OperationResult>` | Solves and executes a named robot waypoint using the configured robot model. |
| `moveRobotToPosition` | `(robotId, { x, z })` | `Promise<OperationResult>` | Solves a SCARA planar target and rejects unreachable or invalid positions before motion. |
| `actuateRobotGripper` | `(robotId, open, requireProduct?)` | `Promise<OperationResult>` | Opens/closes the installed gripper. The default requires a physically graspable workpiece; `false` is used only for the isolated open/close learning demonstration. |
| `startSimulation` / `pauseSimulation` / `resumeSimulation` / `stopSimulation` / `resetSimulation` | none | `OperationResult` | Controls overall factory simulation lifecycle. |
| `triggerEmergencyStop` | none | `OperationResult` | Immediately de-energises actuators and logs an `E-STOP` fault. |
| `setSimulationSpeed` | `(speed: number)` | `OperationResult` | Sets multiplier (`0.5`, `1`, `2`, `4`). |
| `executeProgram` | `({ mode, robotId, source, serializedBlocks? })` | `OperationResult` | Compiles/runs Blockly or restricted Python-like script on target robot. |
| `pauseProgram` / `resumeProgram` / `stopProgram` / `resetProgram` | none | `OperationResult` | Controls active robot program lifecycle. |
| `stepProgram` | `({ mode, robotId, source })` | `OperationResult` | Advances execution by a single instruction and updates `currentLine`. |
| `saveProjectToLocal` / `loadProjectFromLocal` / `exportProjectJson` / `importProjectJson` | — | `OperationResult` / `string` | Local storage persistence & JSON export/import. |

## 4. Events Pushed to Frontend
- `{ type: "factory.updated", snapshot: FactoryProjectSnapshot }`
- `{ type: "telemetry.updated", telemetry: TelemetrySnapshot }`
- `{ type: "program.updated", execution: ProgramExecutionState }`
- `{ type: "simulation.status", status: SimulationStatus }`

## 5. Runtime Snapshot Extensions

The project snapshot includes optional runtime and editor data:

- `FactoryEditorState`: programming mode, Python code and Blockly workspace serialization JSON (the snapshot field retains the legacy name `blocklyXml`). These are persisted in project JSON and included in unsaved-state comparison.
- `WorkstationInstance.sensorRuntime`: per-sensor active/detected state, value and optional unit.
- `WorkstationInstance.conveyorRuntime`: actual running state, effective speed and direction.
- `ProductInstance.qualityStatus`: deterministic pass/reject result used by inspection stations.
- `FactoryProjectSnapshot.missionCriteria`: runtime-validated criteria keyed by mission criterion ID.

`factory.updated` snapshots carry every robot's current joint values and current workpiece station/local position so the scene can render actual engine state. `telemetry.updated` is reserved for dashboard measurements and diagnostics rather than the entire scene graph.

## 5.1 Learning progress boundary

The learning catalogue/evaluator is separate from the factory adapter. `src/learning/progressStore.ts` persists completed challenge IDs and the active challenge under `factory-architect.workshop-progress.v1`; it does not write machine configuration or assert that a simulation event occurred. `challengeEvaluator.ts` receives the current project snapshot plus student evidence and checks conditions such as forward-kinematic target tolerance, solver acceptance/rejection, product status at storage and program completion.

## 6. Runtime Separation and Known Limits

The simulation engine is independent of React and rendering. It owns joint motion, product ownership, sensor readings, conveyor transfer, station processing and mission progress. The frontend consumes adapter snapshots and does not add independent decorative motion to products or robots. The workshop sends manual axis/waypoint/gripper operations to the four explicit adapter methods above; `LiveFactoryAdapter` forwards those operations to the same `SimulationEngine` used by Blockly-generated and Python-like programs. The mock adapter refuses these physical controls and remains preview-only.

`MockFactoryAdapter` explicitly sets `isMock = true` and `telemetry.isMockData = true`. The normal live adapter reports `isMock = false` and actual simulation values. The live engine is deterministic and educational rather than an industrial physics controller. Full articulated six-axis inverse kinematics, two-component assembly and debugger-grade AST stepping remain incomplete. See `PHASE3_STATUS.md` and `SIMULATION_RULES.md`.
