# Navigator HQ

**World ID:** `navigator-hq`  
**Environment template:** `navigation-hq`  
**Levels:** 6  

## World premise

The final operations centre combines all earlier worlds into a regional navigation challenge.

## Learning objectives

- Integrated network modelling
- Graph traversal
- Connected components
- Position estimation
- Coordinates
- Weighted routes
- Debugging
- Reasoning and justification

## Teaching sequence

Require pupils to switch between network structure, position estimates, coordinates and weighted routes. The final level rewards a justified plan rather than speed.

## Visual and interaction guidance

Use a clear mission board showing sub-goals and dependencies. Each sub-goal should produce evidence before the next is attempted.

## Level sequence

| Order | Level | Stage | Core challenge |
|---:|---|---|---|
| 1 | `nhq-01-island-network` — The Island Network | Discover | Use a search strategy to carry supplies across a regional network. |
| 2 | `nhq-02-city-in-two-pieces` — A City in Two Pieces | Discover | Find disconnected regions and reconnect the city network. |
| 3 | `nhq-03-hidden-beacon` — The Hidden Beacon | Experiment | Estimate a hidden beacon position and identify a connected relay route. |
| 4 | `nhq-04-coordinate-courier` — Coordinate Courier | Experiment | Use coordinates to locate delivery points and weighted routes to plan the journey. |
| 5 | `nhq-05-storm-route-control` — Storm Route Control | Master | Check connectivity after storm damage and recalculate a safe route. |
| 6 | `nhq-06-save-the-festival` — Navigator HQ: Save the Festival | Master | Estimate a missing supply beacon, check network reachability and find a minimum-time route. |

## Content ownership notes

- The JSON level files are authoritative for objectives, mission conditions, hints, feedback, progression and assessment mappings.
- The frontend should render the authored scene and allowed interactions; it must not determine whether a mission condition is satisfied.
- All mission success conditions are conjunctive: every listed core condition must be satisfied.
- Optional `extensions` are not required for core completion and must not block progression.
