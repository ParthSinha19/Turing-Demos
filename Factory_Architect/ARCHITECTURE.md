# Factory Architect — Frontend Architecture and Robotics Workshop

## 1. Stack & Module Separation
- **Framework:** React 19 + TanStack Start (index route mounted with `ssr: false` for WebGL / Blockly / CodeMirror safety).
- **3D Engine:** Three.js via React Three Fiber (`@react-three/fiber` v9) and `@react-three/drei` v10.
- **State & Adapter Boundary:** Zustand (`src/store/useFactoryStore.ts`) wraps `IFactoryBackendAdapter` (`src/integration/contract.ts`). The default `LiveFactoryAdapter` (`src/integration/LiveFactoryAdapter.ts`) binds a deterministic simulation engine; `MockFactoryAdapter` remains an explicit preview/test mode.
- **Simulation Layer:** `src/simulation/` owns deterministic clock ticks, robotics constraints, sensors, product transport, station processing, programming execution and mission progress independently of React/Three rendering. Manual workshop controls and program execution both call this same layer through the adapter.
- **Pure Rules Layer:** `src/factory/rules.ts` contains framework-free TypeScript rules for grid snapping, rotated footprints, collision checks, port world-position geometry, and connection validation (covered by Vitest in `src/factory/rules.test.ts`).

## 2. Directory Structure
```text
src/
  types/
    r3f.d.ts                    # React 19 R3F JSX intrinsic type augmentation
    factory.ts                  # Canonical IDs, station/hardware/telemetry/program/mission types
  factory/
    catalog.ts                  # 8 modular workstation specs, footprints, I/O ports & defaults
    hardwareCatalog.ts          # Robotic arms, grippers, sensors & motors specs + joint limits
    missions.ts                 # M-01, M-02, M-03 & Free-Build starter layouts + templates
    rules.ts                    # Pure TS grid snapping, bounds, collision & connection validation
    rules.test.ts               # Unit tests for rules and MockFactoryAdapter contract
  learning/
    types.ts                    # Typed learning module, challenge, evaluation and progress definitions
    modules.ts                  # Six-module learning pathway (unfinished modules marked comingSoon)
    challenges.ts               # Seven data-driven Robot Arm Lab challenges
    progression.ts              # Sequential challenge and module unlock rules
    challengeEvaluator.ts       # Evaluates actual simulation state and challenge evidence
    progressStore.ts            # Versioned local browser progress persistence
  workshop/
    WorkshopApp.tsx             # Workshop, Equipment, Progress and challenge experiences
  integration/
    contract.ts                 # IFactoryBackendAdapter & BackendEvent contract
    LiveFactoryAdapter.ts       # Simulation engine adapter and runtime events
    mockAdapter.ts              # Explicit preview/test adapter and project validation
  simulation/
    SimulationEngine.ts         # Fixed-step factory, workpiece, sensor and mission updates
    robotics/                   # SCARA kinematics, motion limits and interpolation
    programming/                # Restricted lexer/parser/AST interpreter
  store/
    useFactoryStore.ts          # UI state, live adapter bridge and editor persistence
  scene/
    textures.ts                 # Procedural epoxy floor, ribbed conveyor belt & hazard stripe textures
    FactoryCanvas.tsx           # R3F <Canvas>, local Lightformer IBL, lights, ErrorBoundary, ready beacon
    CameraRig.tsx               # OrbitControls, camera presets, focus target, drag-vs-click guard
    FactoryEnvironment.tsx      # Full factory hall, production zones, placement ghost and port conduits
    WorkshopEnvironment.tsx     # Focused SCARA workcell using the existing equipment and product models
    models/
      RobotArmModel.tsx         # Articulated SCARA (4-axis), Cartesian (3-axis), 6-axis + grippers + sensors
      ConveyorModel.tsx         # Frame, rollers, ribbed belt, legs, drive motor, inline sensor bridge
      WorkstationModel.tsx      # Distinct 3D geometry for all 8 workstations + status tower + I/O ports
      ProductMesh.tsx           # Coloured machined cube, cylindrical canister & hex gear housing
  components/
    layout/
      TopBar.tsx                # Brand, active mission badge, simulation transport, E-stop, save/export
      LeftDock.tsx              # Collapsible Builder Catalogue, Hardware Catalogue & Missions tabs
      RightInspector.tsx        # Type-specific workstation config, Robot/Hardware config & Port manager
      BottomDrawer.tsx          # Collapsible Programming (Blockly / Python) & Telemetry drawer
    programming/
      BlocklyEditor.tsx         # Custom industrial Blockly workspace + 7 robotics categories
      PythonCodeEditor.tsx      # CodeMirror 6 Python editor with active/error line decorations
      ProgramControls.tsx       # Shared Run/Pause/Resume/Stop/Reset/Step bar + variables/sensors/logs
    telemetry/
      TelemetryDashboard.tsx    # KPI counters, joint readouts, Recharts throughput chart, sensors, faults
  routes/
    __root.tsx                  # Industrial fonts & dark graphite shell + Sonner toaster
    index.tsx                   # Robotics Workshop entry; preserved factory builder in Advanced factory (`ssr: false`)
```

## 2.1 Workshop and learning boundaries

The root route opens `src/workshop/WorkshopApp.tsx`. Its presentation state is separate from machine state: `src/learning/` defines six modules and seven SCARA challenges, computes sequential unlocks, evaluates evidence against the current project snapshot and persists completion through `progressStore.ts`. Only Robot Arm Lab is playable in this milestone; the other catalogue entries are explicitly marked `comingSoon`.

The workshop UI reads machine data and calls controls through `useFactoryStore` and `IFactoryBackendAdapter`. It does not import or instantiate `LiveFactoryAdapter` or `SimulationEngine`. `WorkshopEnvironment` reuses `WorkstationModel`, `RobotArmModel` and `ProductMesh`; the existing `FactoryEnvironment` and builder remain available in the Advanced factory workspace.

`FactoryCanvas` accepts `mode="workshop"` to select the focused workcell and close-up camera. Omitting `mode` retains the original factory scene. The global workshop header keeps Emergency Stop available while students work.

## 3. Scene Node Naming & Articulation
Every robotic arm is built with independent named `<group>` nodes so live simulation joint state directly drives transforms without modifying scene hierarchy:
- `workstation_<stationId>`
- `robot_assembly_<robotId>` → `joint_base` → `joint_j1` → `joint_j2` → `joint_j3` → `joint_j4` → `end_effector` (`gripper_jaw_left`, `gripper_jaw_right`) + `sensor_pod`
- `port_<stationId>_<portId>`
- `connection_<connectionId>`
- `product_<productId>`
## 5. Simulation and integration notes
The live adapter emits complete per-station runtime snapshots, not just a single active-robot telemetry record. The scene binds robot joint positions, held/released product state, sensor indicators and conveyor drive state from the snapshot. The simulation clock advances at a fixed 25 ms wall-clock interval and applies simulation speed independently of the React render loop. See `BACKEND_ARCHITECTURE.md`, `SIMULATION_RULES.md` and `INTERFACE_CONTRACT.md` for current behaviour and limits.
