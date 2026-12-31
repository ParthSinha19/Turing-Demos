# Robot Detective redesign: design

Date: 2026-12-31. Source: the "Robot Detective — Complete Curriculum Redesign" brief. Where this document is silent, the brief applies.

## Intent

Turn Robot Detective from a dashboard with six text briefs into a 3D detective adventure where children in Years 3–8 learn how machine learning works by collecting evidence, training a robot and investigating its mistakes. It should feel like a polished educational game, carry Turing Education's identity, and run on school laptops and tablets.

## Goals

- A landing page, headquarters, six distinct worlds and four integrated labs.
- Every prediction can be judged right or wrong, so mistakes teach something.
- A child can follow it without an adult. A teacher can see what is being taught.

## Non-goals

- No backend, accounts, external AI calls or personal data.
- No separate apps per age group.
- No studio-made 3D models. Art is built in code: stylised low-poly shapes, lighting and animation.

## Anti-goals

- Worksheets with a 3D background.
- Worlds that repeat one activity with a new skin.
- A helper that gives away answers.
- Anything copied from Google Interland.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Grow the React app, 3D with React Three Fiber | Missions, labs and scene share state directly. Needs care on weak devices. |
| B | React interface, plain Three.js worlds | Tighter performance control. Scene-to-game wiring is hand-written six times. |
| C | Illustrated 2.5D | Fastest on devices. Gives up the explorable 3D world in the brief. |

## Decided with the product owner

- Approach A.
- **Hidden family rules.** Creatures belong to families defined by visible features. Children collect and label them, and the game knows the right answer. Free-form categories remain available as a sandbox.

Everything below is the builder's proposal.

## Constraints

- Source stays in `robot-detective-src/`. The build is written to `robot-detective/`, served at `/Turing-Demos/robot-detective/`.
- React 18, so `@react-three/fiber` major version 8. TypeScript, Vite, Vitest.
- Fonts (Lexend, Atkinson) and the logo are bundled locally. No third-party requests.

## What is kept, changed, replaced

- **Kept:** decision tree, 3-nearest-neighbour, evaluation and confusion matrix, the eight features, stale-model rule (editing data requires retraining), SVG creature drawings and creator.
- **Changed:** reference labels now come from family rules, not list position. Test creatures are generated per mission and never offered as training data.
- **Replaced:** `App.tsx` and `styles.css`, split into focused modules.

## Learning model

- Each mission defines its families, a `familyOf(features)` rule, a pool of creatures to discover and a held-out test set. All are deterministic.
- Features that are not in the rule vary, so the robot can latch onto the wrong clue. That is a lesson, and more varied examples fix it.
- The decision tree is the default because it can say which clue it used. Years 7–8 and the Unknown Islands can compare it with nearest neighbour.
- Tests prove that each mission can be passed and that its intended failure really happens with the real classifiers.

| Mission | Family rule | What goes wrong | What the child does |
|---|---|---|---|
| 1 Detective Academy | One feature (horns) | Nothing to learn from yet; a mislabel | Collect, label, train, test, correct |
| 2 Forest of Lookalikes | Two features; body colour is a decoy | Robot follows colour | Scan, choose which features the robot may use |
| 3 Forgotten Laboratory | Two or three families | One family is badly under-represented | Recover records, balance, compare before and after |
| 4 Crystal Caves | Same rule style | Some records carry wrong or contradictory labels | Weigh evidence, repair records |
| 5 Unknown Islands | Rule holds across unseen colours and bodies | Narrow training fails on new creatures | Predict, explore, widen the data |
| 6 Final Investigation | New two-feature rule | Nothing is scripted | Choose data, train, test, explain the findings |

## Experience

**Flow:** branded loading screen → landing page → age band (first visit) → headquarters → world.

**Landing page:** full-screen 3D detective scene with the robot companion, story intro, Start or Continue Investigation, the six worlds, learning outcomes, how to play, Turing Education signature.

**Headquarters:** a walkable hub with six world gateways (locked, open, complete), the case board, four lab stations, journal and settings.

**Movement:** click or tap to move, plus WASD and arrow keys. Every 3D interaction also has a button or list equivalent, and a flat "map view" serves devices without WebGL.

**Labs:** Creature Lab, Training Lab, Test Station and Field Notes open as panels over the current world. Each has a mission dataset and a sandbox dataset (own categories, no right/wrong scoring).

**Progression:** finishing a world unlocks the next. Evidence, collection, labels, models, journal and achievements persist. Finished worlds can be replayed.

**Helper Bot:** lines are data keyed by place, event and age band (for example "trained on one family only"). It offers a nudge first, then a stronger hint, never the answer. It can explain the last prediction from the tree path or neighbours.

**Tutorial:** in Detective Academy, step by step with highlighted targets. It shows wrong moves (testing before training, one example, a wrong label, testing on a training creature) and why they fail. Replayable and skippable after first completion.

**Teacher Notes:** a visually separate mode opened from settings, following the current location. Covers every item in section 8 of the brief, plus the helper lines and concepts for that mission. It is kept out of pupils' way by a press-and-hold, which is not security.

**Age bands** (changeable in settings):

| | Years 3–4 | Years 5–6 | Years 7–8 |
|---|---|---|---|
| Text | Short, visual | Fuller | Technical terms |
| Hints | Offered unprompted | On request, plus after repeated errors | On request |
| Labs | Basic actions | Adds dataset comparison | Adds feature selection, algorithm choice, confusion matrix |

## Architecture

```text
src/
  app/        screens and routing
  missions/   one data file and rule per mission
  learning/   creatures, families, classifiers, evaluation (no React, no 3D)
  world/      3D scenes, movement, companion, quality presets
  labs/       the four lab panels
  helper/     helper lines and selection logic
  teacher/    notes and teacher view
  tutorial/   step engine and scripts
  save/       versioned local storage
  brand/      logo, signature, tokens
```

The interface between parts is the game state (dataset, model, mission progress) and a small set of events (collected, labelled, trained, predicted). The 3D scene, helper and tutorial react to those and hold no learning logic.

**Save:** new key `robot-detective-v2`. Old `v1` data is left untouched; only custom creatures are imported, because old labels have no meaning under family rules. If storage fails or is corrupt, the game still runs and says progress is not being saved.

## Performance and accessibility

- Low, medium and high settings, with a sensible one chosen automatically. Target: at least 30 frames per second on low on a basic school laptop.
- 3D code loads after the landing text appears. Capped pixel ratio, instanced scenery, rendering paused behind lab panels, no post-processing on low.
- Keyboard and touch throughout, visible focus, reduced motion respected, information never by colour alone, tablet and desktop layouts.

## Stages

**A, first deliverable (reviewed before going further):** landing page, headquarters, movement, companion, Detective Academy with its tutorial, working Creature Lab, Training Lab and Test Station, first Field Notes, branding, Helper Bot and Teacher Notes for headquarters and Academy, all three age bands for that content, quality settings, saving. Other worlds appear locked.

**B:** the other five worlds, their mechanics, full progression.

**C:** remaining helper and teacher content, accessibility and performance pass, full pupil and teacher review.

Each stage gets its own implementation plan.

## Verification

- Unit tests: family rules, mission winnability, classifiers, saving and reload.
- In a browser: play Academy end to end by mouse and by keyboard, reload mid-mission, check tablet size and low quality, check the console.
- Performance on a real school device cannot be checked from here and needs a person.
