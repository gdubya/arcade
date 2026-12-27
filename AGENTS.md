# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This repository is a static web collection of personalised browser-based arcade games and interactive experiments. Every game runs directly in the browser with no build step, bundler, or backend server.

## Public Repository & Privacy Rules

This repository is **public**. Keep that in mind for every file, comment, doc, and commit:

- **Do not** add sensitive or personally identifying information (such as email addresses, full legal names, birthdates/ages, home locations, family relationships, private messages, credentials, or local machine paths).
- Keep personalisation playful, high-level, and appropriate for a public site.
- Avoid embedding personal notes or sensitive context in code comments, documentation, or commit messages.

## Repository Structure

```text
.
├── index.html          # Arcade hub page (responsive dark-themed game card grid)
├── t3d/                # Ted & Robin's Dimensional Adventure (1D/2D/3D Three.js puzzle)
│   ├── index.html
│   ├── style.css
│   └── game.js
├── seasons-of-joy/     # Seasons of Joy (single-file isometric 2D Canvas adventure)
│   └── index.html
├── adventures-of-ada/  # The Adventures of Ada (pixel-art 2D Canvas platformer)
│   ├── index.html
│   ├── style.css
│   ├── audio.js
│   ├── sprites.js
│   ├── levels.js
│   └── game.js
└── skeikampen-ski/     # Oliver's Skeikampen Ski (SkiFree-inspired 2D Canvas descent)
    ├── index.html
    ├── style.css
    ├── audio.js
    ├── sprites.js
    └── game.js
```

## Tech Stack & Architecture

- **Zero-build static site:** Pure HTML5, CSS3, and vanilla JavaScript. There is no `package.json`, bundler, transpiler, linter, or test runner.
- **Zero external media assets:** All graphics are procedural (inline SVG artwork on the hub page, HTML5 2D Canvas vector/pixel rendering, or procedural Three.js geometry), and all sound effects and music are synthesized procedurally via the Web Audio API.
- **Minimal dependencies:**
  - `t3d/` loads Three.js (`0.164.1`) via `<script type="importmap">` and ESM `<script type="module">` with CDN fallbacks.
  - The hub page and all other games have zero external dependencies and work offline.
- **System fonts only:** Use system sans-serif and monospace font stacks; do not add external web font requests.

## Conventions for Games

When creating a new game or updating an existing one, follow the pattern established by the newer games (`adventures-of-ada/` and `skeikampen-ski/`):

1. **Directory & file layout:**
   - Place each game in its own kebab-case directory at the repo root (e.g., `<game-slug>/`).
   - Split concerns into `index.html`, `style.css`, `audio.js`, `sprites.js`, `game.js` (and `levels.js` if applicable).
   - Wrap each JS file in an IIFE and expose a clean namespaced global (e.g., `window.<PREFIX>_SFX`, `window.<PREFIX>_SPRITES`, `window.<PREFIX>_LEVELS`) so everything runs without a build step.
2. **Consistent UI shell:**
   - Use a `.game-shell` layout with a `.top-bar` containing a back link (`<a class="back-btn" href="../">&larr; Arcade</a>`), title chip, mute button (`M`), and pause button (`P`), plus a `.controls-bar` footer listing keyboard shortcuts.
   - Define theme colours via CSS custom properties (`:root`).
3. **Desktop + mobile/tablet support:**
   - Support keyboard controls and responsive on-screen touch controls (shown via coarse-pointer / narrow-viewport media queries).
   - Use `viewport-fit=cover`, `overscroll-behavior: none`, `user-select: none`, and `touch-action: none` on game canvases and touch buttons to prevent accidental scrolling or zooming.
4. **Web Audio & Safari/iPadOS compatibility:**
   - Synthesize audio with `AudioContext || webkitAudioContext` and include an iOS/iPadOS audio unlock flow (setting `navigator.audioSession.type = "playback"` inside a `try/catch`, unlocking on first user gesture with a silent buffer, and resuming on `visibilitychange`).
   - Use a helper function for rounded rectangles on Canvas 2D instead of assuming `ctx.roundRect()` is available on older Safari versions.
   - Clamp frame delta time (e.g., `Math.min(0.05, Math.max(0.001, dt))`) so tab switches do not cause physics jumps.
   - If storing high scores or progress in `localStorage`, namespace the key per game and wrap reads/writes in `try/catch`.

## Adding a New Game to the Arcade

1. Create `<game-slug>/` with the game files following the conventions above.
2. Add a new `<a class="game-card" href="./<game-slug>/">` card inside `.games-grid` in `index.html`, including:
   - An inline 16:9 SVG thumbnail (`viewBox="0 0 640 360"`).
   - A card title, brief description, 2–3 genre/tech tags, and the `Play →` CTA.
3. Update the `.section-count` badge in `index.html` to reflect the new total number of playable games.

## Local Preview & Verification

Serve the repository root over HTTP rather than opening files via `file://` (an HTTP server is required for ES module imports in `t3d/` and keeps relative links consistent):

```bash
python3 -m http.server 8000
```

Because there is no automated test suite, verify changes manually in a browser:
- Confirm the hub card renders cleanly and links to `./<game-slug>/`.
- Test desktop controls (movement, actions, mute `M`, pause `P`, restart `R`, and `← Arcade` back navigation).
- Test mobile/tablet viewport sizing, touch controls, and Web Audio playback after a tap.
- Check the browser console for runtime or asset-loading errors.
