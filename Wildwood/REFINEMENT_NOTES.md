# Wild Detectives — Refinement Pass Notes

This pass refined the existing game rather than rebuilding it. Everything below
was verified with `bun run typecheck`, `bun run lint`, `bun run test` (7/7
passing) and `bun run build` (client + SSR + Nitro all succeed).

## 1. Opening screen (previously missing — the game dropped straight into the
   3D sanctuary)

- New `src/components/Intro.tsx`: a full-screen storybook title sequence with
  layered parallax hills/trees, drifting fireflies, a sun glow, Oliver's
  introduction to the mystery, a "Begin/Continue Investigation" button, a
  procedural ambient-sound toggle (Web Audio oscillators — no external audio
  files, so it works fully offline), and a fade transition into the game.
  Keyboard (Enter/Space) and screen-reader friendly (`role="dialog"`).
- `useGameStore.ts`: added a `"intro"` scene kind as the default. The `scene`
  field is now excluded from persistence (`partialize`), so every fresh page
  load shows the introduction again, while progress (badges, discovered
  animals, completed investigations) still saves as before.
- Returning players see "Continue the Investigation" with a short progress
  recap instead of being forced through onboarding again.

## 2. NPC interactions

- **Oliver** (`src/characters/Oliver.tsx`): dialogue is now contextual to the
  player's progress (new player / mid-investigation / scanner trained /
  mystery solved), with a short "notice" head-snap + wing-flutter animation
  the moment the player approaches. Clicking him opens three dialogue chips —
  *What's the mystery?*, *Any tips?* (dynamically points at the next unsolved
  investigation), *Tell me about yourself* — instead of one static line.
- **Animals** (`src/game/interactions/InteractableAnimal.tsx`): animals now
  give a small approach "bounce" reaction, and their inspect card offers a
  choice between their existing fun fact and a new **clue** generated from
  their own data fields (covering, diet, movement, footprint) that explicitly
  feeds into the Forest Footprints investigation — so animals contribute
  real information rather than only flavour text.
- New `src/data/activityMeta.ts` centralises every investigation's title/icon
  (previously duplicated inline in `World.tsx`) so Oliver's hints, the world
  stations, and future UI never drift out of sync.

## 3. Subgame redesign

Converted the weakest "click one of four buttons" subgames into genuine
drag-and-drop interactions, using a new shared `usePickPlace` hook
(`src/hooks/usePickPlace.ts`) that supports **both** native HTML5 drag (mouse)
and tap-to-pick-up/tap-to-place (touch), so nothing is mouse-only:

- **The Animal Parade** — drag the correct animal into the blank parade slot.
- **Spot the Similarity** — sort animals into a "matches the rule" den vs. a
  "doesn't match" basket.
- **The Unusual Visitor** — drag feature chips into "Same"/"Different"
  columns instead of per-row buttons.
- **Forest Footprints** — drag the footprint evidence card onto the animal
  you suspect, with later rounds mixing in same-shape decoys so toe-count
  alone isn't enough.

Added progressive difficulty (round counters, harder decoy pools in later
rounds) to Forest Footprints, Spot the Similarity, Missing Animal, and Hidden
Pattern. All nine subgames now share: a short "Objective" blurb
(`ActivityIntro`), a round-progress pill where relevant (`RoundPill`), and a
completion flourish (`CompletionBurst`).

The Mystery Animal deduction board, Wildlife Scanner (KNN classifier
trainer), and Restore Mission finale were already strong, interactive, and
educationally sound — they were left structurally intact and only given the
same consistent intro/completion treatment as the rest.

## 4. Progression polish

- `useGameStore.ts`: every subgame now awards its **own** flavourful badge on
  first completion (e.g. "Pattern Spotter", "Footprint Tracker") via a
  centralised `ACTIVITY_BADGES` map in `completeActivity`, not just the final
  "Wildlife Detective" badge — so the Journal fills up with progress markers
  throughout the whole playthrough, not only at the very end.

## What was intentionally left alone

- The 3D world, terrain, biomes, animal models, and movement/camera controls
  were already well-built and were not touched beyond the title/icon
  de-duplication in `World.tsx`.
- No backend was introduced; everything (including the ambient sound) runs
  client-side with no external asset fetches, preserving static-hosting
  compatibility.
