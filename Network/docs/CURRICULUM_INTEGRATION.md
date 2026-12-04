# Curriculum integration — Agent 4

Agent 2's actual `worlds.json` and `all-levels.json` are loaded through `@world-network/curriculum`; the JSON files and their schemas remain the source of truth. The packaged validator checks six worlds, 36 levels (six per world), difficulty balance, references, condition records and assessment mappings.

## Data flow

`curriculum/src/index.ts` exports the parsed source records. `integration/src/curriculum.ts` supplies ordered `productionCurriculum`, structural reference checks and sequential availability. On a real completion event, the frontend advances the next authored level and persists the availability projection locally. The frontend does not calculate mission success.

## Condition compatibility

The curriculum uses 22 lower-case success-condition types, while the Agent 1 evaluator exposes a distinct uppercase union. Agent 4 evaluates the authored condition records in `integration/src/missionEvaluator.ts` with Agent 1 graph state and execution evidence. Twenty-one condition types have bridge semantics. `network-cost-at-most` intentionally remains unsupported until Agent 1 supplies the relevant network-cost / spanning-tree capability.

Missing learner evidence is never inferred as success. Coordinate and numeric conditions require explicit submission. Strategy and route-metric choices require explicit selection. `choice-selected` conditions with other interaction IDs require explicit submission through the integration port.

## Geometry and Space Detective

The supplied Agent 1 `GeometryService` contains both distance-based trilateration and bearing-based triangulation. Agent 4 now reads the authored `bearingMeasurements` for `sd-03-angle-detectives`, resolves their anchor points from the curriculum geometry references, and sends those measurements to `estimateByBearings`. Agent 1 publishes the estimated position and residual error. The Agent 3 scene draws the authored bearing rays and displays the actual residual error. The estimated engine position remains separate from learner evidence: the mission still requires an explicit learner-submitted marker coordinate.

This wires the authored SD-03 angle workflow, but it does not provide a general-purpose learner-operated bearing/angle measurement editor for all possible geometry scenarios.

## Progression

The world order and final-level unlock requirements in Agent 2's data support a sequential path through all six worlds. The integration unlocks only the next level after the current mission is completed by the engine. This is a progression projection, not a second curriculum source of truth.

## Remaining curriculum work

Several authored missions require interactions that the current visual controls do not yet provide (for example, adding graph nodes/edges, manually selecting an ordered route, learner-operated angle measurements, and full simulation controls). `network-cost-at-most` is not supported by the supplied engine. The source records are preserved as supplied; unsupported interactions were not rewritten or silently removed.
