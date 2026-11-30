# Factory Architect test report — 30 November 2026

## Environment

- Node.js: 22.16.0
- TypeScript: 5.8.3 (globally installed)
- Bun: unavailable in the execution environment
- Project dependencies: not installed; the supplied ZIP has no `node_modules` directory
- Package registry: unavailable from this execution environment

## Checks run for the Robotics Workshop update

| Check | Result | Notes |
| --- | --- | --- |
| `tsc -p tsconfig.simulation.json --pretty false` | PASS | Strict check for the existing independent simulation/integration subset. |
| TypeScript syntax transpilation | PASS | 106 implementation/test `.ts` and `.tsx` files transpiled with zero syntax diagnostics. This is not a full semantic type check. |
| Learning catalogue/progression smoke | PASS | Six module entries, seven ordered Robot Arm Lab challenges, sequential challenge unlock, and the four-challenge module milestone checked in Node. |
| Headless manual SCARA flow | PASS | Used the actual `LiveFactoryAdapter` and `SimulationEngine`: empty grasp rejected; unreachable coordinate rejected; arm reached pickup waypoint; product attached; J3 lift changed the held product's vertical position; product was released to `m1_out`; storage count incremented from 2 to 3. |
| Headless Blockly-mode SCARA flow | PASS | Submitted the five-action Blockly-equivalent command sequence through `executeProgram({ mode: "blockly" })`; program reached `completed` and one new product was physically sorted into `m1_out`. This verifies the shared program/runtime/engine path, not a rendered Blockly workspace. |
| Full `tsc --noEmit` | BLOCKED | Global TypeScript reports missing `vite/client` and `vitest/globals` type libraries because dependencies are not installed. No application type errors can be concluded from this run. |
| Vitest suite | NOT RUN | Bun/Vitest and project dependencies are unavailable. New regression tests are included in the source tree. |
| ESLint | NOT RUN | Project dependencies are unavailable. |
| `bun run build` | NOT RUN | Bun and project dependencies are unavailable. |
| `bun run build:pages` | NOT RUN | Bun and project dependencies are unavailable. |
| Browser UI acceptance | NOT RUN | No installed app dependencies or browser automation runtime were available. The headless checks do not establish rendered-browser usability. |
| ZIP integrity and clean extraction | PASS | `unzip -t` passed; 139 files extracted into a clean directory; simulation typecheck and both headless SCARA flows passed from the extracted copy. |

## Existing simulation regression coverage

The supplied source includes prior tests for SCARA kinematics, deterministic sensor readings, gripper ownership and release, restricted-program execution, adapter import/reset behaviour and the original factory-builder rules. This update adds:

- `src/learning/progression.test.ts`: six module definitions, seven challenge order, sequential challenge unlock and four-challenge module milestone.
- `src/learning/challengeEvaluator.test.ts`: component identification, reachable/unreachable trials, and physical delivery/program-completion requirements.
- `src/integration/LiveFactoryAdapter.test.ts`: manual SCARA pickup, carried-product movement during lift, release to connected storage and storage count update.

These Vitest tests were authored but could not be executed in this environment.

## Prior baseline headless tests

The original supplied project's November 29 report records headless runs for Colour Sorter (10/10 correctly handled), First Pick (five pick/release cycles) and Assembly Line (three packaged workpieces), plus project import/editor-buffer checks. Those runs predate this Robotics Workshop UI change and are retained as historical engine baseline evidence, not represented as current browser acceptance.

## Interpretation and outstanding verification

The new headless checks demonstrate that the adapter-level manual and Blockly-mode SCARA sequences reach the same simulation engine and alter actual workpiece/storage state. They do not demonstrate the student workflow through React, Three.js and a live Blockly workspace in a browser.

On a Bun-enabled machine with registry/cache access, run:

```sh
bun install --frozen-lockfile
bun run test
bun run lint
bun run build
bun run build:pages
```

Then verify challenges 1–7 through the rendered app, including the 3D component view, J1–J4 sliders, target marker/IK rejection, gripper animation, held workpiece movement, storage release, Blockly workspace and E-stop recovery. Also test the GitHub Pages build under the repository subpath.
