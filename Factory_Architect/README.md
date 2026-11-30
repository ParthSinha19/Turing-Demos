# Factory Architect — Robotics Workshop

Factory Architect is a browser-based robotics learning platform for students in Years 4–6, with extension challenges for Years 7–8. Students begin at a focused engineering workbench, learn to control a SCARA robotic arm, handle a real simulated workpiece and then reproduce the task using visual programming. The existing full factory builder remains available as an advanced workspace.

The application uses React 19, TypeScript, TanStack Start, Three.js / React Three Fiber, Zustand, Blockly and CodeMirror 6. The workshop is built on the existing deterministic simulation engine and the `IFactoryBackendAdapter` boundary; it is not a separate visual-only robot implementation.

## Learning pathway

The workshop landing page presents six data-driven modules:

1. **Robot Arm Lab** — the playable foundation with seven progressive challenges: identify the SCARA, move its joints, reach a target, explore its reachable workspace, operate the gripper, pick and place a workpiece, and program the same task with Blockly.
2. **Gripper Lab** — mechanical, vacuum and magnetic end effectors. Coming soon.
3. **Sensor Lab** — proximity, colour and future vision sensors. Coming soon.
4. **Conveyor Lab** — transport, direction, speed and sensor-driven stops. Coming soon.
5. **Sorting Lab** — sensing, decisions, arms and sorting destinations. Coming soon.
6. **Automation Challenges** — multi-equipment workcells and the existing advanced factory builder. Coming soon as a guided learning module.

Challenges are data-driven in `src/learning/challenges.ts`; module metadata is in `src/learning/modules.ts`. Challenge completion is evaluated from simulation state and recorded in browser storage. Completing the first four Robot Arm Lab challenges unlocks the next learning milestone in the progression model, while unfinished modules remain clearly unavailable.

## What is functional in the first milestone

- A new Robotics Workshop home, Equipment view and Progress view.
- A focused 3D workbench that reuses the existing SCARA, workcell and product models.
- Individual J1–J4 joint controls, bounded joint targets and interpolated movement.
- SCARA target movement using the existing forward/inverse kinematics and joint checks.
- A reachable/unreachable target activity; invalid positions are rejected by the solver.
- Physical gripper open/close controls, proximity-based pickup, workpiece attachment, carried positioning and release into connected storage.
- A five-step guided pick-and-place sequence.
- A robotics-only Blockly toolbox with a starter sequence that executes through the same adapter and simulation engine as manual controls.
- Shared emergency-stop controls, contextual challenge feedback, hints and persisted learning progress.
- The existing full factory-builder view, still accessible using **Advanced factory** and returnable to the workshop.

The other five modules are deliberately labelled Coming soon. They are not presented as playable simulations yet.

## Setup

Use Bun 1.3+ and Node.js 22.12+ (or a newer supported release).

```sh
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Vite. The default application starts in the live Robotics Workshop. To explicitly inspect the preview-only mock adapter, append `?adapter=mock` to the URL. The workshop labels this adapter as preview-only and disables physical robot controls.

## Tests and builds

```sh
bun run test
bun run lint
bun run build
bun run build:pages
```

`bun run build:pages` uses `vite.pages.config.ts`, `base: './'` and the existing static export finalisation script. Deploy the generated `dist/client` output to the repository's GitHub Pages site. The standard production build retains the existing Lovable deployment configuration. The package manager, Bun lockfile and Pages base configuration have been retained.

For the dependency-light strict simulation type check:

```sh
tsc -p tsconfig.simulation.json --pretty false
```

## Programming model

Manual controls, the guided action sequence, Blockly-generated source and the restricted Python-like language share the same `SimulationEngine`. Blockly is compiled into the accepted command syntax and dispatched through `LiveFactoryAdapter`; arbitrary JavaScript execution is not supported.

The Robot Arm Lab starter Blockly sequence is:

```python
arm.move_to("input_pickup")
gripper.close()
arm.lift(110)
arm.move_to("station_A")
gripper.open()
```

See `PROGRAMMING_LANGUAGE.md` for supported syntax and `BACKEND_ARCHITECTURE.md` for the runtime boundary.

## Project structure

- `src/learning/` — typed module/challenge definitions, progression, evidence-based evaluation and local progress state.
- `src/workshop/` — workshop landing, challenge experience, equipment and progress views.
- `src/simulation/` — independent deterministic engine, SCARA kinematics and restricted interpreter.
- `src/integration/` — adapter contract, live adapter and explicit preview adapter.
- `src/factory/` — existing workstation, hardware, mission and validation catalogues.
- `src/store/` — Zustand application state and adapter subscription.
- `src/scene/` — focused workshop renderer and preserved full-factory scene and equipment models.
- `src/components/` — preserved factory builder, Blockly/Python editors, inspector and telemetry UI.

## Engineering boundaries and known limitations

This is an educational deterministic simulator, not a certified industrial controller or a full rigid-body physics package. The Robot Arm Lab's SCARA arm is the fully implemented first-stage learning component. Cartesian movement remains simplified; the six-axis arm uses taught-pose approximations rather than a general six-axis inverse-kinematics solver. Conveyors and station processing use deterministic movement rules. Assembly currently processes one product per cycle rather than physically joining two input components. Program step mode is a best-effort control, not a debugger-grade state machine for every nested branch/loop scenario.

The ZIP includes source tests, but the full dependency-backed Vitest suite, lint, Vite build, Pages build and rendered-browser acceptance test could not be run in the environment used to prepare this archive: Bun is unavailable, the project dependencies are not installed, and the package registry could not be reached. A headless live-adapter check was run for both manual and Blockly SCARA pick-and-place, including physical workpiece attachment, carried movement and release. See `TEST_REPORT.md` and `PACKAGING_VERIFICATION.md` for the exact checks and limits.

## Documentation

- `WORKSHOP_IMPLEMENTATION.md` — Stage 0/1 scope, evidence rules and remaining items.
- `ARCHITECTURE.md` — frontend and workshop boundaries.
- `BACKEND_ARCHITECTURE.md` — simulation and adapter architecture.
- `INTERFACE_CONTRACT.md` — frontend/backend method and event contract.
- `SIMULATION_RULES.md` — kinematics, grippers, sensors, stations and mission rules.
- `PROGRAMMING_LANGUAGE.md` — Blockly/Python-like syntax and runtime restrictions.
- `TEST_REPORT.md` — checks actually performed and limitations.
- `PACKAGING_VERIFICATION.md` — source ZIP and deployment verification status.
- `GAME_DESIGN.md` — original product vision and equipment/mission briefs.
