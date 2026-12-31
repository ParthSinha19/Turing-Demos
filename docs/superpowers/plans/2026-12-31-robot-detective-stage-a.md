# Robot Detective Stage A Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable first deliverable: landing page, 3D headquarters and Detective Academy with its labs, tutorial, Helper Bot, Teacher Notes and saving.

**Architecture:** The existing React app is split into pure learning logic, a game-state reducer, DOM panels and React Three Fiber scenes. The scenes, helper and tutorial only read state and events; all learning logic lives outside them.

**Tech Stack:** React 18, TypeScript, Vite 6, Vitest 3, Testing Library, three, `@react-three/fiber@^8` (v8 pairs with React 18).

**Spec:** `docs/superpowers/specs/2026-12-31-robot-detective-redesign-design.md`, plus the brief it cites.

## Global Constraints

- Work in `robot-detective-src/`. All paths below are relative to it. Build output goes to `../robot-detective`, base `/Turing-Demos/robot-detective/`.
- No backend, accounts, external AI calls, personal data or third-party requests. Fonts and logo are bundled.
- **Do not run `git commit` or `git push`** (blocked in this session). Each task ends with a checkpoint instead. This branch holds other staged work: do not stage, reset or edit anything outside `robot-detective-src/`, `robot-detective/` and `docs/superpowers/`.
- Checkpoint = `npm test && npx tsc -b`, both passing. `npm run build` runs only in Task 13.
- Original art only, built in code. Nothing copied from Google Interland.
- Age bands are `'y34' | 'y56' | 'y78'`. Every pupil-facing teaching string in helper and tutorial has all three.
- Pupil text is British English, no emoji as interface elements.
- Keyboard and touch for everything; visible focus; `prefers-reduced-motion` respected; never colour alone; touch targets at least 44px.
- Brand tokens from the Turing Play page: `--te-blue:#4361EE`, `--play-purple-deep:#32127A`, `--play-purple:#5426B5`, `--play-purple-light:#B78AFF`, `--play-lavender:#F2EDFC`; headings Lexend, body Atkinson.

## Review Focus

1. Corrupt, foreign or unavailable `localStorage`: the game starts, and says progress is not being saved when it cannot write (Task 3).
2. No WebGL or a lost context: the map view appears and the game stays completable (Task 8).
3. Data edited after training: model marked stale, predictions and test results cleared, the case cannot be solved on the old model (Task 3).
4. Same creature labelled twice or buttons double-clicked: one example per creature, the newest label wins (Task 3).
5. Typing W, A, S, D or arrows in a text field or open panel: the robot does not move (Task 8).

## Files

```text
src/learning/   types.ts classifiers.ts evaluation.ts creatures.ts families.ts
src/missions/   types.ts academy.ts index.ts
src/game/       store.ts GameProvider.tsx
src/save/       storage.ts
src/app/        App.tsx Landing.tsx Loading.tsx AgeBandPicker.tsx Settings.tsx Panel.tsx
src/labs/       CreatureLab.tsx TrainingLab.tsx TestStation.tsx FieldNotes.tsx
src/helper/     lines.ts select.ts HelperBot.tsx
src/tutorial/   steps.ts Tutorial.tsx
src/teacher/    notes.ts TeacherView.tsx
src/world/      movement.ts quality.ts WorldCanvas.tsx Companion.tsx Headquarters.tsx Academy.tsx MapView.tsx
src/brand/      tokens.css Signature.tsx turing-brand.js turing-brand.d.ts fonts/ logo.svg
```

`components/CreatureArt.tsx` stays. `ml/` and `data/` move into `learning/`. Old `App.tsx` and `styles.css` are removed in Task 4.

---

### Task 1: Baseline and restructure

**Files:** Move `src/ml/*` and `src/data/creatures.ts` to `src/learning/`; modify `package.json`, `tests/classifiers.test.ts`, `src/App.tsx` (imports only).

- [ ] Run `npm install`, then `npm test`. Record the result; 7 tests in `tests/classifiers.test.ts` are expected to pass. If they do not, stop and report.
- [ ] `npm install three @react-three/fiber@^8` and `npm install -D @types/three`.
- [ ] Move the files, fix imports (including `bench` script path).
- [ ] Checkpoint, and `npm run bench` prints the same table as `docs/benchmark-results.md`.

### Task 2: Families and the Academy mission

**Files:** Create `src/learning/families.ts`, `src/missions/types.ts`, `src/missions/academy.ts`, `src/missions/index.ts`, `tests/academy.test.ts`.

**Produces:**
```ts
type MissionId = 'academy'|'lookalikes'|'laboratory'|'caves'|'islands'|'final'
interface Mission { id:MissionId; number:1|2|3|4|5|6; title:string; blurb:string; outcome:string; available:boolean;
  families:Category[]; familyOf:(f:CreatureFeatures)=>string; pool:Creature[]; testSet:Creature[]; passMark:number; algorithm:Algorithm }
academy: Mission          // families moon|moss|ember (Moonwalkers, Moss Keepers, Ember Crew)
MISSIONS: Array<Pick<Mission,'id'|'number'|'title'|'blurb'|'outcome'|'available'>>  // six, only academy available
```
Rule: `horns` none → `moon`, curved → `moss`, spiky → `ember`. `pool` is 6 per family and `testSet` 3 per family, with identical non-horn feature combinations across the three families, so no other feature carries information. No test creature shares a full feature vector with a pool creature. `passMark` 8, `algorithm` `'tree'`.

- [ ] Write tests:
```ts
expect(score(academy.pool.map(truthExample))).toBe(9)                         // full pool
expect(score(academy.pool.filter(c=>academy.familyOf(c.features)==='moon').map(truthExample))).toBe(3)
expect(sampleRuns(100, 4 /* per family, seeded */).filter(s=>s>=8).length).toBeGreaterThanOrEqual(80)
expect(new Set([...academy.pool,...academy.testSet].map(vector)).size).toBe(27)
expect(MISSIONS.filter(m=>m.available).map(m=>m.id)).toEqual(['academy'])
```
(`score` trains the real tree and runs `evaluate`.)
- [ ] Run `npx vitest run tests/academy.test.ts`: fails on missing module.
- [ ] Implement. If the sampling test fails, adjust the distractor layout, not the threshold.
- [ ] Checkpoint.

### Task 3: Game state and saving

**Files:** Create `src/game/store.ts`, `src/game/GameProvider.tsx`, `src/save/storage.ts`, `tests/store.test.ts`, `tests/storage.test.ts`.

**Consumes:** `academy`, `trainClassifier`, `evaluate`.

**Produces:**
```ts
type AgeBand='y34'|'y56'|'y78'; type Quality='auto'|'low'|'medium'|'high'; type Scope='academy'|'sandbox'
interface Workbench { categories:Category[]; examples:Example[]; datasetVersion:number; algorithm:Algorithm;
  model:SavedModel|null; fairTest:EvaluationResult|null }   // SavedModel = ModelSnapshot without predict
interface GameState { schema:2; ageBand:AgeBand|null; quality:Quality; collected:string[]; custom:Creature[];
  benches:Record<Scope,Workbench>; completed:MissionId[]; notes:Note[]; journal:JournalEntry[];
  achievements:string[]; tutorial:{step:number;done:boolean}; lastEvent:GameEvent|null }
type GameEvent = {seq:number} & ({type:'collected'}|{type:'labelled';correct:boolean|null}|{type:'trained';familiesSeen:number}
  |{type:'predicted';correct:boolean|null;seenInTraining:boolean}|{type:'tested';score:number;total:number}
  |{type:'blocked';reason:'untrained'|'stale'|'empty'}|{type:'solved'})
type Action  // setAgeBand, setQuality, collect, addCreature, label, unlabel, addCategory, setAlgorithm, train,
             // predict, runFairTest, addNote, setTutorial, reset
initialState():GameState; gameReducer(s:GameState,a:Action):GameState
isStale(b:Workbench):boolean; modelOf(b:Workbench):ModelSnapshot|null; predictFor(s:GameState,scope:Scope,c:Creature):Prediction|null
loadGame():{state:GameState;canSave:boolean}; saveGame(s:GameState):boolean   // key 'robot-detective-v2'
useGame():{state:GameState;dispatch:(a:Action)=>void;canSave:boolean}
```
`correct` is `null` in the sandbox. A passing fair test on a non-stale academy model adds `academy` to `completed` and emits `solved`. Test-set creatures cannot be labelled.

- [ ] Write tests, one per behaviour: `label` twice keeps one example with the newest label; `unlabel` then `isStale` is true and `fairTest` is null; `train` with no examples leaves the old model and emits `blocked/empty`; `predict` untrained emits `blocked/untrained`; `runFairTest` when stale emits `blocked/stale` and does not solve; full pool labelled, trained and tested gives `completed` containing `academy`; labelling a test-set creature changes nothing.
- [ ] Storage tests: round trip restores state and a working `modelOf`; `'{broken'`, `'[]'` and `{schema:1}` under the v2 key each give `initialState()`; a throwing `setItem` returns `false` and `loadGame().canSave` is `false`; an existing `robot-detective-v1` entry has its `customCreatures` imported, nothing else, and is left unmodified.
- [ ] Run them (fail), implement, run them (pass), checkpoint.

### Task 4: App shell and brand

**Files:** Create `src/app/{App,Panel,AgeBandPicker}.tsx`, `src/brand/*`, `tests/app.test.tsx`; modify `src/main.tsx`, `index.html`; delete old `src/App.tsx`, `src/styles.css`.

**Produces:** `type Screen='landing'|'hq'|'academy'`; `type PanelId='creature'|'training'|'test'|'notes'|'settings'|'teacher'|null`; `<Panel title onClose>` (modal dialog, Escape closes, focus returns to the opener); `<Signature/>`. Brand script copied unchanged from `../shared/turing-brand.js`; fonts and logo copied from `../assets/`.

- [ ] Test: with no age band, pressing Start shows the three bands; choosing one reaches headquarters; a panel opens and Escape closes it; a "Progress is not being saved" notice shows when `canSave` is false.
- [ ] Fail, implement (plain placeholder screens for later tasks), pass, checkpoint.

### Task 5: Creature Lab and Training Lab

**Files:** Create `src/labs/{CreatureLab,TrainingLab}.tsx`, `tests/labs.test.tsx`. Port behaviour from the old `App.tsx` (read it from `git show HEAD:robot-detective-src/src/App.tsx`).

**Consumes:** `useGame`, `CreatureArt`, `academy`. **Produces:** `<CreatureLab scope/>`, `<TrainingLab scope/>`.

Creature Lab: discovered creatures, feature inspector, creator, label buttons. Training Lab: evidence grouped by family with counts, relabel/remove, sparse and conflict warnings, train, model status. Scope switch "Case evidence / My own categories"; algorithm choice only for `y78`.

- [ ] Test: labelling from the Creature Lab appears in the Training Lab count; Train shows "up to date", relabelling shows "train again"; `y34` has no algorithm control; sandbox accepts a new category and shows no right/wrong marking; `data-tutorial` ids `collect`, `label`, `train` exist.
- [ ] Fail, implement, pass, checkpoint.

### Task 6: Test Station and Field Notes

**Files:** Create `src/labs/{TestStation,FieldNotes}.tsx`; extend `tests/labs.test.tsx`.

**Produces:** `<TestStation scope/>`, `<FieldNotes/>`.

Test Station: "Try one" (pick a discovered or own creature; the robot predicts with its reason; the child answers "right" or "wrong" before the truth is revealed) and "Fair test" (the 9 hidden creatures, each result with truth; confusion matrix for `y78`). Field Notes: discoveries, concepts, vocabulary unlocked by events, child's notes, history, achievements.

- [ ] Test: truth is hidden until the child answers; test creatures are not in the "Try one" list; fair test shows "x of 9"; matrix only for `y78`; a saved note appears after remount.
- [ ] Fail, implement, pass, checkpoint.

### Task 7: Helper Bot

**Files:** Create `src/helper/{lines.ts,select.ts,HelperBot.tsx}`, `tests/helper.test.ts`.

**Produces:**
```ts
type Place='hq'|'academy'|PanelId
interface HelperLine { id:string; place:Place|'any'; when:(s:GameState)=>boolean; concept:string;
  text:Record<AgeBand,string>; hint?:Record<AgeBand,string> }
selectLine(state:GameState,place:Place):HelperLine          // specific beats 'any'; always returns one
explainPrediction(p:Prediction,band:AgeBand,categories:Category[]):string
```
Cover: welcome, collecting, first label, wrong label, one family only, unbalanced, untrained/stale test, testing a training creature, failed fair test (names the clue the robot used), solved with a summary and an optional challenge. "Hint" reveals `hint`; neither level names a creature's family. `y34` opens the bubble unprompted; `y56` also after two failed tests; `y78` on request.

- [ ] Test: each situation above selects its own line id; every line has non-empty text for all three bands; no string in `lines.ts` contains a pool creature name next to a family name; `explainPrediction` mentions `horns` when the tree split on it.
- [ ] Fail, implement, pass, checkpoint.

### Task 8: World engine

**Files:** Create `src/world/{movement.ts,quality.ts,WorldCanvas.tsx,Companion.tsx,MapView.tsx}`, `tests/world.test.ts`.

**Produces:**
```ts
type Vec2={x:number;z:number}; interface Spot { id:string; label:string; position:Vec2; radius:number; locked?:boolean }
step(from:Vec2,to:Vec2,speed:number,dt:number):Vec2; clampToRadius(p:Vec2,r:number):Vec2
spotAt(p:Vec2,spots:Spot[]):Spot|null; keyDirection(e:KeyboardEvent):Vec2|null   // null inside inputs, textareas, selects or dialogs
resolveQuality(q:Quality,d:{cores?:number;memory?:number;coarse:boolean}):'low'|'medium'|'high'
<WorldCanvas spots paused onEnter(id) children/>   // click/tap and WASD/arrows
<MapView spots onEnter/>
```
`auto` gives `low` when memory ≤4 or cores ≤4, `high` when cores ≥8 and memory ≥8 and not coarse, else `medium`. Low: `dpr` 1, no shadows, sparse instanced scenery. Medium: `dpr` up to 1.5. High: up to 2, soft shadows. `paused` sets `frameloop="never"`. Canvas `fallback` and a `webglcontextlost` handler show `MapView`.

- [ ] Test: `step` never overshoots; `clampToRadius`; `spotAt` ignores locked spots; `keyDirection` is null for an input and a dialog target; the three quality outcomes; with WebGL unavailable `WorldCanvas` renders every spot as a button.
- [ ] Fail, implement, pass, checkpoint.

### Task 9: Headquarters and Academy worlds

**Files:** Create `src/world/{Headquarters,Academy}.tsx`; modify `src/app/App.tsx`; extend `tests/app.test.tsx`.

Headquarters: round night-time observatory in brand purples, six distinct gateway silhouettes (locked ones dark with a padlock and "Coming soon"), case-board wall, four lab stations, journal, companion, signature on the floor. Academy: daytime training garden, wandering creatures to scan and collect (3D versions built from the same eight features), lab stations, exit. An on-screen list offers every spot as a button.

**Consumes:** `WorldCanvas`, `academy.pool`, labs, `HelperBot`. Pool creatures start undiscovered; walking to or selecting one dispatches `collect`.

- [ ] Test (map view, jsdom): locked gateways are disabled; Academy → collect a creature → it appears in the Creature Lab; labs open over Academy and Academy stays mounted.
- [ ] Fail, implement, pass, checkpoint.
- [ ] Run `npm run dev` and screenshot both worlds with Chrome DevTools: horns must be readable on the 3D creatures; no console errors.

### Task 10: Loading screen and landing page

**Files:** Create `src/app/{Loading,Landing}.tsx`; modify `App.tsx`.

Full-screen 3D detective-city scene with the companion, title, story intro, Start Investigation (Continue Investigation when saved progress exists), six worlds from `MISSIONS`, learning outcomes, how to play, signature. Text renders first; the scene is `React.lazy`, with a still gradient-free silhouette backdrop until it loads and when there is no WebGL.

- [ ] Test: fresh state shows "Start Investigation"; saved progress shows "Continue Investigation"; six mission titles; the branded loading screen shows the logo.
- [ ] Fail, implement, pass, checkpoint.
- [ ] Screenshot at 1366×768 and 768×1024: title and start button visible without scrolling.

### Task 11: Tutorial

**Files:** Create `src/tutorial/{steps.ts,Tutorial.tsx}`, `tests/tutorial.test.tsx`.

**Produces:** `interface Step { id:string; target:string; text:Record<AgeBand,string>; done:(s:GameState)=>boolean; demo?:{wrong:string;why:string;right:string} }`; `STEPS:Step[]` in the order welcome, collect, label, train, test, mistake, fix, fair test.

The four wrong moves have a `demo` with illustrated cards: testing before training, one family only, a wrong label, testing on a training creature. The highlight never blocks other controls. Skip is offered only once `tutorial.done`; replay is in Settings.

- [ ] Test: step advances when its `done` is true; all four demos exist; a reload resumes the saved step; replay resets to step 0 without clearing evidence; every step is completable from the initial state by its actions in order.
- [ ] Fail, implement, pass, checkpoint.

### Task 12: Teacher Notes and settings

**Files:** Create `src/teacher/{notes.ts,TeacherView.tsx}`, `src/app/Settings.tsx`, `tests/teacher.test.tsx`.

**Produces:** `interface TeacherNote { objectives:string[]; concepts:string[]; vocabulary:{term:string;meaning:string}[]; understand:string[]; activities:string[]; misconceptions:string[]; questions:string[]; differentiation:Record<AgeBand,string>; duration:string; extensions:string[]; assessment:string[] }`; `TEACHER_NOTES:Record<'hq'|'academy',TeacherNote>`.

Teacher view: visibly different (light, document-like), follows the current place, lists the helper lines and their concepts for it. Opened from Settings by holding the button for 2 seconds (pointer, Space or Enter). Settings: age band, quality, reduced motion, replay tutorial, reset with confirmation.

- [ ] Test: every field of both notes is non-empty; a short press does not open, a 2-second hold does (fake timers); in Academy it shows Academy's objectives and helper concepts; reset needs confirming.
- [ ] Fail, implement, pass, checkpoint.

### Task 13: Play-through, build and docs

- [ ] `npm test && npm run build`. Both pass.
- [ ] With `npm run preview` and Chrome DevTools: play Academy from a clean profile following the tutorial, by mouse and again by keyboard; reload mid-mission; check tablet size, low quality, reduced motion, map view, and the console. Fix what fails.
- [ ] Record the initial JavaScript size and frame rate with 4× CPU throttling on low. Target 30fps; report the real figure.
- [ ] Update `README.md` and `docs/verification.md` with only what was actually checked; real school hardware stays listed as untested.
- [ ] Write `docs/stage-a-handover.md`: what is built, how later worlds plug into `Mission`, outstanding issues.
