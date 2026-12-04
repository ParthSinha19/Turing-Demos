# Grid City

**World ID:** `grid-city`  
**Environment template:** `grid-city`  
**Levels:** 6  

## World premise

A delivery robot explores a mapped town using grid references, directions and scale.

## Learning objectives

- Cartesian coordinates
- Grid references
- Directions
- Relative position
- Distance
- Map scale
- Latitude and longitude introduction

## Teaching sequence

Build from reading a single coordinate to sequencing a delivery route, interpreting relative position and converting map units into real distance.

## Visual and interaction guidance

Use a labelled Cartesian grid with x increasing to the right and y increasing upwards. State the origin and scale visibly.

## Level sequence

| Order | Level | Stage | Core challenge |
|---:|---|---|---|
| 1 | `gc-01-meet-at-the-park` — Meet Me at the Park | Discover | Find a landmark using its x and y grid reference. |
| 2 | `gc-02-robot-postman` — Robot Postman | Discover | Sequence directions so the robot visits the school and then the library. |
| 3 | `gc-03-map-detective` — Map Detective | Experiment | Match coordinates to landmarks and use relative positions to solve a location mystery. |
| 4 | `gc-04-scale-switch` — The Scale Switch | Experiment | Convert grid distance into real-world distance using a map scale. |
| 5 | `gc-05-lost-explorer` — Lost Explorer | Master | Use coordinate clues and relative directions to locate an explorer. |
| 6 | `gc-06-delivery-district` — Delivery District | Master | Plan a delivery sequence across a district using coordinates and road distances. |

## Content ownership notes

- The JSON level files are authoritative for objectives, mission conditions, hints, feedback, progression and assessment mappings.
- The frontend should render the authored scene and allowed interactions; it must not determine whether a mission condition is satisfied.
- All mission success conditions are conjunctive: every listed core condition must be satisfied.
- Optional `extensions` are not required for core completion and must not block progression.
