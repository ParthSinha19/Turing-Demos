> **Archive note:** This is the original agent handover/architecture from the input packages. The current integrated implementation and release status are documented in the root `INTEGRATION_REPORT.md`, `TEST_REPORT.md`, `KNOWN_ISSUES.md` and `docs/UI_ARCHITECTURE.md`.

# Agent 2 Handover — Rock-Paper-Scissors UI & Experience

## Delivery summary

A complete, working React/Vite frontend for Agent 1's RPS bot-building
engine: a playful Game Arena, all three bot creation modes (Assisted,
Bare-Bones, Programmer), a Training Lab for simulated practice, a
Leaderboard for tournament comparison, and the full six-mission
curriculum rendered as an interactive checklist. See
`UI_ARCHITECTURE.md` for the technical breakdown.

## What's included

- `src/engine/` — Agent 1's engine, copied in unmodified.
- `src/data/curriculum.json` — Agent 1's curriculum data, unmodified.
- `src/components/` — Welcome screen, Game Arena, Bot Workshop (3 modes),
  Training Lab, Leaderboard, Curriculum Missions, mascot, move icons,
  nav bar, sound controls, result banners.
- `src/context/`, `src/hooks/`, `src/utils/` — shared state, sound, and
  the bot descriptor ↔ live bot adapter layer.
- `UI_ARCHITECTURE.md` — architecture and integration notes.

## Status

- `npm run build` completes cleanly (no errors, no warnings).
- The engine's own API (`GameEngine`, `createAssistedBot`,
  `StrategyBot`, `Simulator`, `ComparisonEngine`) was smoke-tested
  directly in Node to confirm the integration logic (match play,
  simulation, round-robin comparison) behaves as documented before
  wiring it into React.
- I have **not** done a full manual click-through of the running app in
  a browser in this session — the build compiles and the underlying
  engine calls are verified, but UI-level interaction bugs (a missed
  edge case in a specific screen, a layout issue on a very small
  viewport, etc.) have not been hunted for by actually clicking through
  every mode. Budget a manual QA pass before classroom use.

## Known boundary: Programmer Mode sandboxing

Learner code in Programmer Mode runs through a best-effort client-side
sandbox (denylist scan + `new Function` + a soft timing check) rather
than a true isolated Worker, because the engine's match loop calls bot
decisions synchronously and a real Worker sandbox is inherently async.
This is documented in detail, with the recommended hardening path, in
`UI_ARCHITECTURE.md` under "Programmer Mode sandboxing — known boundary."
Flagging this clearly rather than presenting it as production-hardened.

## Suggested next steps

- Manual QA pass across all five screens on an actual school-laptop-class
  device (the brief's performance target).
- Harden Programmer Mode with a Worker-based sandbox + `Atomics` timeout,
  which requires making the match loop (or at least Programmer Mode's
  decision calls) async.
- Add end-to-end browser tests (Playwright/Cypress) covering: playing a
  full match, saving a bot in each of the three modes, running a
  simulation, and running a tournament.
- Consider exporting/importing saved bots as JSON files so children can
  carry a bot between school and home browsers (currently `localStorage`
  only, per-browser).
