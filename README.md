 ## THE LAST NOTE

 Some memories are the price of moving forward.

An atmospheric, interactive mystery adventure about **memory, sacrifice, identity, and consequences**.


[Play THE LAST NOTE](https://lastnote-one.vercel.app/) · [Explore the source code](https://github.com/GAURI1008/THE_LAST_NOTE)

## The Story

You wake in a forgotten cave with four doors ahead of you.

Each door leads to a place that feels strangely familiar: a storm-tossed **Ship**, a silent **Hospital**, a forgotten **Library**, and a mysterious **Train**. Every place holds fragments of a life you cannot fully remember.

To move forward, you must investigate, uncover clues, make choices, and decide which memories you are willing to give up.

But forgetting has a cost. As memories disappear, the words, details, and meaning of the world can change. Notes left for your future self may no longer make sense. Clues may look different. And the truth may be harder to recognise.

Every loop ends with an **80-character note**: a small message left for the version of you who comes next.

The question is not only what happened.

**It is what you are willing to remember.**

## Explore the Four Locations

| Location | What awaits |
| --- | --- |
| 🚢 **The Ship** | A storm, a locked cabin, a missing passenger, and clues that do not agree with one another. |
| 🏥 **The Hospital** | A silent ward, redacted records, a familiar voice, and questions about who is waiting for you. |
| 📚 **The Library** | Forgotten records, hidden information, and fragments that connect the places together. |
| 🚆 **The Train** | A strange journey, recurring details, and a route tied to memories you may have lost. |

Each location contains its own story, gates, clues, and discoveries. The locations are connected through the wider mystery.

## Gameplay

THE LAST NOTE combines narrative choices with exploration and puzzle-solving.

- **Explore environments:** Inspect objects and discover information hidden in each location.
- **Examine objects:** Open object-inspection views and perform available interactions to reveal details.
- **Collect clues:** Discover evidence and fragments that are added to the Investigation Journal.
- **Connect evidence:** Use the journal's Case Board to select clues and test connections.
- **Solve gates and puzzles:** Use clues, make attempts, and decide how to proceed.
- **Choose what to sacrifice:** Spend memories when you need to move forward. Each sacrifice can affect how parts of the story are presented.
- **Write a note:** Leave a message of up to 80 characters for your next self.
- **Discover consequences:** Choices, discoveries, and remaining memories can influence later scenes and outcomes.
- **Reach different endings:** Your journey can lead to different conclusions, including a secret ending.

## The Memory Mechanic

Memory is more than a resource in THE LAST NOTE. It is part of the storytelling system.

The game tracks memories that remain and memories that have been spent. Story text can contain memory-dependent details: when a memory is lost, a familiar name or detail may be replaced by a different description. Some object descriptions, clues, fragments, and environmental moods also respond to memory loss.

The notes system adds another layer: words connected to spent memories can become obscured in notes, reflecting the player's changing ability to remember.

**The world does not simply record your choices. It changes with what you forget.**

## Investigation Journal

The journal brings the player's discoveries together. Depending on progress, it includes:

- **Clues** — evidence collected while exploring.
- **Case Board** — select clues and try to connect them.
- **Echoes** — discovered memory fragments and story traces.
- **People** — character-related information.
- **Puzzles** — puzzle discoveries and progress.
- **Notes** — messages written between loops.

The journal is designed to help players revisit information and recognise connections across locations.

## Features

- Four story locations with distinct themes and narrative data.
- Multiple gates and branching choices in each location.
- Interactive object inspection and object-specific actions.
- Clue discovery, memory fragments, and cross-location story references.
- Investigation Journal with clue connections and puzzle tracking.
- Memory-dependent story text and environmental changes.
- An 80-character note-writing mechanic with memory-related corruption.
- Multiple endings and secret-ending conditions.
- Save and load using browser storage, with guarded error handling.
- Atmospheric visual effects, animated transitions, and location ambience.
- Sound effects and audio cues for interactions and story moments.
- Credits screen.
- Keyboard navigation and screen-reader announcements for important events.
- Reduced-motion preference and quick-spend accessibility options.
- Optional debug tools available through the `?debug=1` URL query parameter.

## Controls and Accessibility

- Use the on-screen controls to explore, inspect objects, make choices, and progress.
- Press **J** to open the Investigation Journal.
- Press **Esc** to close an open object inspection or journal.
- Use **1–4** to select available numbered choices or doors where supported.
- Use the **arrow keys** to move between supported choices and hub doors.
- Press **Enter** to continue from a result screen where supported.
- Use **Ctrl + Enter** (Windows/Linux) or **Cmd + Enter** (Mac) while writing a note to seal it.

The game includes a reduced-motion option. Audio is part of the atmosphere, but players can adjust their experience using the in-game controls.

## Built With

THE LAST NOTE is a browser-based project built with:

- **HTML5** for the page structure.
- **CSS3** for layout, themes, responsive styling, and animation.
- **Vanilla JavaScript with ES modules** for gameplay, state, and interactions.
- **SVG** for illustrated scene elements and interface graphics.
- **Browser localStorage** for saving game progress and preferences.
- **Tailwind CSS via CDN** for utility styling.
- **Google Fonts** — Cinzel, Cormorant Garamond, and Caveat.

There is no application framework or bundler required by the current repository structure.

## Run Locally

You can run the game with any local static HTTP server.

### 1. Clone the Repository

```bash
git clone https://github.com/GAURI1008/THE_LAST_NOTE.git
cd THE_LAST_NOTE
```

### 2. Start a Local Server

If Python is installed:

```bash
python3 -m http.server 8000
```

Alternatively, use another static server of your choice.

### 3. Open the Game

Visit:

```text
http://localhost:8000
```

> **Note:** Run the project through a local HTTP server rather than opening `index.html` directly. The game uses JavaScript ES modules, which browsers generally restrict when loaded from a `file://` URL.

## Project Structure

```text
THE_LAST_NOTE/
├── assets/
│   ├── images/
│   │   └── forgotten-cave-bg.jpg
│   └── sounds/
│       ├── cave-ambience.wav
│       ├── ship-ambience.wav
│       ├── hospital-clock.wav
│       ├── library-pages.wav
│       └── ...
├── css/
│   ├── style.css
│   ├── effects.css
│   ├── cave-hub.css
│   └── ship-scene.css
├── js/
│   ├── data/
│   │   ├── ship.js
│   │   ├── hospital.js
│   │   ├── library.js
│   │   ├── train.js
│   │   ├── memories.js
│   │   ├── characters.js
│   │   ├── fragments.js
│   │   └── endings.js
│   ├── effects/
│   │   ├── ashBurst.js
│   │   ├── candlelight.js
│   │   ├── candles.js
│   │   ├── doorAudio.js
│   │   ├── endingPayoffs.js
│   │   ├── holdToSpend.js
│   │   ├── inkBottle.js
│   │   ├── polaroidCards.js
│   │   ├── sealAnimation.js
│   │   └── storyForgets.js
│   ├── scenes/
│   │   └── shipScene.js
│   ├── config.js
│   ├── engine.js
│   ├── hub.js
│   ├── main.js
│   ├── notes.js
│   ├── storage.js
│   ├── text.js
│   └── ui.js
├── tests/
│   ├── exploration.test.mjs
│   ├── notes.test.mjs
│   ├── puzzles.test.mjs
│   ├── phase3.test.mjs
│   ├── phase4-release.test.mjs
│   ├── phase5.test.mjs
│   ├── phase6.test.mjs
│   ├── phase7.test.mjs
│   ├── ship-redesign.test.mjs
│   └── storyForgets.test.mjs
├── AGENTS.md
└── index.html
```

### Architecture Notes

The project follows a simple separation of responsibilities:

- `js/engine.js` owns game state and gameplay rules.
- `js/main.js` coordinates user interactions and rendering.
- `js/ui.js` renders the main screens and interface.
- `js/hub.js` handles hub and door-transition behaviour.
- `js/data/` contains the story and location definitions.
- `js/effects/` contains visual and audio effects.
- `js/storage.js` handles save and load operations.
- `js/notes.js` handles note input and memory-related note corruption.
- `js/scenes/shipScene.js` builds the illustrated Ship environments.
- `tests/` contains automated tests for gameplay systems.

The intended flow is:

```text
Player interaction
       ↓
     main.js
       ↓
    engine.js
       ↓
  Updated game state
       ↓
     UI render
```

The engine is kept separate from DOM rendering so gameplay rules can be tested independently.

## Tests

The repository contains Node.js test files using the built-in `node:test` test runner.

Run the test suite from the project root:

```bash
node --test
```

If your Node.js version does not support the syntax used by the project, use a current supported Node.js release.

## Live Demo

Play the deployed game:

**[https://lastnote-one.vercel.app/](https://lastnote-one.vercel.app/)**

## Development Status

THE LAST NOTE is an evolving creative coding project. Its gameplay, story, environments, and presentation may continue to change as the experience is refined.

The repository reflects the current source code on the `main` branch. Features and test coverage should be understood in the context of that version.

## Credits and Acknowledgements

- Fonts: [Google Fonts](https://fonts.google.com/) — Cinzel, Cormorant Garamond, and Caveat.
- Utility CSS: [Tailwind CSS](https://tailwindcss.com/).
- Deployment: [Vercel](https://vercel.com/).

Other assets and audio should be credited alongside the relevant files if third-party material is added. Please retain applicable attribution and licence notices.

## License

No `LICENSE` file is currently included in this repository. Unless a license is added, the source code is not automatically licensed for reuse, redistribution, or modification by others. Please contact the project owner for permission before reusing project material.

---

THE LAST NOTE

*What remains of you when the memories are gone?*

[Play the game](https://lastnote-one.vercel.app/) · [View repository](https://github.com/GAURI1008/THE_LAST_NOTE)

