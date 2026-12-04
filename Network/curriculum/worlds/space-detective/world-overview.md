# Space Detective

**World ID:** `space-detective`  
**Environment template:** `space-environment`  
**Levels:** 6  

## World premise

Pupils join a space rescue team that locates hidden objects using beacon measurements.

## Learning objectives

- Distance measurement
- Coordinates
- Circle intersections
- Trilateration
- Triangulation
- Position estimation
- Measurement uncertainty

## Teaching sequence

Begin with distance circles and coordinate readouts, then introduce angle-based triangulation as a separately labelled extension, and finally work with imperfect measurements.

## Visual and interaction guidance

Keep distance and direction visually distinct. Circles represent distance clues; rays represent angle/direction clues.

## Level sequence

| Order | Level | Stage | Core challenge |
|---:|---|---|---|
| 1 | `sd-01-find-the-signal` — Find the Signal | Discover | Estimate a lost signal position using three beacon distances. |
| 2 | `sd-02-three-beacons` — Three Beacons | Discover | Estimate a hidden spacecraft position from three distances and report its x/y coordinates. |
| 3 | `sd-03-angle-detectives` — Angle Detectives | Experiment | Use direction-angle clues to understand triangulation and compare it with trilateration. |
| 4 | `sd-04-missing-drone` — The Missing Drone | Experiment | Locate a missing drone using multiple beacon readings and a bounded search area. |
| 5 | `sd-05-noisy-signals` — Noisy Signals | Master | Estimate a spacecraft position when measurements are slightly imperfect. |
| 6 | `sd-06-satellite-rescue` — Satellite Rescue | Master | Locate a satellite from beacon distances, then guide a rescue signal through the relay network. |

## Content ownership notes

- The JSON level files are authoritative for objectives, mission conditions, hints, feedback, progression and assessment mappings.
- The frontend should render the authored scene and allowed interactions; it must not determine whether a mission condition is satisfied.
- All mission success conditions are conjunctive: every listed core condition must be satisfied.
- Optional `extensions` are not required for core completion and must not block progression.
