# Known Issues and Release Blockers

## Must verify before classroom release

1. **Separate Agent 1 package was not supplied.** The only available UI source was `chess-bot-creator.html` plus its UI handover/architecture documents inside the Agent 2 archive. There was no independent Agent 1 frontend archive to compare or merge.
2. **Real chess rules were not exercised here.** The runtime uses chess.js 0.13.4 from cdnjs. The Node real-engine suite was skipped because the dependency was not installed, and external host resolution was unavailable in this environment. Run the included `tests/real-chess-integration.js` through `npm test` after installing the dependency. It covers castling, en passant, promotion, checkmate, stalemate and draw cases.
3. **Full browser workflows were not run.** Chromium navigation was blocked by the environment policy. The HTML and script graph pass static checks, but the following still need live browser QA: click-to-move, promotion UI, undo/replay, all bot modes, save/load, training, tournament replay, mission demonstrations, assessment gating and responsive states.
4. **Programmer Mode requires a live Docker runner.** Docker was unavailable. The Python unit tests use a fake Docker CLI for command-shape testing; they do not replace a real service test. Run the service with the pinned/approved image, execute all six challenge templates through the HTTP endpoint and test timeout/error handling before classroom use.
5. **School-device performance has not been measured.** Minimax is bounded by depth/node/time limits, but typical school laptop and tablet performance must still be checked.

## Deployment and product limitations

- **CDN dependency:** `chess-bot-creator.html` loads chess.js 0.13.4 from cdnjs. Classroom deployments without internet access need an administrator-hosted local copy and a changed script source.
- **Python service is separate:** static GitHub Pages cannot execute Python alone. The service defaults to loopback and should not be exposed publicly without authentication, HTTPS, strict origin configuration, image digest pinning, concurrency controls and monitoring.
- **Local-only persistence:** bots and mission progress are stored in browser localStorage. There are no accounts, cloud saves, teacher dashboards, recovery or cross-device sync.
- **Visual style:** the app keeps the original 2D board and Unicode piece glyphs with CSS/emoji mascot styling. It is not a 3D chess environment and does not include custom illustrated mascot assets.
- **Bot strength:** Strategic and Minimax are teaching opponents with bounded search, not competitive chess engines. Training runs compare the configured bots; they do not automatically train a model.
- **Attack safety is heuristic:** the backend's `is_safe`/attack-map analysis is teaching-oriented and is not a complete exchange evaluator. Pinned pieces may be counted conservatively as attackers.
- **Bare-Bones editor is a guided rule builder, not a full freeform Blockly canvas.** Pupils can add validated IF/AND/OR/NOT rules with THEN/ELSE strategies, priority and bounded REPEAT, alongside draggable strategy chips. Nested arbitrary block graphs are not exposed as an unrestricted drag-and-drop canvas.
- **Assessment model is short-form:** mission checks use one multiple-choice item per mission, plus practical evidence. The teacher should supplement this with observation and pupil explanations for mastery assessment.

## Next verification sequence

1. Install dependencies and confirm `npm test` runs the real chess.js suite without the skip line.
2. Open the app through an HTTP server in a normal Chrome/Firefox/Safari desktop environment; test all workflows and record console/network errors.
3. Start the Docker runner and pass a real Programmer Mode test with a legal Python move; test invalid output and timeout.
4. Test keyboard, touch, screen-reader and narrow-screen behaviour with children/teachers.
5. Benchmark on a representative school laptop and document target browser/version support.


## UI refresh notes

- The 3D board needs WebGL; without it the flat board is used automatically.
- Browser testing was done in headless Chrome (software WebGL) on desktop and a 390px-wide mobile viewport. Please also check on real classroom devices (Chromebooks, iPads).
- Sound effects are generated with the Web Audio API and can be muted from the dock.
