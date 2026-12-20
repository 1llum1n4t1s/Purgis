# Entry Lists

Rows of a name, an optional note and one button. Other dashboard parts are in [Dashboard components](dashboard-components.md).

## Shared Row
The rows are drawn by `src/js/shared/entry-list.js` and styled by `.entryList` in `purgis-dashboard.css`. The two lists below both use it, so change the row there and keep only page-specific differences in each page's own code. At 520px and below a row stacks: the name takes the whole first line, so a host name is never split, and the note and button follow.

## Site Settings List (Purgis Lite)
Under the default mode cards, a Setting Card lists every site whose filtering mode was changed from the popup: host name, its mode in Muted Ink (the two modes that are not offered as a default, no filtering and complete, say what they do), and a "Use default" button that removes the override. When there are none, one muted sentence says that every site follows the default mode. The whole group is hidden when an administrator fixes the filtering mode.

## Trusted Sites List (MV2)
The Trusted sites page opens as a list, one row per entry with a "Remove" button, and a two-button switch under the page head changes to the text editor.

Above the list, a field and an "Add" button put a host name in the list (a bad or repeated one is refused with a sentence). Comments and the built-in entries (the pages of the browser) are left out and invalid entries are marked. The editor text stays the only source: removing a row deletes that line from the text, so apply, revert and the unsaved-changes warning work the same in both views.

A row taken out stays in its place, struck through and marked "To be removed", with an "Undo" button until the changes are applied; a row added since the last save is marked "To be added". What was done is also said in a status line (`role="status"`) under the field.
