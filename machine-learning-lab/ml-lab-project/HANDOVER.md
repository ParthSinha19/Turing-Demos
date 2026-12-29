# Handover

## The game

| Level | Missions (last one is the final challenge) | What is different |
|---|---|---|
| Junior (Years 1–2) | Fruit Bowl, Garden Crunch, Minibeast Patrol, Big Harvest | Drag or tap pictures into baskets; the child's sorting is the training label |
| Researcher (Years 3–5) | Animal Census, Recycling Bench, Tricky Six, Island Survey | Feature choice, wrong labels to find, extra field cards, sealed set |
| Senior (Years 6+) | Iris, Signal and Noise, Penguin Field Station | Cleaning, split size, decision tree or k-NN, confusion matrix, sealed set |

The twelve stages: welcome and walking tour, mission board briefing, Discovery Room, Preparation Workshop,
Training Chamber, Testing Arena, Investigation Room, improvement loop, Cluster Garden (Years 3+),
unlocking missions, final challenge, Researcher's Report.

A mission can be submitted when the child has tested, filed a case, changed something and re-tested, and has
either met the goal or run three experiments.

## Architecture

Plain ES modules. Rules and maths are separate from the screen, so they can be tested in Node.

    js/ml/         decision tree (CART, Gini), k-nearest neighbours, k-means, metrics, seeded split
    js/core/       data.js (CSV loading and validation), experiment.js (prepare → train → test),
                   mission.js (progress rules, run log, evidence checks), store.js (saved profiles)
    js/content/    levels, missions, demonstrations, discoveries, teacher notes (all plain data)
    js/stations/   one file per room
    js/world/      the facility map and walking
    js/ui/         art drawn from data, tree and chart drawing, demos, tutorial coach
    js/main.js     app shell, room unlocking, tutorial flow
    datasets/      CSV files and dataset-manifest.json

### Adding a mission

1. Add `datasets/<id>.csv`. Small sets use a `pool` column (`box`, `crate`, `test`, `sealed`).
   Large sets leave it out and set `auto: { sealed: 0.2 }` on the mission.
2. Add the dataset to `datasets/dataset-manifest.json`.
3. Add the mission to `js/content/missions.js` and its notes to `js/content/teacher.js`.
4. Run `npm test`: it checks the data, test-set isolation and that the goal is reachable.

## What changed from the previous version

- The single-page dashboard (`src/app.js`) is replaced.
- The decision tree and k-means are kept and moved into `js/ml/`. The tree now also splits on categories.
- **The fruit data is new.** It describes colour, shape and size (what Years 1–2 can see) instead of
  size, sweetness and weight scores.
- `iris.csv` is unchanged.

## Integrity

- Test and sealed rows are never passed to training. A test enforces this, even if saved progress names them.
- Deliberate recording errors (wrong labels, gaps, outliers) are added only to training copies.
- Missing values and k-NN scaling use training statistics only.
- Scores, trees, neighbours and clusters are computed, never scripted. An improvement can make things worse.
- Clustering never reads labels.

## Testing done

- `npm test`: 11 tests (data loading, split isolation, reachable goals, feature effects, a full mission,
  evidence checks, overfitting, missing values, category splits, k-means).
- Scripted play-throughs in desktop Chrome of all three levels, including the walking tour and every mission
  to its report, with no JavaScript errors. Junior was repeated after the final layout changes; Researcher and
  Senior were not (later changes to them are a layout fix, tree size, one hint and two animal pictures).
  The script used the answers, so it shows the game works, not that it is the right difficulty.
- Checked by hand or screenshot: drag and drop (synthetic events), keyboard walking, a 500px-wide window,
  the report's print styling, resuming saved progress, the teacher page, serving from a sub-folder.

## Limitations

- Not tried with children or teachers. Difficulty and lesson timings are estimates.
- Not tested in Safari, Firefox, Edge or on real touch screens. Tap-then-tap works wherever dragging does not.
- Read aloud (🔊) uses the browser's speech voice; it was not listened to.
- Progress is stored per browser. There is no class account or teacher dashboard; print reports to keep them.
- Recycling, seed and sensor data are **simulated**. Animal cards are hand-written. See `datasets/README.md`.
- Some sets are small (6–12 test items), so one mistake moves accuracy a lot.
- Senior discovery shows the training rows of the 25% split. Choosing another split can move a row already
  seen into the test set.
- Animal pictures are emoji, so they differ between computers, and a few are stand-ins
  (ostrich, emu, dragonfly, platypus).
- Music and sound effects are not included.
