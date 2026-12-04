# Setup and execution

The integrated repository uses npm workspaces and requires Node.js 22+, npm 10+ and Python 3.

From the repository root:

```sh
npm install
npm run build:engine
npm run build:curriculum
npm run build:integration
npm run dev
```

`npm run dev` starts Agent 3's existing Vite / TanStack frontend. `npm run build` runs the three TypeScript packages and then the production frontend build. `VITE_GAME_MOCK_MODE=true` selects Agent 3's original demonstration fixtures; otherwise the real curriculum and real engine adapter are selected.

Run the unit and integration checks separately with `npm run test:engine`, `npm run test:curriculum`, `npm run test:integration` and `npm run test:frontend`.

## Asset hosting

The Agent 3 archive contains asset pointer JSON files, not the model/audio binaries. Their `/__l5e/assets-v1/` URLs depend on the original Lovable asset proxy. A standalone deployment must preserve the proxy or download/rehost the corresponding licensed CC0 files and update URLs before deployment.

## Verification caveat

The integration handover's environment did not complete frontend dependency installation, so the Vite production build and frontend tests remain unverified. See the root `INTEGRATION_TESTS.md` and `PROJECT_STATUS.md`.
