# MV2 Popup Parts

Parts that only the Purgis (MV2) popup has. Parts shared with Purgis Lite are in [Components](components.md).

## Stats Line
The number of domains connected on this page, opened by the "Statistics" button under the main column. It is a 14px/600 tabular value over a 12px muted caption, followed by the version. The requests blocked so far are in the total card of both editions ([Popup status](popup-status.md)).

## Section Buttons
Two text buttons side by side under the main column, "Statistics" and "Connection rules". Each opens or closes one section (the stats line, or the dynamic-filtering pane beside the column) and says which with `aria-expanded` and a turning chevron. A button is hidden when an administrator disabled or locked its section.

## Notice
At the top of the scrolling column, not in the sticky part, so that two notices never eat the room for the content. A bordered Surface row with a 12px sentence and its Text Buttons, shown only when needed: "Reload the page to apply your changes" with Reload, and "These changes are not saved" with Save and Revert (for the temporary dynamic-filtering rules). The start-up warning is the same row in the Warning colours (`--p-warn-bg`, `--p-warn-ink`) with its own Reload button and a dismiss cross.

## Dynamic-Filtering Cells
The rule cells of the pane beside the column are tinted with the same tokens as the rest of the popup: Teal for allow, Danger for block and Well Hover for no-operation, soft when inherited and solid when set on that cell. The colour-blind setting keeps the upstream palette. The cells form one keyboard grid with a single tab stop: the arrow keys, Home and End move, and Enter or Space cycles the rule (none, block, no-operation, and allow in god mode), with Ctrl or Meta to make it permanent. Each cell's accessible name is the row, the scope (all sites, this site) and the rule. The filter button before the grid opens its six choices, which are one more tab stop moved with the arrow keys.
