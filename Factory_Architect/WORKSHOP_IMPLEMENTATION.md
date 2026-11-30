# Robotics Workshop — Stage 0 and Stage 1 Implementation

## Product entry and retained functionality

The root route now opens `WorkshopApp`, not the factory-builder layout. The original factory builder remains intact in `FactoryBuilderWorkspace` and is reachable from the workshop through **Advanced factory**. This keeps the existing equipment catalogue, layout editing, inspectors, telemetry and factory scene available without forcing beginner learners into a large factory floor.

The workshop uses the graphite interface and safety-amber accent already present in Factory Architect. Its layout focuses attention on a single workcell, short instructions and contextual controls. The small interaction transitions are functional feedback; the experience avoids decorative animation that obscures machine state.

## Stage 0 — foundation

| Requirement | Implementation |
| --- | --- |
| Workshop landing | `src/workshop/WorkshopApp.tsx` |
| Six learning modules | `src/learning/modules.ts` |
| Structured challenges | `src/learning/challenges.ts` and `types.ts` |
| Sequential challenge unlocks | `src/learning/progression.ts` |
| Evidence-based evaluation | `src/learning/challengeEvaluator.ts` |
| Persisted completion | `src/learning/progressStore.ts` |
| Focused 3D scene | `src/scene/WorkshopEnvironment.tsx` and `FactoryCanvas.tsx` |
| Workshop / Equipment / Progress navigation | `WorkshopHeader` in `WorkshopApp.tsx` |
| Emergency stop | Shared workshop header control connected to the adapter |
| Existing builder retained | `FactoryBuilderWorkspace` in `src/routes/index.tsx` |

Robot Arm Lab contains seven ordered challenges. Gripper, Sensor, Conveyor, Sorting and Automation are catalogue entries marked `comingSoon`; the interface does not advertise them as runnable experiences. The next learning milestone unlocks after challenges 1–4, but it remains unavailable until that module is implemented. The Automation milestone is gated on all seven Robot Arm Lab challenges.

## Stage 1 — SCARA Robot Arm Lab

| Challenge | Student action | Evidence checked |
| --- | --- | --- |
| Meet the robot | Identify the base, both links, four axes and end effector from the interactive component checklist. | All eight component IDs selected. |
| Move the joints | Move J1, J2, J3 and J4 separately. | Each axis was actually commanded through the adapter. |
| Reach the target | Move to the amber waypoint. | Forward kinematics places the end effector within 5 cm of the target. |
| Understand reach | Test a reachable position and one beyond the workspace. | A reachable point is reached; an unreachable point is rejected by inverse kinematics. |
| Introduce the gripper | Open and close the parallel gripper. | Both commanded states are observed at their physical end stops. |
| Pick and place | Execute a five-step manual sequence. | A product becomes held, follows the end effector during movement, and is released into connected storage. |
| Program the robot | Run the five-action Blockly starter sequence. | Program status completes and a new sorted product exists in output storage. |

### Shared simulation path

Manual joint/waypoint/gripper controls call the new methods on `IFactoryBackendAdapter`. `LiveFactoryAdapter` forwards each call to the existing `SimulationEngine`. Blockly-generated and Python-like source enter the existing `executeProgram` path, whose robot and gripper API calls reach that same engine. The visual model reads the resulting Zustand project snapshot; it does not make an independent movement decision.

Gripper pickup uses the engine's actual grasp-range, payload and compatibility checks. Once held, the product is updated from the robot's forward-kinematic pose on each simulation tick. Release traverses the valid `out_cell` connection and updates storage only when the product is delivered.

The mock adapter remains preview-only. It returns explicit unsupported-operation errors for the new manual controls rather than pretending that equipment moved.

## Completion and progression policy

Challenge evaluators receive the current factory snapshot and challenge evidence. No challenge has a manual “complete” action. Challenge 3 checks measured forward kinematics; challenge 4 checks both solver acceptance and solver rejection; challenge 6 checks a physically sorted product; challenge 7 additionally requires the program runtime to report `completed`.

Completion IDs and the active challenge are stored under the versioned browser key `factory-architect.workshop-progress.v1`. This is separate from the factory project JSON so student learning progress is not confused with machine configuration.

## Remaining work

- Browser acceptance testing with real installed dependencies, including visual confirmation of all seven workflows and responsive/mobile behaviour.
- Run Vitest, ESLint, standard Vite build and GitHub Pages build on a Bun-enabled machine.
- Future modules are only catalogue entries; they need their own challenge definitions, controls, sensor/transport scenarios and actual simulation-state evaluators before they can be unlocked as playable content.
- Full six-axis inverse kinematics, two-part assembly and advanced factory automation remain outside this first milestone.
