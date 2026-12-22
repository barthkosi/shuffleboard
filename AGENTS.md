# Shuffleboard (`AGENTS.md`)

Shuffleboard is a static, zero-build-step tool for generating randomized single- and double-column board layouts. Cloudflare Workers Assets (`wrangler.jsonc`) serve the repo root as-is, and `watch.js` serves the same files locally with live reload. The homepage is `index.html` at `/`.

## Layout

- **`index.html`** — Workbench shell: stage, floating toolbar, export menu, and tabbed sidebar.
- **`app.js`** — UI state, history, controls, structure tab, and export actions.
- **`randomizer.js`** — Layout engine, validator, and SVG/JSON/text exporters (`window.BoardRandomizer`).
- **`style.css`** — Shuffleboard-only styles layered on the shared kit.
- **`components/interface/`** — Shared Icon Factory workbench UI (`components.css`, `components.js`, `template.html`).
- **`styles/`** — Semantic color and typography tokens imported by `components.css`.

Reuse the shared kit in `components/interface/` rather than inventing one-off controls. Keep tokens in `styles/`, and put Shuffleboard-specific markup, canvas code, and CSS in the root files.

## Local Development

1. Edit `index.html`, `app.js`, `randomizer.js`, and `style.css`. Add extra scripts or assets next to them as needed.
2. Link the shared UI kit with root-relative paths (`components.css` automatically imports `color.css` and `typography.css`):
   ```html
   <link rel="stylesheet" href="./components/interface/components.css" />
   <link rel="stylesheet" href="./style.css" />
   <script src="./components/interface/components.js"></script>
   <script src="./randomizer.js"></script>
   <script src="./app.js"></script>
   ```
3. Run `npm run watch` (or `npm run dev`) and open `http://localhost:5501/`.
4. Do not add a bundler or build step — files in this repo are served statically as-is.
5. Keep this a single-tool repo: one app at `/`, with shared UI in `components/interface/` and tokens in `styles/`.
