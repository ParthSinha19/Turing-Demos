# FRONTEND_INTEGRATION — Curriculum Contract for Agent 3 / Agent 4

## Source files

- Load `curriculum/worlds.json` for ordered world selection.
- Load `curriculum/worlds/<world-id>/world.json` for each `WorldConfig`.
- Load `curriculum/worlds/<world-id>/levels/<level-id>.json` for one level at a time.
- `curriculum/all-levels.json` is provided as a convenience aggregate for local development and validation.
- Validate configurations against `curriculum/schemas/` before exposing a level to a pupil.

## Environment templates

The six `environment.templateId` values match the shared contract:

| Template ID | World | Visual intent |
|---|---|---|
| `island-world` | Island Explorer | Isometric or 3D archipelago with visible bridges and landmarks |
| `network-city` | Network City | Neighbourhood streets / people / services connected by visible links |
| `space-environment` | Space Detective | Star chart, beacon markers, distance circles and optional bearing rays |
| `grid-city` | Grid City | Legible Cartesian street grid, axis labels, coordinates and map scale |
| `route-environment` | Route Masters | Roads with labelled distance/time/cost weights and closure barriers |
| `navigation-hq` | Navigator HQ | Regional mission map plus a clear multi-stage mission board |

No other template is required by this curriculum. Any additional template must be documented by Agent 3 and added to the shared template catalogue.

## Logical-to-visual mapping

- `GraphNode.id` and `GraphEdge.id` are the stable logical identifiers.
- `GraphNode.position` is a logical `Vector2`; it must be transformed to a frontend `Vector3` by the frontend's scene mapper.
- `environment.landmarks` are presentation hints and not a second graph.
- Keep a stable lookup from node/edge IDs to scene object IDs using the shared `VisualNodeMapping` and `VisualEdgeMapping` shapes.
- Do not infer success from a mesh collision, object animation or rendered line. Submit the corresponding logical action to the engine and render the authoritative response.

## Mission presentation

Every level provides:

- `narrative.introduction`: opening prompt.
- `mission.objective`: operational goal.
- `mission.allowedInteractions`: vocabulary of permitted child actions, not engine method names.
- `mission.constraints`: stage, age adaptations, and any initial network changes / measurement display details.
- `mission.successConditions`: declarative AND conditions.
- `hints`: ordered, progressively stronger clues.
- `feedback`: child-friendly completion and retry messages.
- `assessment`: skills and evidence definitions.

Keep instructions brief. Avoid showing algorithm terminology before the child has experienced the relevant behaviour; terminology can appear in the Discover phase explanation.

## Event-to-visual behaviour

Render engine events as the source of truth:

| Event | Suggested visual response |
|---|---|
| `GRAPH_INITIALISED` | Build/reconcile visible nodes and edges from stable IDs |
| `NODE_DISCOVERED` | Mark a location as discovered |
| `NODE_VISITED` | Animate arrival and mark visited state |
| `EDGE_TRAVERSED` | Highlight the traversed connection |
| `FRONTIER_UPDATED` | Update queue/frontier tokens when the UI panel is open |
| `BACKTRACK_STARTED` | Animate return along the selected branch |
| `PATH_FOUND` | Highlight returned path and display metric/cost when present |
| `SEARCH_COMPLETED` | Show a completion state, subject to mission conditions |
| `DISTANCE_UPDATED` | Update tentative route labels / cost table |
| `ROAD_BLOCKED` / `ROAD_UNBLOCKED` | Add/remove barrier and update road state |
| `ROUTE_RECALCULATED` | Show the new route and a “route changed” cue |
| `COMPONENTS_UPDATED` | Recolour / regroup the affected network components |
| `POSITION_ESTIMATED` | Place the estimated marker and show only supplied confidence/error fields |
| `ASSESSMENT_UPDATED` | Update skill evidence/progress panel |
| `ERROR_OCCURRED` | Show a child-safe message and retain technical detail for logs |

Use `sequence` within a `runId` to order events; do not sort by timestamp when sequence exists. Ignore or quarantine duplicate event IDs safely. Handle reset/replay by clearing run-specific visual state.

## Control surface

Expose Play, Pause, Step, Reset, Replay and speed controls in the UI, using the actual engine controller adapter. Keep presentation animation speed separate from algorithm correctness. Replaying should start a fresh `runId`; resetting should restore the configured initial level state.

## Mock mode

The Agent 3 mock must return the same data shapes as the real engine adapter. It may simulate sample events for previews, but must be clearly marked as mock. Production mode must disable the mock source and must not permit mock mission completion to be confused with real engine evaluation.

## Assessment and progression display

Display attempts, hints and skill evidence constructively. Do not rank children by speed. The curriculum's weights are internal evidence emphasis, not a score to expose directly. Show progression only after the authoritative completion result is received. A guided completion and independent completion should be distinguishable without shaming the pupil.

## Accessibility and performance

- All core interactions must have keyboard/touch alternatives.
- Do not use colour alone to encode node or component state.
- Keep sound optional.
- Avoid high-frequency particle effects or unnecessarily dense geometry.
- Support a reduced-motion / lower-quality setting for ordinary school hardware.
- Use legible text, clear targets and a camera that does not require precise mouse control for core tasks.
