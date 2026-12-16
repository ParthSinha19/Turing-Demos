# Known Issues and Verification Gaps

## Deployment/build verification

- A production Vite build was not completed in this environment. `npm ci`
  could not retrieve packages because requests to `registry.npmjs.org` failed
  with DNS `EAI_AGAIN`; the subsequent build failed because Vite was absent.
  Run `npm ci && npm run build` in an environment with npm registry access
  before deployment.
- The React application was not launched in a browser here. UI interaction,
  CSS rendering, responsive breakpoints, browser console errors and
  accessibility behaviour therefore remain unverified end-to-end.
- The `_headers` file is a hosting convention, not a universal deployment
  mechanism. Configure equivalent HTTP response headers on the selected host
  and verify the actual Content-Security-Policy in the browser.

## Programmer Mode security

- Raw JavaScript runs in a dedicated Web Worker with no DOM or direct access
  to the React page, a per-request timeout, worker termination, disabled
  common network/persistence globals and a restrictive Content Security
  Policy. This provides useful isolation for a classroom activity, but it is
  not an OS-level security sandbox and cannot protect against browser engine
  vulnerabilities.
- The CSP permits `'unsafe-eval'` to support dynamic compilation of student
  source inside the worker. Because CSP policy also applies to the page, this
  broadens the page's script execution policy. For deployments that accept
  hostile code or require stronger isolation, move Programmer Mode execution
  to a separately hosted, tightly sandboxed origin or a server-side sandbox.
- Verify worker creation, CSP inheritance, timeout termination and error
  reporting in the actual browsers used by the school.

## Product/functionality limitations

- Bots and lesson progress are saved to the current browser's `localStorage`.
  There is no account login, cloud backup, export/import UI or cross-device
  synchronisation. If localStorage is blocked at startup, bot saves use
  in-memory storage and are lost when the page is closed.
- The Arena compares saved versions using the engine's `compareBotVersions`
  evaluator. Saving another bot with the same name and creation mode assigns
  the next version number and preserves each snapshot under its own ID. The
  Workshop does not yet load a prior snapshot into the editor automatically;
  to create a new version, rebuild or modify the strategy in that mode and
  save it with the same name. A dedicated version-history and edit/fork screen
  remains a follow-up feature.
- Programmer Mode currently presents a JavaScript editor. Advanced structured
  Programmer Mode rules (nested `all`/`any`/`not`, variables and parameters)
  are supported by the engine, but do not yet have a dedicated visual rule-tree
  editor in the UI.
- Bare-Bones Mode deliberately exposes a subset of the engine's full strategy
  component catalogue. Parameterised components are omitted until the UI has
  controls for their required values.
- The curriculum has twelve lessons, knowledge checks and two interactive
  board puzzles. It is a complete first course path for the project's scope,
  but it is not a full formal scheme of work with teacher lesson plans,
  differentiated worksheets or a school assessment/export dashboard.
- The Arena performs repeated deterministic/rule-based simulation; it does
  not use reinforcement learning or train model weights. Bot improvement is
  manual strategy editing followed by evaluation.
- Sound effects are synthesised with Web Audio. Their availability and
  volume behaviour should be checked on school devices, especially where
  browser autoplay policies or device restrictions apply.

## Hardware/performance

Typical school-laptop performance has not been measured. Batch simulations
are limited to 200 games per test in the UI, but benchmark speed and worker
startup behaviour should be profiled on the minimum supported school device.
