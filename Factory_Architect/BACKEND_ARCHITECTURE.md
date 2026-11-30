# Factory Architect simulation backend

## Runtime overview

`LiveFactoryAdapter` is the application-facing implementation of `IFactoryBackendAdapter`. It owns a `SimulationEngine`, program execution lifecycle, event publication and telemetry aggregation. The normal application creates this adapter by default. The root route opens the Robotics Workshop on `mission_first_pick`; the full factory builder remains accessible from Advanced factory. The preview adapter remains available explicitly with `?adapter=mock`.

The simulation core does not import React, Three.js, React Three Fiber or Zustand. It mutates a `FactoryProjectSnapshot` supplied through a getter and reports changes through callbacks. The adapter runs it on a fixed 25 ms timer; rendering frequency does not determine simulation time. Each engine step advances robot motions, feeder queues, conveyors, station processing, held products, sensor states and mission criteria. Simulation speed scales the deterministic time delta at 0.5x, 1x, 2x or 4x.

## Main modules

- `src/simulation/SimulationEngine.ts`: fixed-step orchestration, workpiece ownership, feeder/conveyor transport, station processing, sensors, mission progress and faults.
- `src/simulation/robotics/scaraKinematics.ts`: SCARA forward/inverse kinematics, joint target validation, payload/torque checks, movement duration and interpolation.
- `src/simulation/programming/pythonRuntime.ts`: tokenizer, parser, AST evaluator and cooperative restricted-language runtime.
- `src/integration/LiveFactoryAdapter.ts`: adapter boundary, timer, manual robot controls, robotics program API, pause/resume/cancel semantics, event publication and telemetry.
- `src/integration/mockAdapter.ts`: preview adapter plus shared factory-builder operations and project import/export validation.
- `src/store/useFactoryStore.ts`: selects live operation by default, stores editor buffers and tracks unsaved configuration separately from runtime ticks.

## State ownership and UI integration

The adapter emits `factory.updated` snapshots with each robot's current joint values, product positions/status, per-station sensor readings and per-conveyor running state. `telemetry.updated` contains measured counters, readings, throughput and actual fault records. `program.updated` contains current line, variables, messages and runtime errors. `simulation.status` reports lifecycle transitions. The Three.js scene consumes snapshot data; it does not own or independently invent robot or workpiece movement. The focused Robotics Workshop calls `moveRobotJoint`, `moveRobotTo`, `moveRobotToPosition` and `actuateRobotGripper` through Zustand and the adapter; each operation reaches the same engine as program instructions.

`WorkstationInstance.sensorRuntime` exposes sensor active/detection state. `WorkstationInstance.conveyorRuntime` exposes running speed and direction. `ProductInstance.qualityStatus` carries deterministic inspection outcome. `FactoryProjectSnapshot.missionCriteria` stores runtime criterion state. These fields are intentionally separate from static catalogue definitions.

## Manual control path

The live adapter starts/resumes the simulation, invokes the engine operation and publishes the updated project snapshot. SCARA joint motion and named/coordinate targets are validated by the same kinematics and joint-limit functions used by program execution. Gripper closure checks actual grasp range, payload and gripper/workpiece compatibility by default. The learning-only open/close demonstration can actuate an empty gripper without creating a held-product association. A held product is updated from forward kinematics on every fixed simulation tick and is transferred only through a valid output connection on release.

## Programming path

Blockly serializes its workspace into the Python-like shared command syntax. Python source is parsed directly. Both modes execute through the same `executeRoboticsProgram` interpreter and the same `createRoboticsApi` functions; no separate motion or sensor implementation exists for Blockly. Runtime API calls invoke the `SimulationEngine`, not display-only animations.

## Timing and lifecycle

The simulation runs at 40 ticks per simulated second before applying the selected speed multiplier. The adapter emits scene/telemetry snapshots every second engine tick (approximately 20 updates per wall-clock second at 1x). The browser timer is stopped on simulation stop, reset and project import. Pause halts engine advancement. Emergency stop disables feeder production, stops conveyors, cancels pending robot motion and requires reset before restart.

Program execution is asynchronous and cooperatively yields at instructions and waits. It uses a per-run cancellation token and a 50,000-instruction budget. Sensor/robot calls are awaited; blocking or arbitrary JavaScript evaluation is not exposed.

## Known model boundaries

This is a deterministic educational simulator, not a certified industrial robot controller or rigid-body physics system. SCARA uses planar two-link inverse kinematics plus vertical/wrist axes. Cartesian movement is mapped to bounded axis movements. The six-axis articulated model uses a taught-pose approximation rather than a full six-degree-of-freedom inverse-kinematics solver. Conveyor motion and station cycles are deterministic kinematic rules, not contact physics. The assembly mission currently processes one workpiece per station cycle; it does not yet combine two input parts even where the UI configuration contains a `requireTwoParts` flag. Step execution is a best-effort instruction stepping mode and does not yet provide a complete debugger-grade state machine for nested branches and loops.
