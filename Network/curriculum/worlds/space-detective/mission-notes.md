# Space Detective — Mission Narratives, Hints and Feedback

## 1. Find the Signal (`sd-01-find-the-signal`)

**Opening:** Three space beacons have measured the distance to a mystery signal. Place your marker where the distance clues meet.

**Objective:** Estimate a lost signal position using three beacon distances.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 4, 'y': 3}, tolerance: 0.5

**Progressive hints:**
- Hint 1: Each beacon gives a distance, not a direction.
- Hint 2: Imagine a circle around each beacon.
- Hint 3: Look for the place where all three circles meet.

**Success feedback:** Trilateration estimates a position using distances from known points; each distance creates a circle of possible positions.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 2. Three Beacons (`sd-02-three-beacons`)

**Opening:** A spacecraft has stopped transmitting. Read the three beacon measurements and estimate its location on the star chart.

**Objective:** Estimate a hidden spacecraft position from three distances and report its x/y coordinates.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 5, 'y': 3}, tolerance: 0.6

**Progressive hints:**
- Hint 1: Start with the beacon whose circle is easiest to place.
- Hint 2: Where do the first two circles cross?
- Hint 3: Use the third measurement to choose the correct crossing.

**Success feedback:** Three distance measurements narrow the possible location; coordinates describe the estimated position.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 3. Angle Detectives (`sd-03-angle-detectives`)

**Opening:** Two observatories can see the mystery probe. Follow their direction lines and find where the lines cross.

**Objective:** Use direction-angle clues to understand triangulation and compare it with trilateration.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 4, 'y': 4}, tolerance: 0.5

**Progressive hints:**
- Hint 1: These clues show a direction, not a distance.
- Hint 2: Extend each ray from its observatory.
- Hint 3: The probe is where the direction rays meet.

**Success feedback:** Triangulation uses angles or directions from known points. Trilateration uses distances; they are different measurement methods.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 4. The Missing Drone (`sd-04-missing-drone`)

**Opening:** A research drone is hidden above the planet. Use the beacon readings to estimate its position.

**Objective:** Locate a missing drone using multiple beacon readings and a bounded search area.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 3, 'y': 4}, tolerance: 0.5

**Progressive hints:**
- Hint 1: Start with the beacon near the lower-left corner.
- Hint 2: The first two circles may leave two possible crossings.
- Hint 3: Use the third beacon to choose the crossing that fits all readings.

**Success feedback:** Combining distance measurements is more reliable than guessing from a single beacon.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 5. Noisy Signals (`sd-05-noisy-signals`)

**Opening:** Space weather has made the beacon readings a little noisy. Find a position that fits the clues reasonably well.

**Objective:** Estimate a spacecraft position when measurements are slightly imperfect.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 6, 'y': 4}, tolerance: 1.0

**Progressive hints:**
- Hint 1: The circles may not meet at one perfect point.
- Hint 2: Look for an area close to all measurements.
- Hint 3: An estimate is acceptable when its error is inside the tolerance.

**Success feedback:** Real measurements can contain small errors. A useful estimate should fit the clues within an agreed tolerance.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.

## 6. Satellite Rescue (`sd-06-satellite-rescue`)

**Opening:** Estimate the satellite position and send the signal through connected relay stations.

**Objective:** Locate a satellite from beacon distances, then guide a rescue signal through the relay network.

**Core completion checks:**
- `position-within-tolerance` — targetPosition: {'x': 7, 'y': 0}, tolerance: 0.75
- `reach-target` — targetNodeId: sd-06-satellite-rescue-target
- `path-uses-existing-edges` — engine state check

**Progressive hints:**
- Hint 1: First solve the location clue; then think about the network route.
- Hint 2: Find where the distance clues agree.
- Hint 3: Once located, follow relay links from the control centre.

**Success feedback:** Navigation combines position estimation with a connected route; each part answers a different question.
**Retry feedback:** Your next attempt can use what you noticed. Try changing one part of your plan.
