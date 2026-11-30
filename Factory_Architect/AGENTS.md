<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project Architecture Rules

- **Backend Adapter Boundary:** All UI components and 3D scene views must read and mutate factory state exclusively through `useFactoryStore` -> `IFactoryBackendAdapter` (`src/integration/contract.ts`), never directly from an adapter implementation. `LiveFactoryAdapter` is the default; `MockFactoryAdapter` is reserved for explicit preview/test mode.
- **Pure Rules Module:** Keep grid snapping, footprint collision, port world coordinates, and connection validation in `src/factory/rules.ts` with zero React or Three.js imports so Vitest and the independent simulation engine can reuse them directly.
- **Client-Only 3D & Editors:** Keep `src/routes/index.tsx` mounted with `ssr: false` because Three.js WebGL, Blockly SVG, and CodeMirror require browser DOM APIs; signal first 3D frame readiness via `data-scene-ready="1"` on the canvas wrapper.
- **Project Presentation:** Route project persistence commands through store actions; derive the layout dirty indicator from editable configuration only so telemetry and robot motion never become unsaved edits. Persistence and strict import validation remain adapter-owned. Include Python/Blockly editor buffers in the versioned project snapshot.
- **Static Export:** Keep GitHub Pages exports in the separate `vite.pages.config.ts` with relative assets, a directory-aware client router base, and the build-only shell/manifest asset-path normalizer; the normal Lovable deployment remains unchanged.
