# Grid City — Mission Narratives, Hints and Feedback

## 1. Meet Me at the Park (`gc-01-meet-at-the-park`)

**Opening:** Your friend is waiting at the park. Move the marker to the coordinate given on the map.

**Objective:** Find a landmark using its x and y grid reference.

**Core completion checks:**
- `coordinate-match` — targetPosition: {'x': 4, 'y': 3}, tolerance: 0

**Progressive hints:**
- Hint 1: Move across the map first.
- Hint 2: Find x = 4, then move up to y = 3.
- Hint 3: The park is at (4, 3).

**Success feedback:** A coordinate describes a position: across first, then up.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 2. Robot Postman (`gc-02-robot-postman`)

**Opening:** The robot postman has letters to deliver. Build a sequence of moves in the required order.

**Objective:** Sequence directions so the robot visits the school and then the library.

**Core completion checks:**
- `visit-nodes-in-order` — nodeIds: ['gc-02-robot-postman-a', 'gc-02-robot-postman-target']
- `reach-target` — targetNodeId: gc-02-robot-postman-target

**Progressive hints:**
- Hint 1: The school must be visited before the library.
- Hint 2: Plan the route one move at a time.
- Hint 3: Check each move before adding the next one.

**Success feedback:** A sequence gives instructions in a particular order; changing the order can change the result.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 3. Map Detective (`gc-03-map-detective`)

**Opening:** The map labels have been removed. Use coordinate and direction clues to identify Market Square.

**Objective:** Match coordinates to landmarks and use relative positions to solve a location mystery.

**Core completion checks:**
- `coordinate-match` — targetPosition: {'x': 3, 'y': 2}, tolerance: 0
- `choice-selected` — interactionId: square-landmark, value: square

**Progressive hints:**
- Hint 1: Read the horizontal coordinate before the vertical one.
- Hint 2: Market Square is east of the school and south of the pond.
- Hint 3: Use both clues to check your choice.

**Success feedback:** Coordinates describe exact positions; relative directions describe how places relate.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 4. The Scale Switch (`gc-04-scale-switch`)

**Opening:** Each grid square represents two kilometres. Work out the real distance of the marked journey.

**Objective:** Convert grid distance into real-world distance using a map scale.

**Core completion checks:**
- `numeric-value-within-tolerance` — interactionId: real-distance, expectedValue: 12, tolerance: 0.5

**Progressive hints:**
- Hint 1: Count the grid squares along the route.
- Hint 2: Each square represents two kilometres.
- Hint 3: Multiply the map distance by two.

**Success feedback:** A map scale links a map distance to the real distance it represents.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 5. Lost Explorer (`gc-05-lost-explorer`)

**Opening:** An explorer has sent a coordinate clue and a direction message. Find the correct location.

**Objective:** Use coordinate clues and relative directions to locate an explorer.

**Core completion checks:**
- `coordinate-match` — targetPosition: {'x': 6, 'y': 2}, tolerance: 0
- `reach-target` — targetNodeId: gc-05-lost-explorer-target

**Progressive hints:**
- Hint 1: Find the x coordinate first.
- Hint 2: The cabin is east of the hill and north of the forest.
- Hint 3: Use (6, 2), then check the direction clues.

**Success feedback:** Coordinates and relative directions work together: one gives a precise position, the other checks the map relationship.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 6. Delivery District (`gc-06-delivery-district`)

**Opening:** Visit the school, bakery and clinic in order, then return to the depot.

**Objective:** Plan a delivery sequence across a district using coordinates and road distances.

**Core completion checks:**
- `visit-nodes-in-order` — nodeIds: ['gc-06-delivery-district-a', 'gc-06-delivery-district-b', 'gc-06-delivery-district-c', 'gc-06-delivery-district-start']
- `path-uses-existing-edges` — engine state check
- `path-cost-at-most` — metric: distance, maximumCost: 12

**Progressive hints:**
- Hint 1: Deliver the parcels in the order shown.
- Hint 2: Use map positions to understand where each place is.
- Hint 3: Check which roads link each stop and add their distances.

**Success feedback:** A map gives positions, while a network gives possible connections. Delivery planning uses both.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.
