# Shared UI Architecture

How both editions share one look. Summary in [../../DESIGN.md](../../DESIGN.md).

- **Tokens and theme:** `src/css/purgis-tokens.css` defines the `--p-*` colours, type and radii; `src/css/purgis-theme.css` maps them onto upstream's variables (the bridge ramp) so unchanged upstream screens inherit the look.
- **Shared parts:** common CSS (`dashboard-base.css`, `purgis-dashboard.css`, `popup-common.css`, `blocked-page-common.css`) and JS (`src/js/shared/`: `theme.js`, `hostname.js`, `file-io.js`, `blocked-page.js`, `list-expander.js`) live once under `src/`. `tools/copy-common-files.sh` copies them into the MV2 build and `tools/make-mv3.sh` into the MV3 build, so both editions render the same parts.
- **Boundary:** edition-specific logic (messaging, settings, rulesets) stays in each edition's own files; shared parts only render and handle UI state.
- **Invariant:** every relative import and `<script>`/`<link>` in a built package must resolve; a missed copy only fails at runtime, so CI checks builds with `tools/check-build-imports.mjs`.
- **Trade-off:** upstream identifiers (`µBlock`, `uBO`, backup format) are kept to make merging upstream practical, at the cost of mixed naming in code.

