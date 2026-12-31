# Handover

## Built
Green landing page, headquarters as level map, four labs, a three-step tutorial on every level, Helper Bot, Teacher Notes, settings, points and stars, alien sorting, local saving, three age bands (default Years 3–4).

| Level | What goes wrong | What the child does |
|---|---|---|
| 1 Detective Academy | The robot knows nothing | Sort, train, test |
| 2 Forest of Lookalikes | It follows body colour | Switch that clue off |
| 3 Forgotten Laboratory | Old records are wrong and lopsided | Repair and fill them |
| 4 Crystal Caves | Witnesses disagree | Decide who is right |
| 5 Unknown Islands | One island is too narrow | Sail and widen the data |
| 6 Final Investigation | Two clues decide | Test, then name them |

Years 5–8 see a table comparing their fair-test attempts. Every level has "family files": identified creatures from which a child works out which family name goes with which clue.

## Adding a level
1. Add a recipe in `src/missions/` using `buildMission`, and add it to `LEVELS`, `LEVEL_IDS` and `MissionId`.
2. Add a theme (`src/world/themes.ts`), tutorial steps, helper lines and teacher notes.
3. Add a landmark in `Headquarters.tsx`.
4. Test that its trap fails and its solution passes.

## Needs a person
- Playing it on real school laptops and tablets, including touch and speed.
- Safari, Firefox, Edge, a screen reader and a keyboard-only play-through.
- Watching pupils play, and a teacher reading the notes.
- Deciding whether to commit: nothing from this work is committed.

## Known limits
- Three.js logs a `THREE.Clock` deprecation warning from React Three Fiber 8; tests log a CommonJS `three` deprecation.
- The 3D chunk exceeds Vite's 500 KB warning.
- Teacher mode is a press-and-hold, not access control.
- A test creature could be rebuilt in the creator and labelled.
- Two open tabs overwrite each other's progress.
- `.github/workflows/pages.yml` in this folder does not run from here and predates the current build output.
