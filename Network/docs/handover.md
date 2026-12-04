# Agent 3 handover

## 1. Agent and responsibility
Agent 3: frontend, miniature worlds, camera, player selection, event presentation and mock demonstration for **The World Is a Network**. UK Years 3–6. No Agent 1/2 implementation is included or modified.

## 2. Delivered functionality
Main menu and animated miniature world; six selectable destination templates; mission trail with locked/available states; compact objective/progress/hints; selection on visual nodes/edges plus keyboard-accessible node controls; play/pause/step/reset/replay/speed; bounded orbit/pan/zoom and top/isometric/reset camera; six sample world environments; discovered/visited/path/closure/position event visualisation; completion and evidence display; progress journal; audio/reduced motion/quality settings; desktop/mobile layouts.

## 3. Structure
See FRONTEND_ARCHITECTURE.md. All specialist source is in `src/game`, with the existing route/bootstrap scaffold preserved. Assets are project-hosted JSON pointers under `src/assets`. Shared contract is retained at root PROJECT_CONTRACT.md. Tests are next to adapters. Documentation is under docs/.

## 4. Public APIs
`Game({curriculum,createEngine,mockMode})`; `FrontendPort` controls/subscription/disposal; `CurriculumPort`; `consumeEvent`; `initialVisualState`; `validateCurriculum`. See ENGINE_INTEGRATION.md and CURRICULUM_INTEGRATION.md for exact seams and provisional payloads.

## 5. Shared interfaces
Uses v1 WorldId, graph, level/environment/geometry, event envelope/types, controller, assessment and visual mapping baselines. Unspecified contract subtypes are opaque records; unspecified event payload shapes are explicitly provisional bindings, not changes to Agent 1 APIs.

## 6. Dependencies
React 19, existing TanStack Start/Router/Vite/Tailwind/shadcn scaffold; Three.js, R3F 9, Drei 10, Three types; existing lucide and Radix UI. No backend or private credentials. CC0 model/audio assets and source license references listed in CREDITS.md.

## 7–9. Installation, execution, tests
See SETUP.md. Run `bun install`, `bun run dev`, `bunx vitest run src/game/adapters/events.test.ts src/test/app-routing.test.tsx --maxWorkers=2`.

## 10. Actual verification
- 17 tests across two files passed: 16 adapter/mock/config tests plus existing route test.
- Hosting harness reported `build OK` after source edits; no manual production build was run.
- Chromium/SwiftShader rendered desktop 1280×900 and phone 390×844 initial scenes with model assets, motion, zero page errors and zero failed requests in the rendering harness.
- Browser interaction pass completed menu → mission → step → node selection → camera → explicit completion → next mission → reset → quality setting → all six worlds; no page exceptions.
- A gameplay-label scaling issue was detected through screenshots/DOM measurement and corrected; the final browser pass reran after correction.

## 11. Known limitations
This is a frontend demonstration, NOT final integrated gameplay. Real algorithms, learner engine commands, assessment interpretation, progression persistence and final 30–45-level curriculum are absent by ownership design. Sample availability and event results are authored fixtures, not actual reasoning. Six world templates share a reusable small graph composition rather than bespoke large worlds. The exploration token is abstract (truck in city delivery/route views), not an animated character. No final school-hardware performance guarantee; real touch, GPU feel, speakers and Safari/Firefox remain unverified. Frontier/component visualisations are lightweight; opaque simulation events are stored, not a full simulation UI. Landmark/obstacle/extension overrides are not implemented. Hint usage in scripted assessment is fixture data, not a measured learner result. There is no sound/music soundtrack beyond feedback effects.

## 12. Outstanding integration work
Agent 4 must supply Agent 1 real engine/control/event bindings and Agent 2 curriculum/assessment/availability; confirm unspecified event payload schemas and opaque subtypes; connect learner selection commands; verify real mission outcomes; rehost asset pointers for non-Lovable deployment; test dense graph compositions and target school devices. These are outside Agent 3's deliverable scope, not silently implemented substitutes.

## 13. Assumptions
Existing project stack is authoritative. Mock demo needs no login or persistent data. One scene and six template variants provide the initial specialist handoff. Locked demo mission status is external fixture input. The uploaded shared contract remains unmodified.

## 14. Integration instructions
Replace Game's mock props with real ports without rewriting scene components. Every new run begins with GRAPH_INITIALISED. Keep assessment and completion authoritative. Read the payload binding table before integration. Do not use the mock scripts as graph algorithms or real curriculum. Only Agent 4 should claim final integrated acceptance after end-to-end real-engine tests.
