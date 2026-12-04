# Curriculum integration — Agent 4

Provide `CurriculumPort` with `worlds: WorldConfig[]`, `levels: LevelConfig[]`, and `availability: MissionAvailability[]`. Availability is a frontend-owned projection of authoritative progression, not an unlock evaluator. Each entry supplies `{levelId,status:'available'|'locked'|'completed',nextLevelId?}`.

Mock data has six worlds and three illustrative mission markers per world (18 sample records). First and second markers are available; third is locked by authored mock availability. These are not the 30–45 final curriculum levels, and no educational accuracy or assessment validation is claimed. Journal entries display supplied completed availability; viewing a demo does not award mastery or persist progress.

## Load validation
`validateCurriculum` validates duplicate world/level/node IDs; world/level/edge/start/target references; the six supported environment IDs; nonempty objectives, conditions and engine requirements; hint order and assessment skill mappings. It returns errors for UI/integration diagnostics. Use Agent 2's schema validation on raw external input before this typed validation. Unsupported templates should be surfaced, not silently coerced.

## UI fields
- World title, description, learning themes and order drive destination selection.
- Level title, difficulty and order drive mission markers.
- `mission.objective` provides the compact instruction.
- Graph IDs/positions generate visual mapping; logical y becomes scene z.
- Geometry reference points/measurements create space rings; no frontend trilateration.
- Hints appear in authored order.
- Success message/explanation appear after an engine completion event.
- Assessment evidence is displayed verbatim, not evaluated.

## Limitations
Landmark/obstacle placement overrides and extension activities are preserved in types but not rendered. Templates currently share six example node positions; the generic graph renderer can display supplied graph positions, but composition should be checked for dense actual curriculum graphs. Engine requirements are validated as nonempty, not resolved to real engine capabilities. Final age differentiation, rubric interpretation and unlock requirements remain Agent 1/2/4 responsibilities.
