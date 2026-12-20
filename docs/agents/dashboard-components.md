# Dashboard Components

Parts used only on the dashboard pages of both editions. Shared parts (icon buttons, inputs, focus) are in [Components](../design/components.md); default values are in [Component tokens](../design/component-tokens.md).

## Sidebar
A 232px Surface column with a hairline inline-end border, fixed while the page scrolls. It holds the icon and edition name, then one 40px item per page: an icon and a 14px/600 Muted Ink label with 8px corners. Hover adds a Well fill and ink. The current page has a Teal Halo fill and Teal Text and carries `aria-current="page"`. The MV2 help link sits at the bottom. At 760px and below the column becomes a top bar that scrolls sideways and keeps only the icon from the brand.

## Page Head
Every page starts with its name at 24px/700 on the Ground. Page actions, or the list search in MV3, sit at the other end of the same row. On filter-list pages the row stays at the top while the list scrolls.

## Setting Card and Row
A group is a 14px/700 heading, an optional 12px muted note and one Surface card with a hairline border. Each row is at least 52px tall with the label on the left and the control at the far end, and hairlines separate rows. A muted 12px note may sit under a label. An on/off setting is a 42 by 24px switch: Resting Grey when off, Deep Teal when on. The whole row is the click target.

## Filter List Card
One card per list group. Its 44px header holds the group name and the enabled count. Both editions always show every list, so a header has no expander button; only the box to import lists opens and closes. The regions group is ordered by language key (`jpn` of `jpn-1`), with the lists Purgis adds after the stock ones of the same key; the other groups put preferred lists first, then go by name (`src/js/shared/list-order.js`). Filter lists keep square checkboxes, not switches, because a group can be partly selected. Purgis Lite has a browser limit on enabled lists: once it is reached, the unchecked lists are disabled and a note under the page head says why. Downloaded lists (imported ones and Purgis's own additions) do not count toward the limit and stay selectable.

## Backup Card
The backup, restore and reset buttons of both settings pages sit in one `.backupCard`. Each edition's HTML marks its buttons with `data-backup-action`, and `src/js/shared/backup-card.js` handles file picking, the reset confirmation and the optional busy state (Purgis Lite only). What is saved and how a file is validated stay in each edition's `settings.js`, because the backup formats differ.

## Entry List
Rows of a name, an optional note and one button, drawn by `src/js/shared/entry-list.js` and styled by `.entryList` in `purgis-dashboard.css`. The two lists below both use it, so change the row there and keep only page-specific differences in each page's own code.

## Site Settings List (Purgis Lite)
Under the default mode cards, a Setting Card lists every site whose filtering mode was changed from the popup: host name, its mode in Muted Ink, and a "Use default" button that removes the override. When there are none, one muted sentence says that every site follows the default mode. The whole group is hidden when an administrator fixes the filtering mode.

## Trusted Sites List (MV2)
The Trusted sites page opens as a list, one row per entry with a "Remove" button, and a two-button switch under the page head changes to the text editor. Comments are left out and invalid entries are marked. The editor text stays the only source: removing a row deletes that line from the text, so apply, revert and the unsaved-changes warning work the same in both views.

## Editor Frame
Filter, rule and developer editors fill the height left under the page head, inside a Surface frame with 12px corners and a hairline border. Maximizing an MV2 editor drops the frame.

## Mode Card (MV3 settings)
There are two cards, Basic and Optimal, so nobody has to weigh three levels: Complete is no longer offered as a choice (a per-site entry in the mode editor can still use it), and a default of Complete set earlier shows as Optimal. Each is a Surface card with 12px corners and a hairline border, holding a radio, the mode name, a three-bar strength meter and a muted description. The bars are Resting Grey, and Purgis Teal on the checked card. Hover darkens the border to Muted Ink. The checked card takes a Purgis Teal border with a matching 1px ring.
