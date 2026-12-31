# Robot Detective: green opening, levels, points and alien sorting

## Why
Children should get playing at once, see progress as they advance, and have a reason to keep going.

## Chosen by the user
- Green landing page, then straight into the tutorial in the Academy.
- No dark purple background in headquarters.
- Alien button: timed sorting of random aliens into families.
- Two new levels now (Forest of Lookalikes, Forgotten Laboratory), with points.

## Proposed (awaiting approval)

### Opening
- Landing page shows the Academy's green field and blue sky, with Start.
- Start goes into the Academy with the tutorial open. No year question first: default is Years 3–4, changeable in Settings.
- Headquarters uses daylight colours and appears after level 1, as the level map. Loading screen matches.

### Levels
| Level | Surroundings | New idea |
|---|---|---|
| 1 Detective Academy | green field | learning from examples |
| 2 Forest of Lookalikes | dense misty forest | colour misleads; find the feature that matters |
| 3 Forgotten Laboratory | indoor lab, warm lamps | the robot starts with bad, lopsided examples to fix |

Passing a level's fair test shows stars and points, then "Travel to" the next level. Each level has its own hidden rule and family files.

### Points
- 10 per correct answer on the fair test; only the best score per level counts.
- Stars: 1 for passing, 2 for one mistake at most, 3 for none.
- Total shown at the top of the screen.

### Alien sorting
- "Random alien" button in the Creature Lab's design area.
- 30 seconds; tap the family for each alien; 1 point per correct answer, best round counts.
- A wrong tap shows the right family briefly.
- Unlocks once that level is passed, so it cannot be used to find the rule by guessing.

## Approaches considered
- Make the game code work for any level, then add levels as data (chosen: more work first, later levels cheap).
- Copy the Academy twice: faster now, three versions of every fix.
- Points only, no new levels: rejected by the user.

## Not in scope
Levels 4–6, leaderboards, accounts.
