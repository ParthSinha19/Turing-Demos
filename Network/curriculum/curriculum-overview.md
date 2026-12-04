# Curriculum Overview — The World Is a Network

## Purpose

The World Is a Network is a six-world educational exploration game for UK pupils in Years 3–6. It introduces children to how places, connections, measurements and routes can be represented and reasoned about computationally. The experience is structured around **PLAY → DISCOVER → BUILD**: pupils first solve a concrete challenge, then inspect the idea behind it, then experiment with a changed map, measurement or constraint.

Coding is optional. Years 3–4 can complete all core activities through selection, tracing, drag-and-drop, map marking and sequencing. Years 5–6 receive optional state inspection, comparison and visual-programming extensions.

## Curriculum map

| World | Core idea | Levels | Main evidence |
|---|---|---:|---|
| Island Explorer | Graph traversal | 6 | Valid paths, BFS/DFS selection, frontier/stack reasoning, backtracking |
| Network City | Node and network analysis | 6 | Neighbour and degree analysis, components, repair and resilience |
| Space Detective | Triangulation and trilateration | 6 | Distance/angle interpretation, estimated position and tolerance reasoning |
| Grid City | Coordinates and mapping | 6 | Coordinate reading, direction, grid routes and scale conversion |
| Route Masters | Route optimisation | 6 | Metric selection, Dijkstra route evidence, road repair and cost trade-offs |
| Navigator HQ | Integrated intelligent navigation | 6 | Sequenced evidence across position, connectivity, coordinates and route choice |
| **Total** |  | **36** | **12 Discover, 12 Experiment, 12 Master** |

## Design principles

1. **Concrete before abstract.** Use islands, streets, satellites, post deliveries and rescue tasks before naming formal concepts.
2. **One shared curriculum, two access paths.** Age adaptations change scaffolding and optional depth, not the underlying learning objective or success rule.
3. **Strategy over speed.** Timed play is optional and never a mastery requirement.
4. **Reasoning is observable.** Capture the child's selections, attempts, strategy changes, hints and explanations where supported.
5. **The engine is authoritative.** Graph and geometry outcomes come from Agent 1; the curriculum describes mission intent and machine-evaluable conditions.
6. **Progress is explicit.** The first level in a world depends on the prior world's final level; levels within a world unlock in order.

## Stage structure

- **Discover (levels 1–2):** guided, small scenarios and direct visual cues.
- **Experiment (levels 3–4):** branching choices, multiple strategies, graph changes or more uncertain evidence.
- **Master (levels 5–6):** independent multi-step reasoning, fewer hints and an explanation or comparison expectation.

Every world uses two levels at each stage. Difficulty rises through reasoning demand, not merely larger graphs.

## Skill framework

The curriculum uses the following skill IDs as stable assessment dimensions:

- `spatial-reasoning`
- `logical-reasoning`
- `graph-modelling`
- `graph-traversal`
- `graph-understanding`
- `algorithm-selection`
- `sequencing`
- `debugging`
- `connectivity-analysis`
- `systems-thinking`
- `measurement-reasoning`
- `positional-estimation`
- `coordinate-literacy`
- `route-optimisation`
- `metric-selection`
- `decision-making`
- `independent-problem-solving`
- `pattern-recognition`
- `integrated-reasoning`
- `explanation-justification`

Individual level criteria identify the evidence type used to infer each skill. Criteria weights are normalised within each level and should be interpreted as evidence emphasis, not as a child-facing score.

## Data package

- `worlds.json`: ordered world registry.
- `all-levels.json`: flat import convenience file for the complete level set.
- `worlds/<world-id>/world.json`: one `WorldConfig` per world.
- `worlds/<world-id>/levels/<level-id>.json`: one `LevelConfig` per level.
- `schemas/`: JSON Schema files for world, level and assessment records.

The individual level JSON files are the canonical editable source; `all-levels.json` is a generated aggregate. Keep both in sync when the curriculum is revised.
