# UI overhaul — "toy-box" theme for Years 3–6

The engine, Worker sandbox, curriculum data and tests are unchanged. Everything under `src/components`, `src/styles`, `src/three` and `src/config` was rebuilt.

## Helper bot
The mascot is now **Fizz** (was Pip). Rename it in one place: `src/config/brand.js` (`MASCOT_NAME`). All speech bubbles read from it.

## Design decisions for ages 7–11
- Bright, high-contrast light theme (projects well in classrooms); navy text on white/pastel surfaces.
- 18px base text, 48px+ tap targets, chunky outlined buttons, icons beside every label.
- Short, friendly navigation names: Play, Build, Train, Champions, Missions (bottom dock on phones/tablets).
- Fizz explains each screen in one or two sentences; the Arena shows *why the bot chose its move*.
- Workshop modes are "Levels" with stars; JSON/priority settings are tucked into "Fine-tune this piece".
- Deleting a saved bot needs two taps. Missions are split into tabs (Big idea, Do it, Challenges, Hints, Check it, For teachers) with progressive hints and a year-group selector. All original curriculum content is still shown.
- Keyboard: press 1/2/3 (or R/P/S) in the Arena.

## Three.js
`three` + `@react-three/fiber`, loaded lazily after first paint (separate `three-vendor` chunk). Cel-shaded look (toon material + inverted-hull ink outline), no external models, textures or fonts (CSP-safe).
- `HeroScene` – Fizz waving with orbiting rock/paper/scissors.
- `ArenaStage` – mystery boxes shake, reveal, clash with confetti; winner bounces, loser tumbles; Fizz referees.
- `PodiumScene` – gold/silver/bronze podium for Champions.
- `BackdropScene` – slow drifting toys behind the app.
Every scene has a flat SVG fallback when WebGL is missing or crashes, pauses when off-screen, and caps pixel ratio at 1.5.

## Motion (Emil Kowalski principles)
Custom ease-out curves, UI transitions ≤ 300ms, press feedback on every button, transform/opacity only, no `scale(0)` entrances, staggered list entrances, interruptible CSS transitions, no animation on keyboard shortcuts' effect beyond the game ritual.
**Calm mode** (button in the header; defaults on if the device requests reduced motion) removes the backdrop and continuous animation.

## Fonts
Baloo 2 and Nunito are bundled via `@fontsource` (no CDN calls), so the existing Content Security Policy still holds.
