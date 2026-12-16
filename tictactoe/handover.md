# Final Integration Handover

The integrated project is documented in `README.md` and `UI_ARCHITECTURE.md`.
Agent 1's game/bot engine is retained under `src/engine/`, and the React app
uses that engine for game state, bot creation, persistence and simulation.

## Start locally

```bash
npm ci
npm run dev
```

## Verification

The automated suite passes 30/30 tests. The JS/JSX source parse and relative
import scan also pass. A production build and browser QA were not possible in
the integration environment because npm dependency downloads failed with
`EAI_AGAIN` resolving `registry.npmjs.org`. Run the build and browser checklist
before deployment.

## Read before deployment

- `INTEGRATION_REPORT.md` — integration decisions and defects corrected.
- `TEST_REPORT.md` — test coverage and execution status.
- `KNOWN_ISSUES.md` — unresolved functionality and verification gaps.
- `UI_ARCHITECTURE.md` — frontend, engine and sandbox architecture.
