---
version: 1
slug: "platform-mv3-extension-dashboard-html"
primary_target: "platform/mv3/extension/dashboard.html"
related_targets: ["src/dashboard.html", "src/settings.html", "src/3p-filters.html", "src/1p-filters.html", "src/dyna-rules.html", "src/whitelist.html", "src/support.html", "src/about.html"]
---

# Surface brief: dashboard (both editions)

Scope: the dashboard of Purgis Lite (`platform/mv3/extension/dashboard.html`) and of Purgis (`src/dashboard.html` plus the pages it loads in its iframe), sharing `src/css/purgis-dashboard.css`.
Mode: Operate.
Audience and job: people who open the dashboard to change one setting, turn a filter list on or off, or edit their own filters, then leave. Power users work in the editors for longer.
Constraints: existing scripts bind to ids, classes and data attributes, so the structure changes around them. Existing strings are reused, because 70+ locales cannot be re-translated for a layout. Bundled assets only, light and dark, custom accent colour in Purgis.
Open decisions: none.

## Direction contract

THESIS: The dashboard opens straight on the settings and lets a person find one row fast. It refuses the old tab strip above a wall of unaligned checkboxes, and it refuses an overview page of statistics.

OWN-WORLD: The Quiet Switch, carried from the popup. A fixed sidebar on the surface tone, a ground-tone page, one level of 12px cards with a hairline border, teal only on the selected page and on switches that are on, system Japanese UI sans throughout.

STORY: The user picks a page by icon and name, reads the page title, scans row labels down the left edge and finds the control at the right edge of the same row. Lists are grouped into one card per group with a search field above. Editors take the full width and the remaining height.

FIRST VIEWPORT: A 232px sidebar with the icon, product name and menu. To its right the page title, then setting cards in a column up to 840px wide. Under 760px the sidebar becomes a scrolling bar at the top.

FORM: Sidebar with setting cards, chosen by the owner from the offered structures; the owner also supplied a Ghostery settings screen as a reference for structure only. seed: af1c4c9cdcaee9f6.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
