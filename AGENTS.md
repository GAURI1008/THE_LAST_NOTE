# Last Note — Project Rules

## Architecture Pattern (project.md §9)
- Flow: **UI calls engine -> engine updates state -> engine returns -> UI re-renders from state**.
- Never let UI code (`ui.js`, `hub.js`, `main.js`) mutate `state` directly.
- `js/engine.js` owns all rules and state changes and **must not touch the DOM**.
- `js/notes.js` handles note input, counter, and `corruptNote` without touching other state.
- `js/storage.js` handles save/load with `try/catch` error handling and no game rules.
- `index.html` holds only `<div id="app">`, fonts, Tailwind, and the module script (no story text).

## Coding Conventions (project.md §13)
- Use ES modules, `const` / `let` only, and no globals except in `main.js`.
- Write small pure functions with names that read like sentences (e.g., `unspentCount`, `latestNoteCorrupted`).
- No inline event handlers; attach listeners in `ui.js` / `main.js`.
- Escape any player-entered text before inserting into HTML (notes are user input); prefer `textContent` over `innerHTML`.
- Comment the **why**, not the what.
- Commit after every phase with a clear message (e.g., `Phase 4: note system with corruption`).

## Configuration & Data Separation
- **All tunable numbers** (`SETTINGS`, `NOTE_MAX_CHARS`, `KEEP_THRESHOLD`, `MAX_LOOPS`, `SAVE_KEY`, `SECRET_WORD`, `SECRET_MIN_NOTES`) live in `js/config.js` (no logic in `config.js`).
- **All story text and card content** live in `js/data/` (no logic in `js/data/*`).

## Note Corruption
- Always match spent-memory keywords using `\b` word boundaries (`new RegExp(\`\\b${word}\\b\`, "gi")`, escaping regex special characters if needed) so partial words like `rain` do not corrupt `train`.
