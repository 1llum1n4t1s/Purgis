---
version: 1
slug: "platform-mv3-extension-popup-html"
primary_target: "platform/mv3/extension/popup.html"
related_targets: ["src/popup-fenix.html"]
---

# Surface brief: toolbar popup (both editions)

Scope: the toolbar popup of Purgis Lite (`platform/mv3/extension/popup.html`) and Purgis (`src/popup-fenix.html`), sharing `src/css/popup-common.css`. Other surfaces (dashboard, block pages) follow once this one ships.
Mode: Operate.
Audience and job: everyday users check that Purgis is working on this site, turn it off or change its strength, and leave. Power users reach the picker, zapper, logger and dashboard in one step.
Constraints: no per-category counts exist in either edition, and MV3 cannot read this page's blocked count, so no chart or count is the hero. Bundled assets only, 70+ locales, OS light and dark.
Open decisions: none.

## Direction contract

THESIS: This popup owns one question, "is Purgis protecting this site, and how hard", answered by one large control. It refuses the uBlock Origin dashboard-in-a-popup with rows of numbers and buttons.

OWN-WORLD: The category standard, done carefully. A dark slate ground in dark mode and a near-white ground in light mode, both following the OS. Brand teal is the single accent and marks only the "on" state. Rounded 12px panels, one card level with no nesting, system Japanese UI sans, and tabular numerals.

STORY: The user sees the site name, then a large on/off control in teal (or grey when off), then the strength. In MV3 that is the 4-step filtering mode. In MV2 it is the per-site switches for popups, large media, cosmetic filtering, remote fonts and scripts. The user changes it, or leaves. Tools sit in one quiet row below. Counts, where an edition has them, sit in a single secondary line.

FIRST VIEWPORT: A header with the icon, the site name as a pill, and a menu button. Below it the on/off control, centred, about 96px across, with a one-line status under it. Then one panel with the strength control. Then a tool row: picker, zapper, report and settings. The whole popup fits in about 600px of height and needs no scrolling.

FORM: The category standard (canon), chosen by the owner. seed: 18bc9a6e6a3fc320.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
