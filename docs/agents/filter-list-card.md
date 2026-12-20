# Filter List Card

One card per list group on the filter-list page of both editions. Other dashboard parts are in [Dashboard components](dashboard-components.md).

## Header and Expanding
- The 44px header holds the group name (an `h2`) and the enabled count.
- Purgis Lite always shows every list, so a header has no expander button there.
- In Purgis (MV2) the 70 or so lists would make the page several screens long, so a group opens and closes. The header is a button (`.listExpander`, with `aria-expanded`), a click anywhere on the header does the same, and the count (enabled/total) stays visible when the group is closed.
- A group starts open when it holds an enabled list, and the first group (the stock lists) always starts open; the others start closed. A group stays as the user left it when the lists are drawn again, and a search opens every group that has a match.
- The box to import lists opens and closes the same way.

## Order
The order is set in `src/js/shared/list-order.js`.
- **Regions group:** the lists for the user's languages come first, the display language before the others. A list's `lang` names its languages; the lists Purgis adds carry no `lang` and follow the stock lists of the same language key. The rest are ordered by language key (`jpn` of `jpn-1`), again with the lists Purgis adds after the stock ones.
- **Other groups:** preferred lists first, then by name.

## Selection and Limit
- Filter lists keep square checkboxes, not switches, because a group can be partly selected.
- Purgis Lite has a browser limit on enabled lists. Once it is reached, the unchecked lists are disabled and a note under the page head says why, as a neutral information box, not a warning colour.
- Downloaded lists (imported ones and Purgis's own additions) do not count toward the limit and stay selectable.

## Around the Lists
- The search field sits in the sticky page head. When a search matches nothing, a card says so and offers a "Clear search" button.
- The engine settings (auto-update, suspending network activity, cosmetic filter parsing) sit in an "Advanced" section after the lists.
- In Purgis Lite a stock list may carry a one-line muted description under its name: the message `listDesc_<id>`, with `-` in the id written as `_`; facts only.
- In Purgis Lite the totals line above the lists shows only in developer mode, and the test list only in developer mode or while it is on.
