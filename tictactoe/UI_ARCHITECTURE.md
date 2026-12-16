# UI_ARCHITECTURE.md

## Overview

Tic-Tac-Toe Bot Studio is a React 18 + Vite single-page application built on
Agent 1's game and bot engine. Agent 1's engine is the source of truth for game
state, legal moves, strategy evaluation, bot serialization, storage and
simulation. The UI does not implement a second set of game rules.

## Stack and structure

- React 18 and Vite 5.
- Plain CSS with shared design tokens and responsive layouts.
- No backend or account service. Bots and curriculum progress are stored in
  browser `localStorage`, with in-memory bot storage as a fallback when browser
  storage is unavailable.
- Programmer Mode validates and executes user-authored JavaScript in a
  short-lived Web Worker.

```text
src/
  engine/                 Agent 1 engine, maintained as the source of truth
    core/                 Game state, match controller, random utilities
    bots/                 Assisted, Bare-Bones, Programmer and baseline bots
    evaluation/           Batch simulation and comparison
    storage/              Bot store and localStorage adapter
  curriculum/years3to6.js  Twelve Years 3–6 lessons and practice puzzles
  sandbox/                 Short-lived worker sandbox for Programmer Mode
  store/AppContext.jsx     Bot library, mission progress, notifications
  store/versioning.js      Per-name/per-mode bot version numbering
  hooks/useMatch.js        Human/bot turn orchestration over match controller
  components/              Board, mascot and celebration components
  styles/                  Shared theme plus board, mascot, curriculum and home styles
  screens/
    Welcome.jsx
    Workshop.jsx
    Play.jsx                Human-v-human, human-v-bot and bot-v-bot
    Comparison.jsx          Head-to-head, baseline and version comparisons
    Missions.jsx            Year-group lessons, puzzle activities and checks
    workshop/               Assisted, Bare-Bones and Programmer editors
```

## Engine integration

The Agent 1 engine is copied into `src/engine/` without changing its source
files. The UI calls the engine's exported factories, match controller,
validation functions, evaluation functions and storage interfaces.

All three creation modes save bots through the same `createBotStore` API.
The app uses the engine's `createLocalStorageAdapter` with the engine's
configured key prefix. When storage access is blocked, it falls back to the
engine's memory adapter. Curriculum progress is persisted separately.

The Play screen configures players as humans or bots and drives turns through
`createMatchController`. The hook automatically advances bot turns and stops
stale asynchronous turns when a new match begins. Arena calculations use
`simulateBatch`, `evaluateAgainstBaselines` and `compareBotVersions`; these are
rule-based simulations, not machine-learning training.

## Curriculum

The course contains twelve lessons, three per UK Year 3, 4, 5 and 6. Lessons
include an objective, explanation, activity, short assessment and a link to a
relevant Play or Workshop activity. Two lessons include interactive board
puzzles checked against engine move-analysis helpers. Lessons are accessible
without prerequisites; completion is recorded after the assessment and any
associated puzzle have been passed.

## Programmer Mode security boundary

Raw student code is not executed in the React page. Each validation or move
request creates a dedicated Blob Worker, waits for its ready signal, executes
within a bounded time window, and terminates the worker on completion or
timeout. The app applies a Content Security Policy that restricts worker
network connections and limits worker creation to same-origin and Blob
sources. The worker also disables common network and persistence APIs.

This is defence in depth for a browser-based educational activity, not a
claim of protection against browser vulnerabilities or a substitute for an
OS-level sandbox. The deployed browser's CSP and Worker behaviour should be
verified in the target school environment.

## Responsive and interaction design

The board, forms, curriculum cards and Arena controls use responsive CSS.
The mascot is keyboard-operable and cycles through contextual hints when
activated. Reduced-motion support should be maintained when changing animation
styles.

## Visual system refresh

The refreshed interface uses an airy ivory/mint canvas, deep teal navigation
and primary actions, coral X marks, blue O marks and warm yellow highlights.
The design aims to feel energetic and welcoming without relying on a dark,
arcade-style background or overly saturated panels. `theme.css` defines the
shared tokens, navigation, controls and cards; `welcome.css` styles the home
experience; `board.css`, `mascot.css` and `curriculum.css` keep their focused
visual components consistent with the shared palette.

The home screen is organised around a direct build action, a custom board
illustration and three activity destinations. Workshop modes use descriptive
labels, and game/Arena/curriculum controls use consistent light surfaces,
clear selected states and responsive stacking. The mascot's internal display
uses a dedicated `byte-screen` class so it does not inherit the page-level
`.screen` layout rules.
