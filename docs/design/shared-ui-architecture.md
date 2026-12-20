# Shared UI Architecture

How both editions share one look. Summary in [../../DESIGN.md](../../DESIGN.md).

- **Tokens and theme:** `src/css/purgis-tokens.css` defines the `--p-*` colours, type and radii; `src/css/purgis-theme.css` maps them onto upstream's variables (the bridge ramp) so unchanged upstream screens inherit the look.
- **Shared parts:** common CSS (`dashboard-base.css`, `purgis-dashboard.css`, `popup-common.css`, `blocked-page-common.css`) and JS (`src/js/shared/`: `theme.js`, `hostname.js`, `file-io.js`, `blocked-page.js`, `list-expander.js` (used by MV2 only), `list-order.js`, `list-tree.js`, `report-form.js`, `popup-power.js`, `backup-card.js`, `entry-list.js`, `dashboard-nav.js`, `list-syntax.js`, `purgis-assets.js`) live once under `src/`. `tools/copy-common-files.sh` copies them into the MV2 build and `tools/make-mv3.sh` into the MV3 build, so both editions render the same parts.
- **Boundary:** edition-specific logic (messaging, settings, rulesets) stays in each edition's own files; shared parts only render and handle UI state.
- **Additional filter lists:** `purgis-assets.js` is the single definition of the lists Purgis offers beyond the stock ones; they are off by default and downloaded when selected. MV2 merges them into the asset registry, because upstream updates replace `assets.json`. MV3 shows them in their groups but handles them as imported lists whose ruleset id is the URL (`ruleset-manager.js`), so the package does not redistribute them; the cost is that they need an offscreen document to compile and are not offered where the browser lacks one.
- **Invariant:** every relative import and `<script>`/`<link>` in a built package must resolve; a missed copy only fails at runtime, so CI checks builds with `tools/check-build-imports.mjs`.
- **Trade-off:** upstream identifiers (`µBlock`, `uBO`, backup format) are kept to make merging upstream practical, at the cost of mixed naming in code.

