# Island Explorer

**World ID:** `island-explorer`  
**Environment template:** `island-world`  
**Levels:** 6  

## World premise

The archipelago is a living map of islands and bridges. Pupils become explorers, searchers and rescuers.

## Learning objectives

- Nodes and edges
- Paths and reachability
- Visited locations
- Breadth-first search
- Depth-first search
- Backtracking
- Cycles

## Teaching sequence

Start with routes pupils can trace themselves. Move from choosing a path to comparing search methods, understanding visited places and recognising loops.

## Visual and interaction guidance

Use island, footbridge, lighthouse, school hut, cave and robot charging dock as concrete landmarks.

## Level sequence

| Order | Level | Stage | Core challenge |
|---:|---|---|---|
| 1 | `ie-01-first-footbridge` — The First Footbridge | Discover | Guide the keeper from Home Island to the treasure using only real bridges. |
| 2 | `ie-02-pebble-bay-treasure` — Pebble Bay Treasure | Discover | Find a fewest-bridge route by checking nearby islands before farther ones. |
| 3 | `ie-03-school-island-mystery` — The School Island Mystery | Experiment | Explore a branching island network and backtrack when a path reaches a dead end. |
| 4 | `ie-04-robot-maze` — Robot Maze Rescue | Experiment | Compare BFS and DFS in a maze containing a loop and a misleading branch. |
| 5 | `ie-05-cave-of-loops` — Cave of Loops | Master | Explore a cave with loops and branches, find the exit and use safe backtracking. |
| 6 | `ie-06-two-ways-home` — Two Ways Home | Master | Compare search strategies and choose the fewest-bridge route home. |

## Content ownership notes

- The JSON level files are authoritative for objectives, mission conditions, hints, feedback, progression and assessment mappings.
- The frontend should render the authored scene and allowed interactions; it must not determine whether a mission condition is satisfied.
- All mission success conditions are conjunctive: every listed core condition must be satisfied.
- Optional `extensions` are not required for core completion and must not block progression.
