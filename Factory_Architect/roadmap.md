# Factory Architect Phase 3 roadmap

- [x] Inspect the supplied frontend, handover files and integration contract; establish that no separate Agent 2 backend was supplied.
- [x] Implement a deterministic simulation engine behind the existing adapter boundary.
- [x] Implement SCARA kinematics, constrained motion, grippers, workpiece attachment, sensors, feeder, conveyors, typed material flow and storage.
- [x] Implement a restricted cooperative programming runtime shared by Python-like and Blockly-generated source.
- [x] Connect actual snapshot state, runtime mission criteria, telemetry and faults to the existing frontend.
- [x] Include editor buffers in project JSON persistence and validate imports before project replacement.
- [x] Add simulation, interpreter and adapter tests.
- [x] Run headless Colour Sorter, First Pick and Assembly Line smoke tests against the live adapter.
- [x] Preserve the existing frontend and deployment configuration; update backend, programming, simulation and verification documentation.
- [ ] Run `bun install --frozen-lockfile`, Vitest and both Vite builds on a machine with Bun and registry/cache access.
- [ ] Verify complete sorting flow through the real browser UI using both actual Blockly workspace and Python editor.
- [ ] Implement full six-axis inverse kinematics, two-part assembly and debugger-grade AST stepping.
