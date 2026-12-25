# Popup Tabs

The three tabs of the popup in both editions. Other parts are in [Components](components.md).

## Tab Row
Three tabs below the header, in both editions: "This site", "Filter lists" and "Settings". The selected one has a 2px Accent underline and Accent text. The popup always opens on the first tab. The power button, the tools and the notices of the page are in the first tab; what applies to all sites is in the other two, which are also there on pages Purgis does not work on. The MV2 connection rules only show with the first tab. Arrow keys, Home and End move between the tabs. The row of tabs is hidden where the administrator disabled the dashboard. In both of the other tabs the rows scroll inside of one panel (316px), and the notes and the "Reload the page" notice come below it, so that no row moves under the pointer.

## Filter Lists Tab
A search field and one switch per list. The lists which are on come first without a heading, the others follow under the group names of the dashboard. A row stays where it is after it was switched, so that the next click does not land on another list.

A switch applies at once, with a small spinner until it is in effect, and falls back when it was refused. The page is not reloaded by itself, since several lists may be switched in a row. The background applies the changes one after the other, starting from what is on at that time (`setRulesetState` and `changeRulesets` in MV3, `setFilterListState` in MV2), so that neither quick clicks, a closed popup nor an open dashboard lose one. The user's own filters are not in it: they have their own page.

## Settings Tab
The settings of the dashboard which are a switch or a choice, under the same names and groups; the explanations are tooltips. A setting which can't be used says why below its row. What needs more room, a file or a warning stays in the dashboard, which the button at the bottom opens: site lists, backup, and in MV2 the accent colour and the defaults of the per-site switches.
