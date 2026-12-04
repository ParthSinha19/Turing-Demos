# Test layout

Tests remain close to the specialist packages that own them:

- `engine/tests/` — Agent 1 unit tests for graph operations, traversal, weighted navigation, geometry, simulation, configuration and assessment.
- `integration/tests/` — Agent 4 contract and integration tests for the real engine adapter, curriculum conditions, event translation, and representative learner journeys. This suite also smoke-tests all 36 authored levels.
- `curriculum/` — run `npm run test:curriculum` to validate the Agent 2 world/level data and JSON Schemas using `tools/validate_curriculum.py`.
- `frontend/` — Agent 3 component tests, run with `npm run test:frontend` after installing frontend dependencies.

From the repository root, run `npm test` to execute all suites. The frontend suite still requires a successful `npm install`; see `INTEGRATION_TESTS.md` for the checks executed in this handover.
