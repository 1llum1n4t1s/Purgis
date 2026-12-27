# Layout, Elevation and Shapes

## Layout

The popup is a single 340px column in both editions. The header holds the icon, the site pill and a cog button, with 12px gaps and 12px by 16px padding. Below it are three tabs (see [Popup tabs](popup-tabs.md)). The first one stacks the power area, one panel, the tool strip and the total card with 12px gaps and 16px side padding. The MV3 popup fits without scrolling. The MV2 popup keeps the header and the tabs sticky at the top, and scrolls vertically when the browser caps the popup height. Its default screen is the status, the blocked count, the tools, the total card and a closed "Fine-tune this site" row. Two buttons, "Statistics" and "Connection rules", open the stats and the power-user firewall pane, which opens beside the 340px column.

Spacing follows a 4px base: 4, 8, 12, 16 and 24px (`--p-space-1` to `--p-space-5`). Gaps between siblings are mostly 12px. Card padding is 12 to 16px in the popup and 24px on block pages (16px on mobile).

The dashboard is a 232px sidebar beside the page. Settings, filter lists, support and about pages use a centred content column of 840px with 32px gutters; editor pages use the full width. Groups are 28px apart. At 760px and below the sidebar becomes a top bar and gutters shrink to 16px. These sizes are the `--d-*` properties in `src/css/purgis-dashboard.css`. Block pages centre one card of `min(100%, 640px)` with top padding of `clamp(16px, 8vh, 72px)`. The two MV3 settings mode cards sit side by side and wrap when a card would be narrower than 200px. Touch devices get the upstream `:root.mobile` adjustments.

## Elevation & Depth

Popups and dashboards are flat. Panels are separated by a surface tone and a hairline border, not by shadows. Depth is limited to the two tokens below, plus two small cues: the knob of an MV2 switch has a small drop shadow, and the checked mode card has a 1px teal ring.

**Shadow Vocabulary**
- **Lift** (`0 1px 2px rgba(20, 35, 34, 0.06), 0 4px 12px rgba(20, 35, 34, 0.06)`; dark `0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 16px rgba(0, 0, 0, 0.25)`): the block-page card, the selected segment thumb and the unsaved-changes dialog that floats over the MV2 dashboard.
- **Halo** (`0 0 0 8px` Teal Halo): the ring around the power button when it is on. It fades to transparent when off.

### Named Rules
**The One Card Rule.** Cards are one level deep: a panel, a block-page card or a mode card never sits inside another card. Grouping inside a card uses tonal wells (Well colour, 8px corners), not bordered boxes. The one exception is the URL breakdown on block pages, which hangs from its well as a single shape.

## Shapes

- **Cards and panels:** 12px corners (`--p-radius`) with a 1px hairline border.
- **Controls:** 8px corners (`--p-radius-sm`) on tools, icon buttons, switches, wells, segmented tracks and block-page buttons. Segments inside a track and dashboard inputs currently use a 6px corner, a literal value outside the token scale.
- **Pills:** fully rounded (999px) for the site pill and switch tracks.
- **Circles:** the power button (88px) and the block-page warning badge (72px, 56px on mobile).
- **Sidebar items:** 8px corners, marked by a Teal Halo fill on the current page.

