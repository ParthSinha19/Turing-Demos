# Factory Architect — Game & Product Design Document

## 1. Vision & Core Principle
Factory Architect is a browser-based 3D industrial automation and robotics simulator designed for students in Years 5–8.

**Central Engineering Principle:**
> *Hardware determines what a robot can physically do. Software determines how it behaves.*

Students take the role of automation engineers responsible for laying out modular production lines, selecting and configuring robotic hardware, wiring material-flow links, writing control programs in Blockly or a restricted Python-like language, and diagnosing production telemetry.

## 2. Visual & UX Direction
- **Aesthetic:** Industrial digital-twin workbench — graphite surfaces, brushed aluminum, safety amber accents, cyan telemetry highlights, and crisp engineering typography (`Space Grotesk`, `IBM Plex Sans`, `IBM Plex Mono`).
- **3D-First Workspace:** The 3D industrial factory hall fills the center viewport at all times. Left (Builder / Hardware / Missions), Right (Contextual Inspector), and Bottom (Programming / Telemetry) docks collapse smoothly so students never lose sight of their workcells.

## 3. Equipment & Workstation Catalogue
- **Modular Workstations (8 types):** Input Feeder, Modular Belt Conveyor, Robotic Pick & Place Cell, Robotic Sorting Station, Precision Assembly Station, Quality Control Optical Gate, Automated Packaging Unit, Output & Storage Rack.
- **Robotic Arms (3 types):** SCARA-400 (4-Axis hero model), Gantry-3X Cartesian (3-Axis), Kinetix-6R Articulated (6-Axis).
- **End-Effectors (3 types):** Two-Finger Parallel Gripper, Vacuum Suction Cup Manifold, Electromagnetic Gripper.
- **Sensors (6 types):** RGB Optical Colour Sensor, Proximity Sensor, Smart Vision Camera, Load-Cell Weight Sensor, Barcode/QR Scanner, Surface Quality Inspection Array.
- **Motors & Safety Modules:** Standard AC Servo, High-Torque Planetary Servo, Harmonic Drive Joint, E-Stop Interlock Module.

## 4. Missions & Progression
1. **M-01 — First Pick (Beginner):** Configure a SCARA-400 pick-and-place cell and run a pickup/release sequence.
2. **M-02 — Colour Sorter (Intermediate — default launch):** Connect feeders, conveyors, SCARA sorting cell, and dual storage bays; use RGB colour sensing and conditional branching to route red/blue parts.
3. **M-03 — Assembly Line (Advanced):** Link Input → Assembly (6-Axis Articulated) → Optical QC → Packaging → Finished Goods Storage.
4. **FREE — Free-Build Sandbox:** Open industrial floor with unrestricted equipment access.

## 5. Phase Status
- **Phase 1 (Complete):** Visual design system, 3D industrial factory hall, camera presets & orbit/pan/zoom, articulated 3D equipment models with named independent joints, object selection/hover, and architecture docs.
- **Phase 2 (Complete):** Full Factory Builder (place/move/rotate/delete/snap), type-specific workstation configuration panels, hardware catalogue & joint preview controls, visual port-to-port connection editor, custom robotics Blockly workspace, CodeMirror Python-like editor with shared execution controls, simulation transport bar with E-stop, Mission selection, and Telemetry & Diagnostics dashboard backed by an isolated `MockFactoryAdapter`.
- **Phase 3 (Partially implemented):** A deterministic engine and `LiveFactoryAdapter` now provide SCARA kinematics, simplified Cartesian/articulated motion, grippers, sensors, product/conveyor transport, restricted Python-like execution, runtime mission criteria and telemetry. The existing mock remains an explicit preview mode. Full six-axis inverse kinematics, two-component assembly, debugger-grade stepping and browser UI acceptance remain outstanding; see `PHASE3_STATUS.md` and `TEST_REPORT.md`.