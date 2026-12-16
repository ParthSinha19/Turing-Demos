# UI Refresh Notes

## Design goal

Make the Tic-Tac-Toe Bot Studio feel like a creative coding club for UK Years
3–6: friendly and colourful, but clear enough for children to use independently
and mature enough not to feel like a preschool game.

## Palette

- Page canvas: warm ivory and pale mint.
- Primary: deep teal for navigation, main actions and selected states.
- X mark: coral.
- O mark: clear sky blue.
- Highlights: warm yellow/gold.
- Content surfaces: white cards with subtle green-grey borders and soft shadows.

## Main changes

- Replaced the dark purple background with a light, layered canvas.
- Rebuilt the application header with a Bot Builders identity, clearer navigation
  labels and a compact sound control.
- Reworked the home screen around a prominent build action, board illustration,
  Byte mascot sticker, three activity cards and a learning-path banner.
- Replaced emoji-led workshop mode navigation with three descriptive choices:
  Guided build, Build with blocks and Write code.
- Refreshed game board cells, match framing, status banners and X/O colours.
- Applied consistent styling to Arena controls, result cards and curriculum
  year tabs, lesson cards, assessments and mini boards.
- Updated Byte's palette and isolated its internal screen element from the
  page-level screen layout styles.
- Added responsive layouts, visible focus states and reduced-motion support.

## Behaviour preservation

The refresh reuses the existing screens and keeps engine calls, bot creation,
saving/versioning, simulations, lesson assessment, puzzle logic, sounds and
Programmer Mode sandbox execution intact. No new UI dependencies were added.

## Verification

- Node automated regression suite: 30/30 passed.
- JS/JSX source parsing: 34 files, 0 syntax errors.
- Full Vite build and in-browser visual check: not performed because project
  dependencies are not installed in this execution environment. Run `npm ci`,
  `npm run build`, then `npm run dev` before deployment.
