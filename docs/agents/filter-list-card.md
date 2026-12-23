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
The search, the list descriptions and the overlap notes are drawn by `src/js/shared/list-view.js` in both editions; each edition only says which text of a list is searched and how its rows name their list.
- The search field sits in the sticky page head. When a search matches nothing, a card says so and offers a "Clear search" button.
- The engine settings (auto-update, suspending network activity, cosmetic filter parsing) sit in an "Advanced" section after the lists.
- Every list that comes with the extension (the stock ones and the ones Purgis adds) carries a one-line muted description under its name in both editions, saying what it filters: the message `listDesc_<key>` in `src/_locales` (shared with Purgis Lite through `shared-locale-keys.json`), the key of the list in lower case with every character outside letters and digits written as `_` (`JPN-1` is `listDesc_jpn_1`). The lists Purgis adds are downloaded under their URL in Purgis Lite, so they carry their key as `descKey`. Facts only, in one sentence; a new list needs its message in the same change. The lists the user adds have none.
- In Purgis Lite the totals line above the lists shows only in developer mode, and the test list only in developer mode or while it is on.

## Overlapping lists

- When two enabled lists mostly hold the same filters, both rows get a warning colour, a mark on the row and a sentence under the description (`.listoverlap`, `.overlapping`; the messages `listOverlapSmall` and `listOverlapLarge`). It is decided on the content, never on names, so it works for any list.
- `src/js/shared/list-overlap.js` does it for both editions: a list is reduced to the sorted 32-bit hashes of its filters (network filters without their options, cosmetic filters whole), and the share of the smaller list found in the larger one is compared with `overlapThreshold` (50%, and at least `minimumFilterCount` filters). On the real catalogue only a few pairs overlap that much, as the lists are mostly built apart; the sentence is for the lists which really repeat each other, the ones the user imports included.
- Purgis keeps the signatures of what is enabled: the MV2 background reads the cached text (`getListOverlaps` in `messaging.js`, kept until the list is downloaded again); Purgis Lite has no text of a stock list in the package, so `make-rulesets.js` writes `rulesets/signature/<id>.bin` and `list-overlaps.js` reads it; for an imported list it downloads the text once per update and keeps the signature in the storage. The build copies `list-overlap.js` for `make-rulesets.js` in `tools/make-mv3.sh`.
- The sentence is a hint: a list is never turned off for the user, and nothing is shown for a list that could not be fetched.
