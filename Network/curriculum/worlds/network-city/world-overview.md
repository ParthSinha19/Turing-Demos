# Network City

**World ID:** `network-city`  
**Environment template:** `network-city`  
**Levels:** 6  

## World premise

A growing town depends on roads, friendships and digital connections. Pupils act as network detectives and repair planners.

## Learning objectives

- Nodes and edges
- Neighbours
- Degree
- Connectivity
- Connected components
- Isolated nodes
- Network resilience

## Teaching sequence

Move from counting neighbours and spotting isolated places to joining components and testing whether a network survives a closure.

## Visual and interaction guidance

Show nodes as recognisable places or people and edges as visible connections. Use colour to distinguish connected components, not to imply value.

## Level sequence

| Order | Level | Stage | Core challenge |
|---:|---|---|---|
| 1 | `nc-01-friendship-web` — Friendship Web | Discover | Find who has the most direct connections in a simple friendship network. |
| 2 | `nc-02-quiet-island` — The Quiet Island | Discover | Find an isolated museum and connect it to the rest of the town. |
| 3 | `nc-03-internet-repair` — Internet Repair Crew | Experiment | Join two disconnected groups so every building can communicate. |
| 4 | `nc-04-city-planner` — City Planner: The New Library | Experiment | Connect a new library to the town and give it at least two direct neighbours. |
| 5 | `nc-05-storm-damage` — Storm Damage | Master | Restore reachability between emergency services after a road is damaged. |
| 6 | `nc-06-resilient-town` — Build a Resilient Town | Master | Design a connected network that survives a specified road closure. |

## Content ownership notes

- The JSON level files are authoritative for objectives, mission conditions, hints, feedback, progression and assessment mappings.
- The frontend should render the authored scene and allowed interactions; it must not determine whether a mission condition is satisfied.
- All mission success conditions are conjunctive: every listed core condition must be satisfied.
- Optional `extensions` are not required for core completion and must not block progression.
