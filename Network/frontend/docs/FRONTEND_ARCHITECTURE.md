# Agent 3 frontend architecture

The World Is a Network runs at `/` in the existing TanStack Start / React 19 project. The game route is client-only (`ssr: false`); the R3F scene is lazy-loaded. No second router or standalone App.tsx is introduced.

## Modules
- `src/game/contracts.ts`: shared v1 baseline types and explicitly frontend-owned integration ports.
- `src/game/adapters/events.ts`: pure event-to-visual-state reducer. No traversal, connectivity, geometry solver, scoring or unlock calculation.
- `src/game/adapters/curriculum.ts`: validation of IDs, references, templates, hints and assessment mappings.
- `src/game/mocks/`: authored example curriculum, availability and deterministic event sequences. They are NOT actual algorithms or the final curriculum.
- `src/game/Game.tsx`: navigation, mission selection, keyboard-accessible object alternatives, playback, hints, settings, journal and completion.
- `src/game/scene/WorldScene.tsx`: one Canvas, shared environment catalogue, bridges, model landmarks, camera rig, event-state geometry and per-frame marker interpolation.
- `src/game/scene/Model.tsx`: cloned GLB instances, height normalization, shadow flags. Cached source geometry and materials are not mutated.
- `src/game/scene/palette.ts`: CSS oklch tokens resolved to Three-compatible sRGB through browser colour management.
- `src/game/audio.ts`: gesture-unlocked, capped feedback audio graph with master gain and limiter.

## Supported environment catalogue
| World | templateId | Presentation |
| --- | --- | --- |
| Island Explorer | island-world | shoreline platforms, village models, trees, bridge connections, lighthouse beacon |
| Network City | network-city | square building districts, links, broken-road marker and component grouping states |
| Space Detective | space-environment | lunar platforms, signal stations, measurement rings and supplied target confidence |
| Grid City | grid-city | grid overlay, coordinates, building models and delivery-truck marker |
| Route Masters | route-environment | building districts, travel-time labels, closures and supplied highlighted routes |
| Navigator HQ | navigation-hq | combined island districts, infrastructure and central navigation monument |

Six worlds share a compact diorama layout; these are distinct frontend templates, not six bespoke full game maps. The beacons, bridges, terrain and abstract marker are procedural. Real buildings, trees and vehicles use licensed CC0 GLBs.

## State boundaries
React holds menu, active world/level, selection, settings and low-frequency event snapshots. Camera movement and marker interpolation use refs in `useFrame`; no per-frame React state updates. Engine sequence numbers, not timestamps, order event presentation. Initialisation starts a new visual run. Duplicate/stale events are ignored; a foreign run without initialisation reports an error. Missing locations and malformed handled payloads produce a visible restart message.

Completion is rendered only from `MISSION_STATE_UPDATED.completed`. `SEARCH_COMPLETED` and `PATH_FOUND` do not imply mission success. Journal/mission availability is supplied, never calculated by the UI.

## Accessibility
Buttons use the existing design system. Location-selection buttons provide a keyboard alternative to pointer picking. Mission locks have icons; visited nodes have check marks. Mouse/touch orbit, pan and zoom come from OrbitControls with orientation and pan bounds. DOM camera presets and controls are keyboard accessible. Reduced motion disables automatic orbit and marker/camera smoothing. Audio is off initially. Layouts tested at 1280×900 and 390×844.
