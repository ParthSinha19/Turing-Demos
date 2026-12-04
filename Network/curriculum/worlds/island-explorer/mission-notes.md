# Island Explorer — Mission Narratives, Hints and Feedback

## 1. The First Footbridge (`ie-01-first-footbridge`)

**Opening:** The keeper is on Home Island. The treasure is waiting on Shell Island. Which bridges could you use?

**Objective:** Guide the keeper from Home Island to the treasure using only real bridges.

**Core completion checks:**
- `reach-target` — targetNodeId: ie-01-first-footbridge-target
- `path-uses-existing-edges` — engine state check

**Progressive hints:**
- Hint 1: Look for bridges that touch Home Island.
- Hint 2: Follow one bridge at a time.
- Hint 3: A route needs a bridge between every pair of places.

**Success feedback:** A route is a sequence of connected places.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 2. Pebble Bay Treasure (`ie-02-pebble-bay-treasure`)

**Opening:** The treasure is hidden at Beacon Point. Choose the search plan that checks the nearest layer of islands first.

**Objective:** Find a fewest-bridge route by checking nearby islands before farther ones.

**Core completion checks:**
- `choice-selected` — interactionId: search-strategy, value: BFS
- `path-is-unweighted-shortest` — engine state check
- `reach-target` — targetNodeId: ie-02-pebble-bay-treasure-target

**Progressive hints:**
- Hint 1: Which islands are one bridge away?
- Hint 2: Check all nearby islands before moving farther away.
- Hint 3: BFS uses a queue: the first location added is first explored.

**Success feedback:** Breadth-first search explores locations layer by layer, using a queue.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 3. The School Island Mystery (`ie-03-school-island-mystery`)

**Opening:** The school radio has gone quiet. Follow one path, inspect each island and turn back when a route cannot help.

**Objective:** Explore a branching island network and backtrack when a path reaches a dead end.

**Core completion checks:**
- `choice-selected` — interactionId: search-strategy, value: DFS
- `reach-target` — targetNodeId: ie-03-school-island-mystery-target
- `backtracked-at-least` — minimumCount: 1

**Progressive hints:**
- Hint 1: Try following one path as far as it goes.
- Hint 2: The quarry is a dead end; return to the last choice.
- Hint 3: DFS remembers its path so it can backtrack.

**Success feedback:** Depth-first search follows a branch deeply, then backtracks to an earlier choice.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 4. Robot Maze Rescue (`ie-04-robot-maze`)

**Opening:** A delivery robot is lost. Choose a search strategy, step through the network and reach the charging dock.

**Objective:** Compare BFS and DFS in a maze containing a loop and a misleading branch.

**Core completion checks:**
- `reach-target` — targetNodeId: ie-04-robot-maze-target
- `each-node-visited-at-most-once` — engine state check
- `choice-selected` — interactionId: comparison-completed, value: True

**Progressive hints:**
- Hint 1: There is more than one route from the start.
- Hint 2: Notice what happens when a path returns to a place you have seen.
- Hint 3: A search should remember visited places.

**Success feedback:** Different strategies can explore the same network in different orders. Remembering visited places prevents endless loops.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 5. Cave of Loops (`ie-05-cave-of-loops`)

**Opening:** Some tunnels reconnect. Plan your exploration so you do not repeat the same places forever.

**Objective:** Explore a cave with loops and branches, find the exit and use safe backtracking.

**Core completion checks:**
- `choice-selected` — interactionId: search-strategy, value: DFS
- `reach-target` — targetNodeId: ie-05-cave-of-loops-target
- `backtracked-at-least` — minimumCount: 1
- `each-node-visited-at-most-once` — engine state check

**Progressive hints:**
- Hint 1: Choose a branch and explore until it cannot continue.
- Hint 2: Some chambers reconnect to places already visited.
- Hint 3: Backtrack to the most recent chamber with an unexplored tunnel.

**Success feedback:** Visited-state tracking and backtracking help manage cycles in a network.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 6. Two Ways Home (`ie-06-two-ways-home`)

**Opening:** Two explorers disagree about the best way home. Test both search strategies and decide which route uses the fewest bridges.

**Objective:** Compare search strategies and choose the fewest-bridge route home.

**Core completion checks:**
- `path-is-unweighted-shortest` — engine state check
- `path-uses-existing-edges` — engine state check
- `choice-selected` — interactionId: best-strategy, value: BFS

**Progressive hints:**
- Hint 1: Both explorers may find a valid path.
- Hint 2: Count bridges, not how long the route looks.
- Hint 3: BFS explores in layers, so it finds the fewest edges first.

**Success feedback:** BFS guarantees a fewest-edge path in an unweighted graph. DFS can find a path, but not necessarily the shortest.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.
