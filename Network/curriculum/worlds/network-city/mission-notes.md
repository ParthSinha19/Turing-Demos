# Network City — Mission Narratives, Hints and Feedback

## 1. Friendship Web (`nc-01-friendship-web`)

**Opening:** The school club wants a helper who knows lots of people. Count each person’s direct links.

**Objective:** Find who has the most direct connections in a simple friendship network.

**Core completion checks:**
- `node-degree-at-least` — nodeId: nc-01-friendship-web-start, minimumDegree: 3
- `choice-selected` — interactionId: most-direct-connections, value: start

**Progressive hints:**
- Hint 1: Look at one person at a time.
- Hint 2: Count lines that touch the person, not people two steps away.
- Hint 3: Degree means the number of direct links.

**Success feedback:** A node’s degree is the number of edges connected directly to it.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 2. The Quiet Island (`nc-02-quiet-island`)

**Opening:** The museum has lost every connection. Find the place with no links and build a new road.

**Objective:** Find an isolated museum and connect it to the rest of the town.

**Core completion checks:**
- `graph-connected` — nodeIds: ['nc-02-quiet-island-start', 'nc-02-quiet-island-a', 'nc-02-quiet-island-b', 'nc-02-quiet-island-c', 'nc-02-quiet-island-target']
- `no-isolated-nodes` — engine state check

**Progressive hints:**
- Hint 1: Look for a place with no lines touching it.
- Hint 2: The museum has no neighbour yet.
- Hint 3: Connect it to a place already in the town network.

**Success feedback:** An isolated node has no edges. Adding a suitable edge can connect it to the rest of the network.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 3. Internet Repair Crew (`nc-03-internet-repair`)

**Opening:** A storm has split the internet map into two groups. Connect the groups so every building can send a message again.

**Objective:** Join two disconnected groups so every building can communicate.

**Core completion checks:**
- `connected-components-at-most` — maximumComponents: 1

**Progressive hints:**
- Hint 1: Find the groups where places can already reach one another.
- Hint 2: Connect one building from each group.
- Hint 3: Check the component count again after adding the road.

**Success feedback:** A connected component is a group in which every node can reach every other node.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 4. City Planner: The New Library (`nc-04-city-planner`)

**Opening:** The city is opening a new library. Choose its road connections and inspect how its neighbours and degree change.

**Objective:** Connect a new library to the town and give it at least two direct neighbours.

**Core completion checks:**
- `graph-connected` — nodeIds: ['nc-04-city-planner-start', 'nc-04-city-planner-a', 'nc-04-city-planner-b', 'nc-04-city-planner-c', 'nc-04-city-planner-target']
- `node-degree-at-least` — nodeId: nc-04-city-planner-target, minimumDegree: 2

**Progressive hints:**
- Hint 1: The library needs roads to other places.
- Hint 2: Connect it to Town Square.
- Hint 3: Add one more road so the library has two direct neighbours.

**Success feedback:** Adding a node creates a place; adding edges determines its direct connections.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 5. Storm Damage (`nc-05-storm-damage`)

**Opening:** A storm has damaged a key road. The clinic, fire station and shelter must still be able to reach one another.

**Objective:** Restore reachability between emergency services after a road is damaged.

**Core completion checks:**
- `graph-connected` — nodeIds: ['nc-05-storm-damage-start', 'nc-05-storm-damage-a', 'nc-05-storm-damage-target']
- `no-isolated-nodes` — engine state check

**Progressive hints:**
- Hint 1: Check whether another route exists.
- Hint 2: The depot may provide another way to the shelter.
- Hint 3: Reconnect all required emergency locations.

**Success feedback:** Alternative connections help a network keep working when one edge fails.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 6. Build a Resilient Town (`nc-06-resilient-town`)

**Opening:** Build extra connections, then test what happens when one important road closes.

**Objective:** Design a connected network that survives a specified road closure.

**Core completion checks:**
- `graph-connected` — nodeIds: ['nc-06-resilient-town-start', 'nc-06-resilient-town-a', 'nc-06-resilient-town-b', 'nc-06-resilient-town-c', 'nc-06-resilient-town-target']
- `network-connected-after-block` — blockedEdgeId: nc-06-resilient-town-e2

**Progressive hints:**
- Hint 1: A single chain can split when one road closes.
- Hint 2: Look for another connection between the two sides.
- Hint 3: Test the network after the specified road is blocked.

**Success feedback:** A network can be connected before a failure but disconnected afterwards. Resilience means alternative routes remain.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.
