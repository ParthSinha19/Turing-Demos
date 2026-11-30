# Factory Architect — Frontend and Simulation Handover

## Phase 3 implementation
No separate Agent 2 backend was included. The current project implements a deterministic engine and `LiveFactoryAdapter` behind the original adapter boundary. The original frontend and industrial visual design remain in place. This is a partial Phase 3 integration: the headless missions listed in `TEST_REPORT.md` pass, while browser acceptance, full 6-axis kinematics, two-part assembly and full debugger stepping remain outstanding.

## Completed Features
### Phase 1 — Visual Foundation & 3D Factory Environment
- Graphite industrial design system (`src/styles.css`) using semantic `oklch` tokens and `Space Grotesk` / `IBM Plex Sans` / `IBM Plex Mono` typography.
- Central full-viewport 3D factory environment (`src/scene/FactoryCanvas.tsx`, `FactoryEnvironment.tsx`) with procedurally textured concrete epoxy flooring, 2.0m grid, marked production zones, hazard perimeter stripes, structural columns & overhead steel trusses, local Lightformer IBL, and soft shadows.
- Camera system (`src/scene/CameraRig.tsx`) supporting orbit, pan, zoom, preset angles (ISO, Cell, Top, Front), focus-selected, reset, and pointer-drag filtering to prevent accidental selection.
- Articulated 3D equipment models (`RobotArmModel.tsx`, `ConveyorModel.tsx`, `WorkstationModel.tsx`, `ProductMesh.tsx`): SCARA-400 (with independent transformable J1–J4 & jaw nodes), Cartesian 3-Axis Gantry, 6-Axis Articulated arm, swappable Mechanical/Vacuum/Magnetic grippers, mounted sensor pods, detailed modular conveyors, all 8 workstation types, and coloured machined products.
- Selection brackets, hover highlights, and floor deselect interaction.

### Phase 2 — Factory Builder, Hardware Configuration & Programming Interfaces
- **Factory Builder (`LeftDock.tsx`, `FactoryEnvironment.tsx`, `rules.ts`):** All 8 modular workstations with grid-snapped ghost placement (valid green / blocked red), rotate (`R` or button), move, and delete.
- **Workstation Configuration (`RightInspector.tsx`):** Distinct type-specific panels for Input, Conveyor, Pick & Place, Sorting, Assembly, Quality Control, Packaging, and Storage.
- **Hardware Catalogue & Configuration (`LeftDock.tsx`, `RightInspector.tsx`, `hardwareCatalog.ts`):** Browse and equip 3 robotic arms, 3 grippers, 6 sensors, and 4 motor/safety modules; configure joint previews, limits, payload/reach specs, and 3D reach envelope overlay.
- **Connection Editor (`WorkstationModel.tsx`, `RightInspector.tsx`):** Clickable 3D Output (amber) and Input (cyan/green) ports, compatibility validation, live 3D transfer conduits, and disconnect controls.
- **Programming Workspace (`BottomDrawer.tsx`, `BlocklyEditor.tsx`, `PythonCodeEditor.tsx`, `ProgramControls.tsx`):** Real Blockly workspace with custom industrial theme and 7 robotics categories + CodeMirror 6 Python-like editor with line numbers, syntax highlighting, active execution-line highlight, error markers, starter templates, and shared Run/Pause/Resume/Stop/Reset/Step controls + variables/sensors/console panels.
- **Simulation Transport & E-Stop (`TopBar.tsx`):** Start, Pause, Resume, Stop, Reset, speed selector, Emergency Stop, fault counter, local save, and JSON export.
- **Missions (`LeftDock.tsx`, `missions.ts`):** Mission 1 (First Pick), Mission 2 (Colour Sorter), Mission 3 (Assembly Line), and Free-Build Sandbox.
- **Telemetry & Diagnostics Dashboard (`TelemetryDashboard.tsx`):** Joint readouts, robot state, sensor readings, conveyor speed, processed/sorted/rejected counters, cycle time, Recharts throughput trend, and fault log.

## Integration points
- `IFactoryBackendAdapter` (`src/integration/contract.ts`) remains the public integration boundary.
- `LiveFactoryAdapter` (`src/integration/LiveFactoryAdapter.ts`) is the normal live implementation.
- `MockFactoryAdapter` (`src/integration/mockAdapter.ts`) remains for preview and tests and can be selected explicitly with `?adapter=mock`.
- `useFactoryStore` (`src/store/useFactoryStore.ts`) binds the adapter and persists editor buffers in project state.
- `src/factory/rules.ts` provides the existing grid, collision and connection validation helpers.

## Known technical limitations
- Six-axis articulated movement is an educational taught-pose approximation, not full inverse kinematics. Cartesian movement is constrained but simplified.
- Assembly currently processes one product per station cycle rather than joining two separate components when `requireTwoParts` is set.
- Step execution is best-effort and is not yet a complete debugger-grade AST stepping state machine.
- Browser UI acceptance, package install, Vitest and Vite builds were not verifiable in the environment used for this handover; see `PACKAGING_VERIFICATION.md`.
- `src/routes/index.tsx` uses `ssr: false` because Three.js WebGL, Blockly SVG and CodeMirror require browser DOM APIs.

## Recommended remaining work
1. Run the full Bun install, Vitest suite, standard build and GitHub Pages build.
2. Verify both Blockly and Python sorting through the actual rendered application.
3. Replace the articulated taught-pose approximation with full six-axis kinematics.
4. Implement assembly of two components and a resumable AST debugger state machine.