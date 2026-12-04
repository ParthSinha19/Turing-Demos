# Learning Progression

## Progression model

The experience progresses across six worlds in the following order: Island Explorer → Network City → Space Detective → Grid City → Route Masters → Navigator HQ. Each world contains six levels, ordered as two Discover, two Experiment and two Master activities. A world begins when the previous world's final level is complete; levels within a world unlock sequentially. Agent 4 may later configure a less linear map, but must update `unlockRequirements` consistently rather than hardcode rules in the frontend.

## Concept progression

| World | Discover | Experiment | Master |
|---|---|---|---|
| Island Explorer | Trace valid bridges; experience layer-by-layer search | Explore branches, compare BFS/DFS and handle loops | Use backtracking and select a strategy for a new island network |
| Network City | Count connections; identify isolated groups | Repair components and plan a town network | Test resilience after a road is removed |
| Space Detective | Use three distances and a coordinate readout | Compare direction rays with distance circles; locate a drone | Reason about noisy measurements and combine location with relays |
| Grid City | Read a coordinate; direct a post robot | Interpret map symbols and convert scale | Navigate an unfamiliar map and plan a multi-stop delivery |
| Route Masters | Compare shortest distance with quickest time | Plan emergency routes and respond to traffic | Build a low-cost network and repair a blocked road |
| Navigator HQ | Revisit traversal and connectivity in a regional scenario | Combine position estimation, coordinates and route planning | Resolve a storm-affected, multi-stage festival rescue |

## Mastery is not a time score

A pupil can complete a level with support and still be learning. The assessment record should distinguish:

- **Guided success:** core conditions met after hints or substantial scaffolding.
- **Independent success:** core conditions met without a hint during the final successful attempt, with evidence of a suitable strategy.
- **Secure transfer:** the pupil can apply the idea in a changed scenario or explain why the chosen approach fits the task.

These are evidence states, not rigid labels for children. A single attempt must not define a child's overall ability. Speed may be recorded as contextual telemetry but must not dominate a mastery decision.

## Suggested classroom use

- Run one level as a 3–8 minute individual or paired activity.
- Pause after the challenge for a short “What did you notice?” discussion.
- Let pupils repeat the challenge with one changed condition (a closed bridge, different cost, moved beacon or changed scale).
- Ask pupils to explain one decision in words, gesture, a labelled drawing or an optional visual code sequence.

## Unlocking and replay

The generated configuration uses sequential level unlocks and cross-world dependencies. Replay remains available after completion and must not remove earned progress. A retry should preserve the current mission configuration and reset only the active run state. Optional extension tasks do not gate the next level.
