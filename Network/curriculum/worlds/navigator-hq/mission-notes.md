# Navigator HQ — Mission Narratives, Hints and Feedback

## 1. The Island Network (`nhq-01-island-network`)

**Opening:** A supply boat must reach the rescue island. Inspect the links, choose a search strategy and guide the boat.

**Objective:** Use a search strategy to carry supplies across a regional network.

**Core completion checks:**
- `choice-selected` — interactionId: search-strategy, value: BFS
- `reach-target` — targetNodeId: nhq-01-island-network-target
- `path-uses-existing-edges` — engine state check

**Progressive hints:**
- Hint 1: Identify places directly connected to HQ.
- Hint 2: Follow the links one step at a time.
- Hint 3: BFS helps find the fewest links in an unweighted network.

**Success feedback:** Navigation starts by understanding the places and the connections between them.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 2. A City in Two Pieces (`nhq-02-city-in-two-pieces`)

**Opening:** The city map has split into two regions. Find the groups and restore a connection so messages can travel across the city.

**Objective:** Find disconnected regions and reconnect the city network.

**Core completion checks:**
- `graph-connected` — nodeIds: ['nhq-02-city-in-two-pieces-start', 'nhq-02-city-in-two-pieces-a', 'nhq-02-city-in-two-pieces-b', 'nhq-02-city-in-two-pieces-c', 'nhq-02-city-in-two-pieces-target']
- `connected-components-at-most` — maximumComponents: 1

**Progressive hints:**
- Hint 1: Colour the groups that can already reach one another.
- Hint 2: The school group is separate from the station group.
- Hint 3: Add a road with one end in each group.

**Success feedback:** Connected components show which places can reach one another. A bridge between components reconnects them.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 3. The Hidden Beacon (`nhq-03-hidden-beacon`)

**Opening:** A rescue beacon is hidden in the region. Estimate its position from three distance clues, then select the relay that can pass on the signal.

**Objective:** Estimate a hidden beacon position and identify a connected relay route.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 5, 'y': 4}, tolerance: 0.6
- `reach-target` — targetNodeId: nhq-03-hidden-beacon-target

**Progressive hints:**
- Hint 1: Use the distance circles to estimate the position.
- Hint 2: The signal is near the relay at the upper-right.
- Hint 3: Once located, follow the relay links from HQ.

**Success feedback:** Position estimation finds where something may be; network connections show how a message can travel.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 4. Coordinate Courier (`nhq-04-coordinate-courier`)

**Opening:** Festival supplies must reach the school and park. Check their map positions, then plan the journey through the road network.

**Objective:** Use coordinates to locate delivery points and weighted routes to plan the journey.

**Core completion checks:**
- `coordinate-match` — targetPosition: {'x': 5, 'y': 0}, tolerance: 0
- `visit-nodes-in-order` — nodeIds: ['nhq-04-coordinate-courier-a', 'nhq-04-coordinate-courier-c', 'nhq-04-coordinate-courier-target']
- `path-is-optimal-for-metric` — metric: time

**Progressive hints:**
- Hint 1: Check each destination coordinate first.
- Hint 2: A straight line on the map may not be a road.
- Hint 3: Use time values to choose the best route.

**Success feedback:** Coordinates describe where places are; weighted roads describe available journeys and their costs.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 5. Storm Route Control (`nhq-05-storm-route-control`)

**Opening:** A storm has closed roads near the festival. Check which areas remain connected, then route the rescue vehicle to the festival.

**Objective:** Check connectivity after storm damage and recalculate a safe route.

**Core completion checks:**
- `reach-target` — targetNodeId: nhq-05-storm-route-control-target
- `path-avoids-blocked-edges` — engine state check
- `path-is-optimal-for-metric` — metric: time
- `graph-reachable` — fromNodeId: nhq-05-storm-route-control-start, toNodeId: nhq-05-storm-route-control-b

**Progressive hints:**
- Hint 1: The north-east road is blocked.
- Hint 2: The south and west roads provide another way.
- Hint 3: Confirm that the clinic remains reachable, then find the fastest route.

**Success feedback:** Connectivity checks and route optimisation answer different questions; navigation must respond to network changes.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 6. Navigator HQ: Save the Festival (`nhq-06-save-the-festival`)

**Opening:** The festival begins soon. A supply beacon is missing, one road is blocked and the delivery vehicle must reach the stage. Use every clue.

**Objective:** Estimate a missing supply beacon, check network reachability and find a minimum-time route.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 5, 'y': 4}, tolerance: 0.75
- `graph-reachable` — fromNodeId: nhq-06-save-the-festival-start, toNodeId: nhq-06-save-the-festival-b
- `choice-selected` — interactionId: route-metric, value: time
- `path-avoids-blocked-edges` — engine state check
- `path-is-optimal-for-metric` — metric: time
- `reach-target` — targetNodeId: nhq-06-save-the-festival-target

**Progressive hints:**
- Hint 1: There are three jobs: locate the beacon, inspect the network and plan the route.
- Hint 2: Use the distance circles; the blocked road has a barrier.
- Hint 3: Check the clinic remains reachable, then use time values to route to the stage.

**Success feedback:** You combined position estimation, network analysis and weighted routing. A strong solution is valid, evidence-based and explained—not simply fast.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.
