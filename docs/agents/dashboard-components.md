# Dashboard Components

Parts used only on the dashboard pages of both editions. Shared parts (icon buttons, inputs, focus) are in [Components](../design/components.md); default values are in [Component tokens](../design/component-tokens.md).

## Sidebar
A fixed 232px column with one item per page, which becomes a one-row top bar at 760px and below. Item states and the narrow layout are in [Dashboard sidebar](dashboard-sidebar.md).

## Page Head
Every page starts with its name at 24px/700 on the Ground. Page actions, or the list search in MV3, sit at the other end of the same row. On filter-list pages the row stays at the top while the list scrolls. In Purgis Lite that row holds the search field, an "Update now" button and an "Add a filter list…" button. "Update now" downloads every enabled downloaded list again (the imported ones and the ones offered with the stock lists); it is greyed out while none is on or while it works, and is not shown where the lists can't be compiled. The "Add a filter list…" button opens the form to add a list by URL under the head (and hides it again); the saving spinner sits beside the page name, so nothing moves when it appears.

## Setting Card and Row
A group is a 14px/700 heading, an optional 12px muted note and one Surface card with a hairline border. Each row is at least 52px tall with the label on the left and the control at the far end, and hairlines separate rows. A muted 12px note may sit under a label. An on/off setting is a 42 by 24px switch: Resting Grey when off, Deep Teal when on. The whole row is the click target.

## Filter List Card
One card per list group, with a 44px header holding the group name and the enabled count, and square checkboxes for the lists. Groups open and close in MV2 only, and Purgis Lite disables unchecked lists at the browser limit. Expanding, ordering, the limit and list descriptions are in [Filter list card](filter-list-card.md).

## Backup Card
The backup, restore and reset buttons of both settings pages sit in one `.backupCard` driven by `src/js/shared/backup-card.js`; formats and validation stay in each edition's `settings.js`. Restore checks and error messages are in [Backup card](backup-card.md).

## Sync Card
The card above the backup card (`src/partials/settings-sync-card.html`, driven by `src/js/shared/settings-sync-card.js`) holds the switch, one status line with a "Sync now" button (hidden while the sync is off) and a folded "Before you turn it on" list. The status is a `role="status"` line, in Danger only for a failure or a partial result. It is hidden where the browser has no sync storage, and in Safari. How the sync works is in [Settings sync](settings-sync.md).

## Settings Page Groups
Both editions show the same groups in the same order: Protection, Display, Advanced, Sync, Backup (Purgis Lite has its filtering modes before them). What only power users need in MV2 is folded in the Advanced card, one `details.settingFold` per topic (Behavior, Privacy, the defaults of the per-site switches). A new MV2-only setting goes into a fold, not into the open rows.

## Unsaved Changes Dialog (MV2)
Leaving a page with unsaved changes opens a modal `dialog` (`showModal`): "You have unsaved changes", the consequence, then "Back to editing" and "Discard changes and leave". The focus starts on "Back to editing"; Esc and a click on the backdrop do the same as it, and the focus goes back to where it was when the dialog closes.

## Entry List
Rows of a name, an optional note and one button, drawn by `src/js/shared/entry-list.js` for the Site settings list (Purgis Lite) and the Trusted sites list (MV2). Row layout and the behaviour of both lists are in [Entry lists](entry-lists.md).

## Editor Frame
Filter, rule and developer editors fill the height left under the page head, inside a Surface frame with 12px corners and a hairline border. Maximizing an MV2 editor drops the frame.

## Mode Card (MV3 settings)
There are two cards, Basic and Optimal, so nobody has to weigh three levels: Complete is no longer offered as a choice (a per-site entry in the mode editor can still use it), and a default of Complete set earlier shows as Optimal. Each is a Surface card with 12px corners and a hairline border, holding a radio, the mode name, a three-bar strength meter and a muted description. The bars are Resting Grey, and Purgis Teal on the checked card. Hover darkens the border to Muted Ink. The checked card takes a Purgis Teal border with a matching 1px ring.
