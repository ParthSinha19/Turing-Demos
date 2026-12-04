# GitHub Actions setup

A CI workflow is included at `.github/workflows/ci.yml`. Push the project to a GitHub repository on `main` or `master`; the workflow also runs for pull requests and can be started manually from the Actions tab.

It installs dependencies, runs engine/curriculum/integration checks, runs frontend tests, and builds the frontend. A green workflow confirms the source passes these checks on GitHub's runner. It does not itself publish a website. Deployment depends on the chosen GitHub hosting target and the app's TanStack Start output/runtime requirements; do not configure GitHub Pages as a static site until the frontend is confirmed to emit a supported static build.

## Adding the original 3D assets

Copy the original, licensed binary files into `frontend/public/assets/models/` using these names:

- `island-trees.glb`
- `village-house.glb`
- `city-building.glb`
- `delivery-truck.glb`

Copy `feedback.ogg` into `frontend/public/assets/audio/`. The model loader will automatically use the original GLBs when present. If they are absent, local low-poly fallback models keep the world usable. The audio file is optional.
