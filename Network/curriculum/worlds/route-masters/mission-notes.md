# Route Masters — Mission Narratives, Hints and Feedback

## 1. Shortest Isn’t Fastest (`rm-01-shortest-isnt-fastest`)

**Opening:** A courier has two roads to the shop. One is shorter but busy; the other is longer and clear. Which route gets there first?

**Objective:** Choose the fastest route when the shortest route is busy.

**Core completion checks:**
- `choice-selected` — interactionId: route-metric, value: time
- `path-is-optimal-for-metric` — metric: time
- `reach-target` — targetNodeId: rm-01-shortest-isnt-fastest-target

**Progressive hints:**
- Hint 1: Read the labels on the roads.
- Hint 2: The busy road is shorter, but each part takes longer.
- Hint 3: The mission asks for the fastest route, so compare time values.

**Success feedback:** The shortest-distance route is not always the fastest route. Always use the metric named by the mission.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 2. Fast Parcel (`rm-02-fast-parcel`)

**Opening:** A parcel must reach the post office before closing. Compare the time cost on each road and select the quickest route.

**Objective:** Find the quickest delivery route through a network with several paths.

**Core completion checks:**
- `choice-selected` — interactionId: route-metric, value: time
- `path-is-optimal-for-metric` — metric: time
- `reach-target` — targetNodeId: rm-02-fast-parcel-target

**Progressive hints:**
- Hint 1: Read the time on each road.
- Hint 2: A route with more roads can still take less time.
- Hint 3: Dijkstra updates the best known total time as it explores.

**Success feedback:** Dijkstra updates the best known cost to each location as it explores a weighted network.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 3. Emergency Rescue (`rm-03-emergency-rescue`)

**Opening:** An ambulance must reach the rescue point quickly. One road is blocked. Choose the fastest safe route.

**Objective:** Route an ambulance to a rescue point using the fastest available roads.

**Core completion checks:**
- `choice-selected` — interactionId: route-metric, value: time
- `path-avoids-blocked-edges` — engine state check
- `path-is-optimal-for-metric` — metric: time
- `reach-target` — targetNodeId: rm-03-emergency-rescue-target

**Progressive hints:**
- Hint 1: The old bridge is marked as blocked.
- Hint 2: Compare the time costs of safe routes.
- Hint 3: Choose the route with the smallest total time.

**Success feedback:** A route must be valid and optimal for the selected metric. Blocked roads cannot be used.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 4. Traffic Controller (`rm-04-traffic-controller`)

**Opening:** A road closes while a delivery is in progress. Update the route and keep the journey moving.

**Objective:** Recalculate the best route after a road closes during a journey.

**Core completion checks:**
- `route-recalculated-after-change` — changeId: closure-1
- `path-avoids-blocked-edges` — engine state check
- `path-is-optimal-for-metric` — metric: time
- `reach-target` — targetNodeId: rm-04-traffic-controller-target

**Progressive hints:**
- Hint 1: The first route was calculated before the road closed.
- Hint 2: Check whether your route includes the closed road.
- Hint 3: Recalculate using the updated network.

**Success feedback:** When the network changes, the old best route may no longer be valid. Recalculate using the updated graph.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 5. Cheapest Connection (`rm-05-cheapest-connection`)

**Opening:** A new neighbourhood needs a low-cost cable network. Choose links so every building can communicate while staying within budget.

**Objective:** Connect every building to a supply network without exceeding the construction budget.

**Core completion checks:**
- `graph-connected` — nodeIds: ['rm-05-cheapest-connection-start', 'rm-05-cheapest-connection-a', 'rm-05-cheapest-connection-b', 'rm-05-cheapest-connection-c', 'rm-05-cheapest-connection-target']
- `network-cost-at-most` — metric: cost, maximumCost: 9

**Progressive hints:**
- Hint 1: Every building must be part of the same network.
- Hint 2: Compare cost labels before choosing links.
- Hint 3: You need enough links to connect every building, but not every link.

**Success feedback:** The aim is to connect every location within a total cost limit. A minimum spanning tree is an optional extension.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 6. Road Repair Challenge (`rm-06-road-repair-challenge`)

**Opening:** A bridge has been damaged. Restore the required connection, then find the quickest journey to the station.

**Objective:** Repair a blocked road and find the best-time route to the station.

**Core completion checks:**
- `edge-unblocked` — edgeId: rm-06-road-repair-challenge-e2
- `choice-selected` — interactionId: route-metric, value: time
- `path-is-optimal-for-metric` — metric: time
- `reach-target` — targetNodeId: rm-06-road-repair-challenge-target

**Progressive hints:**
- Hint 1: The bridge is blocked at the start.
- Hint 2: Check which repair is available.
- Hint 3: After repairing, run the route search using time.

**Success feedback:** A good navigation decision starts by understanding the current network and the requested route metric.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.
