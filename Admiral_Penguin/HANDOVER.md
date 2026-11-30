# HANDOVER: Penguin Sorting Academy (frontend)

## 1. Completed features
- Intro screen, Admiral Waddles guide (customisable), pop-up briefing at the start of every mission and a
  completion pop-up listing the techniques used.
- Open-world 3D research station (`js/world.js`, separate file): walkable Admiral, one building per algorithm,
  mission lists, lock/unlock, "Mastered" label. Falls back to a plain list if WebGL is unavailable.
- Admiral designer: name, hat style and colour, scarf colour, glasses, medal. Applied to the 3D Admiral and the 2D pop-ups.
- 25 missions across 6 algorithms: 13 tutorial missions (search, manual swap, guided "tap the right penguin") and
  12 Blockly programming missions (a guided and an independent one per algorithm).
- Every mission: briefing, one narrated demo (skippable), then the child's turn. Technique badges are always visible.
- Blockly workshop: 9 custom penguin blocks, mission panel (goal, objective, hints, runs), Run / Pause / Resume / Step /
  Reset, three speeds, block highlighting while running, variable watch, loop-round counter, error messages that select
  the faulty block, a 6000-step safety cap, per-algorithm machine pointer in the simulation (robot, crane, arrow,
  clipboard, chutes, flag).
- Functions with parameters and recursion (needed for independent Merge Sort and Quick Sort). Inside a function every
  assignment is local to that call.
- Progression: missions unlock in order inside an algorithm. The next ALGORITHM opens once the previous algorithm's
  guided programming mission is done (not every level is required). MASTERY = the independent programming mission done.
- Final "Compare the machines" screen: all five sorts on one random colony with comparisons and swaps.
- Reduced-motion support, keyboard access to penguins (hidden buttons), responsive layouts.

## 2. Verification performed
- Interpreter tested against real Blockly 13.5 blocks: bubble, selection, insertion, linear search, merge (guided),
  partition, recursive merge sort and recursive quick sort, repeated on random colonies.
- A scripted jsdom run (WebGL stubbed) completed all 25 missions end to end: briefing, demo, play/solve, completion,
  progress saved. It also checked unlock rules and the comparison screen.
- NOT verified: real rendering in a browser. Nobody has looked at the 3D visuals, Blockly's on-screen drag behaviour
  or touch input on this build. Do a manual pass first (see section 7).

## 3. Project structure and responsibilities
See README.md folder map. Script order in `index.html` matters (classic scripts sharing globals):
api, state, data, ui, level3d, missions, workshop, compare, admiral, world, main.
To add a mission: add an entry to `LV` in `js/data.js` (tutorial missions use `kind` "search", "sort" or "guided";
programming missions use `PG({...})` with `tb` toolbox, `hints`, `vars`). Keep missions of one algorithm contiguous.

## 4. Data structures
- Mission: `{id, a (algorithm index 0-5), t (title), kind, n (penguins), tech[], st (cheat-sheet key), nm, b (briefing)}`;
  programming adds `{lvl:"g"|"i", init:"search|sort|merge|part", dk, ga, goal, obj, hints[], tb, vars[]}`.
- Progress: `{ "<missionId>": 1 }`.
- Admiral: `{hat, hs:"cap|top|none", sc, gl:0|1, md:0|1, nm}`.
- Guided step: `{t (technique key), say, hi[] (penguin ids), ask (id to tap), sw:[i,j], mv:[from,to]}`.

## 5. Integration contract (frontend <-> backend)
All outside communication goes through `PSA_API` in `js/api.js`. Default is localStorage. A backend replaces:
- `loadProgress() -> {missionId:1}` and `saveProgress(done)` (called on every completion)
- `loadAdmiral() -> config` and `saveAdmiral(cfg)`
- `emit(name, payload)`; the default dispatches `window` CustomEvents named `psa:<name>`.

Events emitted by the frontend: `mission_started {id}`, `mission_completed {id}`, `program_run {id, blocks}`,
`program_result {id, ok, steps, loops}`, `program_error {id, message}`, `admiral_saved {config}`.
Events consumed: none yet.

Proposed (not built) server-side validation: POST `/validate` with `{missionId, colony, program}` where `program` is
`Blockly.serialization.workspaces.save(ws)`; response `{ok, message, metrics:{steps, loops, comparisons, swaps}}`.
Today validation is client-side in `progCheck()` (`js/workshop.js`). No backend contract has been changed.

## 6. Blockly blocks (names the backend will see in saved programs)
`psa_count`, `psa_target`, `psa_mid`, `psa_height`, `psa_look`, `psa_swap`, `psa_move`, `psa_found`, `psa_notfound`,
plus standard Blockly loops, logic, math, variables and procedures. The interpreter is `ex` / `ev` in `js/workshop.js`
and yields once per block, which is what keeps highlighting and the simulation in step.

## 7. Outstanding tasks
- Manual QA in real browsers and on school laptops and tablets (3D performance, Blockly touch dragging, text sizes).
- Levels per algorithm: 4-5 each. The brief asks for 5-10. Optional challenges (debugging, larger datasets,
  optimisation) are not built; the scene is sized for at most 7 penguins.
- Blockly starter workspaces for guided missions (currently guided = restricted toolbox + progressive hints).
- Backend: persistence, accounts, server validation, algorithm execution event stream, analytics, teacher dashboard.
- Accessibility pass: screen-reader labels for the 3D world, Blockly keyboard navigation, colour-contrast audit.
- Sound, a proper walk animation for the Admiral, and richer machine animations (the crane and others are simple pointers).
- Convert to a bundled React/Vite project if the team wants one; the modules are already separated by responsibility.

## 8. Known issues and limits
- In a locked building the mission list opens with every mission greyed out; it only explains how to unlock.
- The Admiral's walk is a simple wobble.
- Blockly's "create function" dialog is hard for younger children; independent Merge and Quick Sort are Year 6 level.
- Google Fonts needs internet; offline falls back to system fonts.
- Progress is per browser until a backend is attached.

## 9. Integrating a backend
1. Implement the four persistence functions and `emit` in `js/api.js` (async is fine if you load progress before
   loading `js/state.js`, because `DONE` is read once at start).
2. Keep `DONE` as the single progress object; call `save()` after changes (already done in `win()`).
3. If validation moves server-side, replace `progCheck()` and keep `win()` as the success path.
4. Add new missions only in `js/data.js`.
