# ENGINE_REQUIREMENTS — Agent 2 Curriculum Handover

## Scope

This document lists the capabilities required by the 36 authored levels. It describes curriculum requirements only; it does not define engine method names or claim Agent 1 has implemented a feature. The public contract specifies the core data types and required behaviour, but not every callable API.

## Status definitions

- **Contract-backed:** the shared contract explicitly requires the underlying behaviour or event.
- **Contract concept / API confirmation:** the contract names the concept or data but the callable API, exact state payload or mutation semantics need confirmation from Agent 1.
- **Extension required:** this is not part of the documented baseline and must be implemented or gracefully disabled by agreement with Agent 1 and Agent 4.

## Capability register

| Capability ID | Required behaviour | Status | Notes |
|---|---|---|---|
| `graph.create` | Create a graph from `GraphConfig` | Contract-backed | Node/edge types are defined. |
| `graph.neighbours` | Return connected neighbours | Contract-backed | Required graph capability. |
| `graph.degree` | Calculate node degree | Contract-backed | Confirm directed-graph convention if directed graphs are used. |
| `graph.connectivity` | Check connectedness and reachability | Contract-backed | Exact method signatures are Agent 1's decision. |
| `graph.connected-components` | Identify connected components | Contract-backed | Required for Network City and Navigator HQ. |
| `graph.isolated-nodes` | Identify nodes with no usable connections | Contract-backed | Confirm whether blocked edges count as unusable for degree. |
| `graph.mutate` | Add/remove nodes or edges and update weights | Contract-backed | Graph mutation is explicitly required. |
| `graph.edge-blocking` | Apply and remove blocked-edge state | Contract concept / API confirmation | `GraphEdge.blocked` and road-block events exist; mutation API semantics need confirmation. |
| `graph.path-cost` | Sum selected edge weights on a path | Contract concept / API confirmation | Weight metrics exist; exact aggregation API is not specified. |
| `graph.network-cost-aggregation` | Sum selected connection costs across a built network | Extension required | Used by the Network City / Cheapest Connection budget condition. |
| `traversal.bfs` | Breadth-first traversal with queue semantics | Contract-backed | Must find a fewest-edge path in an unweighted graph. |
| `traversal.dfs` | Depth-first traversal with branch and backtracking semantics | Contract-backed | Must not be described as guaranteeing shortest path. |
| `traversal.step-events` | Emit observable step state | Contract-backed | Event union includes discovery, visit, frontier and completion events. |
| `traversal.path-reconstruction` | Reconstruct a path from parent relationships | Contract-backed | Traversal state exposes parent map. |
| `traversal.backtracking-events` | Expose DFS backtracking | Contract-backed | `BACKTRACK_STARTED` event is listed. |
| `traversal.visited-state` | Expose discovered/visited state and avoid repeat exploration | Contract-backed | Exact event ordering to be documented by Agent 1. |
| `navigation.dijkstra` | Calculate least-cost route on non-negative weights | Contract-backed | Dijkstra and non-negative weight requirement are specified. |
| `navigation.weight-metrics` | Optimise distance, time or cost explicitly | Contract-backed | Metric must never be silently substituted. |
| `navigation.distance-updated-events` | Expose tentative distance changes | Contract-backed | `DISTANCE_UPDATED` event and payload example are specified. |
| `navigation.path-reconstruction` | Return route nodes, edges and selected metric/cost | Contract-backed | `PATH_FOUND` example exists; confirm route cost semantics. |
| `navigation.edge-blocking` | Exclude blocked roads from route calculation | Contract concept / API confirmation | Blocked edges must not be used by route calculations. |
| `navigation.route-recalculation` | Re-run route after a graph change | Contract concept / API confirmation | Event `ROUTE_RECALCULATED` is listed, but command/API is unspecified. |
| `navigation.route-recalculated-event` | Emit route recalculation event with change correlation | Contract-backed | Event exists; `changeId` correlation is a curriculum convention to confirm. |
| `geometry.distance-measurements` | Compare point-to-point distance readings | Contract concept / API confirmation | `Vector2` and position-estimation event are defined; calculator signature is not. |
| `geometry.position-estimation` | Estimate a point from measured distances | Contract concept / API confirmation | `POSITION_ESTIMATED` event is defined; method and ambiguity handling need confirmation. |
| `geometry.triangulation-angle-intersections` | Estimate a point from bearing rays / angles | Extension required | Angle input schema and intersection algorithm are not in the baseline contract. Required only for `sd-03-angle-detectives`. |
| `geometry.coordinate-grid` | Represent grid coordinates and positions | Contract concept / API confirmation | `GeometryConfig` supports cartesian/grid. |
| `geometry.coordinate-validation` | Check a submitted coordinate against a target/tolerance | Contract concept / API confirmation | Tolerance semantics need confirmation. |
| `geometry.scale-conversion` | Convert map units to real-world distance | Extension required | Not explicitly specified in the engine contract. Required for `gc-04-scale-switch`. |
| `geometry.residual-error` | Compute/report residual error for noisy readings | Extension required | Not defined by the baseline contract. `sd-05` can be simplified to tolerance-only if unavailable. |
| `simulation.state-updates` | Update level-specific simulation state | Contract concept / API confirmation | `SIMULATION_UPDATED` exists, but generic simulation model is not specified. |
| `assessment.evidence-capture` | Record attempts, hints, strategy changes and skill evidence | Contract-backed (data contract) | `AssessmentResult` and `SkillEvidence` are defined; capture API is not. |

## Level-to-capability matrix

| Level ID | Required capabilities |
|---|---|
| `ie-01-first-footbridge` | `graph.create`, `graph.neighbours`, `traversal.path-reconstruction` |
| `ie-02-pebble-bay-treasure` | `traversal.bfs`, `traversal.step-events`, `traversal.path-reconstruction` |
| `ie-03-school-island-mystery` | `traversal.dfs`, `traversal.backtracking-events`, `traversal.step-events` |
| `ie-04-robot-maze` | `traversal.bfs`, `traversal.dfs`, `traversal.visited-state`, `traversal.step-events` |
| `ie-05-cave-of-loops` | `traversal.dfs`, `traversal.backtracking-events`, `traversal.visited-state` |
| `ie-06-two-ways-home` | `traversal.bfs`, `traversal.dfs`, `traversal.path-reconstruction` |
| `nc-01-friendship-web` | `graph.degree`, `graph.neighbours` |
| `nc-02-quiet-island` | `graph.isolated-nodes`, `graph.mutate`, `graph.connected-components` |
| `nc-03-internet-repair` | `graph.connected-components`, `graph.mutate`, `graph.connectivity` |
| `nc-04-city-planner` | `graph.mutate`, `graph.degree`, `graph.neighbours`, `graph.connectivity` |
| `nc-05-storm-damage` | `graph.mutate`, `graph.connected-components`, `graph.reachability`, `graph.edge-blocking` |
| `nc-06-resilient-town` | `graph.mutate`, `graph.connected-components`, `graph.edge-blocking`, `graph.reachability` |
| `sd-01-find-the-signal` | `geometry.distance-measurements`, `geometry.position-estimation` |
| `sd-02-three-beacons` | `geometry.distance-measurements`, `geometry.position-estimation` |
| `sd-03-angle-detectives` | `geometry.coordinate-system`, `geometry.triangulation-angle-intersections` |
| `sd-04-missing-drone` | `geometry.distance-measurements`, `geometry.position-estimation` |
| `sd-05-noisy-signals` | `geometry.distance-measurements`, `geometry.position-estimation`, `geometry.residual-error` |
| `sd-06-satellite-rescue` | `geometry.distance-measurements`, `geometry.position-estimation`, `graph.reachability`, `traversal.path-reconstruction` |
| `gc-01-meet-at-the-park` | `geometry.coordinate-grid`, `geometry.coordinate-validation` |
| `gc-02-robot-postman` | `graph.neighbours`, `graph.reachability`, `simulation.state-updates` |
| `gc-03-map-detective` | `geometry.coordinate-grid`, `geometry.coordinate-validation` |
| `gc-04-scale-switch` | `geometry.coordinate-grid`, `geometry.scale-conversion` |
| `gc-05-lost-explorer` | `geometry.coordinate-grid`, `geometry.coordinate-validation` |
| `gc-06-delivery-district` | `geometry.coordinate-grid`, `graph.neighbours`, `graph.path-cost`, `graph.reachability` |
| `rm-01-shortest-isnt-fastest` | `navigation.weight-metrics`, `navigation.dijkstra`, `navigation.path-cost` |
| `rm-02-fast-parcel` | `navigation.dijkstra`, `navigation.weight-metrics`, `navigation.distance-updated-events`, `navigation.path-reconstruction` |
| `rm-03-emergency-rescue` | `navigation.dijkstra`, `navigation.edge-blocking`, `navigation.weight-metrics`, `navigation.path-reconstruction` |
| `rm-04-traffic-controller` | `navigation.dijkstra`, `navigation.edge-blocking`, `navigation.route-recalculation`, `navigation.route-recalculated-event` |
| `rm-05-cheapest-connection` | `graph.mutate`, `graph.connected-components`, `graph.network-cost-aggregation` |
| `rm-06-road-repair-challenge` | `graph.edge-blocking`, `graph.mutate`, `navigation.dijkstra`, `navigation.weight-metrics`, `navigation.path-reconstruction` |
| `nhq-01-island-network` | `graph.create`, `graph.neighbours`, `traversal.bfs`, `traversal.step-events` |
| `nhq-02-city-in-two-pieces` | `graph.connected-components`, `graph.mutate`, `graph.connectivity` |
| `nhq-03-hidden-beacon` | `geometry.distance-measurements`, `geometry.position-estimation`, `graph.reachability`, `traversal.path-reconstruction` |
| `nhq-04-coordinate-courier` | `geometry.coordinate-grid`, `geometry.coordinate-validation`, `navigation.dijkstra`, `navigation.weight-metrics`, `graph.path-cost` |
| `nhq-05-storm-route-control` | `graph.edge-blocking`, `graph.connected-components`, `graph.reachability`, `navigation.dijkstra`, `navigation.path-reconstruction` |
| `nhq-06-save-the-festival` | `geometry.distance-measurements`, `geometry.position-estimation`, `graph.connected-components`, `graph.reachability`, `navigation.dijkstra`, `navigation.edge-blocking`, `navigation.path-reconstruction`, `assessment.evidence-capture` |

## Agent 1 confirmations requested

1. Publish exact callable APIs for graph creation, graph mutation, traversal start/control, Dijkstra, geometry and evidence capture.
2. Confirm whether a blocked edge is ignored by degree, connectivity, component and route calculations, or whether each calculation accepts a policy.
3. Confirm deterministic neighbour ordering, so traversal demonstrations are repeatable.
4. Confirm whether `step()` advances one event, one node visit or one logical algorithm iteration.
5. Confirm how geometry reports an ambiguous / multiple-intersection position and how confidence or residual error is represented.
6. Confirm how a curriculum condition record is passed to the engine evaluator. The condition records in this package are declarative data, not engine methods.
7. Confirm graph/network aggregate cost semantics for `rm-05-cheapest-connection`.

## Graceful fallback rules

- If angle triangulation is not available, Agent 4 should mark `sd-03` as an extension-in-development or replace its core condition with the supported direction-line visual comparison only after a documented curriculum decision.
- If residual-error calculation is unavailable, retain the measured target tolerance and remove the residual-error UI from `sd-05`; do not show a fabricated confidence value.
- If map-scale conversion is unavailable, the frontend may display a simple authored scale conversion exercise with a curriculum-evaluated numeric answer only if Agent 4 approves a corresponding condition evaluator. Do not pretend the geometry engine supports it.
- If network-cost aggregation is unavailable, keep the cheapest-network activity as graph construction plus an external, explicitly approved evaluation adapter; do not report a verified minimum spanning tree.
- Optional MST challenge in `rm-05` must remain disabled unless Agent 1 explicitly provides `graph.minimum-spanning-tree`.
