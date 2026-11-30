# Penguin Sorting Academy

A 3D educational game for UK Years 3-6. An Admiral penguin guides children through six machines
(Linear Search, Selection, Bubble, Insertion, Merge and Quick Sort). Every mission starts with a
briefing, one narrated demonstration, then the child's own turn. Each machine ends with Blockly
programming missions.

## Run it
No build step. Serve the folder with any static server and open `index.html`:

    python3 -m http.server 8080      # then visit http://localhost:8080
    # or: npx serve .

It also works when deployed to GitHub Pages as-is. Three.js and Blockly are vendored in `vendor/`
(Three.js r128, Blockly 13.5.0), so the game runs offline. Only the Google Fonts stylesheet is online;
without it the game falls back to system fonts.

## Folder map
    index.html            page shell and all screens
    css/styles.css        all styling
    js/api.js             frontend/backend integration seam (see HANDOVER.md)
    js/state.js           global state
    js/data.js            ALL CONTENT: algorithms, techniques, cheat sheets, every mission
    js/ui.js              screens, Admiral pop-ups, progression rules
    js/level3d.js         3D level scene (penguins, belt, machine pointer)
    js/missions.js        briefing, demo, tutorial missions, guided step engine
    js/workshop.js        Blockly workshop: custom blocks, interpreter, run controls
    js/compare.js         final "compare the machines" screen
    js/admiral.js         Admiral designer and appearance
    js/world.js           OPEN WORLD: separate, self-contained 3D station and walking Admiral
    js/main.js            boot
    vendor/               Three.js and Blockly
    HANDOVER.md           full handover and integration contract

## Controls
World: arrow keys or WASD, or tap the ground; tap a building to walk to its door.
Missions: tap penguins. Programming: drag blocks, then Run / Pause / Step / Reset.
