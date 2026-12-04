# Setup and execution

## In Lovable
The preview already runs the game at `/`. No login, database, private key or external service is required for mock mode.

## Source installation
Use Bun and a supported Node runtime for local tooling:

```sh
bun install
bun run dev
bun run test -- --maxWorkers=2
```

For deployment, the project retains its existing Lovable TanStack Vite configuration and Cloudflare-targeted scaffold. `bun run build` is the conventional production build command for the integration environment; Agent 3 did not invoke a manual production build in the hosted sandbox because the hosting harness checks edits automatically.

The frontend now references same-origin public assets under `/assets/models/` and `/assets/audio/`, so the app no longer relies on Lovable’s `/__l5e/assets-v1/` proxy. The supplied Agent 3 archive contains metadata but not the original binary GLB/OGG files. Add the original licensed files to `public/assets/models/` and `public/assets/audio/`; until then, local low-poly fallbacks keep the 3D scene usable. See the repository root `GITHUB_ACTIONS.md` for CI setup.

## Agent 4 start points
1. Read `handover.md` and `ENGINE_INTEGRATION.md`.
2. Supply actual curriculum and authoritative availability to `Game`.
3. Wrap Agent 1 controls/subscriptions in `FrontendPort`.
4. Map provisional payloads; disable mockMode label.
5. Execute real missions, assessment and progression tests before claiming final game acceptance.
