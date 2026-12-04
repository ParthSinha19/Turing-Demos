# Route Masters

**World ID:** `route-masters`  
**Environment template:** `route-environment`  
**Levels:** 6  

## World premise

Pupils become route planners for parcels, emergency vehicles and a town that needs repairs.

## Learning objectives

- Weighted graphs
- Distance and time
- Route cost
- Shortest paths
- Dijkstra’s algorithm
- Road closures
- Alternative routes
- Minimum spanning tree extension

## Teaching sequence

Compare distance, time and cost explicitly. Pupils see that the best route depends on the chosen metric and that closures require recalculation.

## Visual and interaction guidance

Display edge weights with metric labels. Never show a route as “best” unless the metric is shown beside it.

## Level sequence

| Order | Level | Stage | Core challenge |
|---:|---|---|---|
| 1 | `rm-01-shortest-isnt-fastest` — Shortest Isn’t Fastest | Discover | Choose the fastest route when the shortest route is busy. |
| 2 | `rm-02-fast-parcel` — Fast Parcel | Discover | Find the quickest delivery route through a network with several paths. |
| 3 | `rm-03-emergency-rescue` — Emergency Rescue | Experiment | Route an ambulance to a rescue point using the fastest available roads. |
| 4 | `rm-04-traffic-controller` — Traffic Controller | Experiment | Recalculate the best route after a road closes during a journey. |
| 5 | `rm-05-cheapest-connection` — Cheapest Connection | Master | Connect every building to a supply network without exceeding the construction budget. |
| 6 | `rm-06-road-repair-challenge` — Road Repair Challenge | Master | Repair a blocked road and find the best-time route to the station. |

## Content ownership notes

- The JSON level files are authoritative for objectives, mission conditions, hints, feedback, progression and assessment mappings.
- The frontend should render the authored scene and allowed interactions; it must not determine whether a mission condition is satisfied.
- All mission success conditions are conjunctive: every listed core condition must be satisfied.
- Optional `extensions` are not required for core completion and must not block progression.
