# Do's and Don'ts

## Key characteristics
- One hero control per surface: the power button in the popup, the safe "Back" button on block pages.
- Teal means on: one accent, reserved for state, links and the primary action.
- Flat, one-level cards with 12px corners, hairline borders and tonal wells inside.
- One system Japanese UI sans, three sizes (12, 14, 17px) plus 24px for dashboard page titles, hierarchy by weight.
- OS light and dark, both fully specified for every colour.
- The same layout, words and captions in both editions (Purgis and Purgis Lite).
- Deliberately the category standard: it holds its own next to Ghostery, AdGuard and Bitwarden on craft, without borrowing their looks.

### Do:
- **Do** give each surface one hero answer: the 88px power button in the popup, and the "Back" button on block pages.
- **Do** take every colour, radius, space and font from `src/css/purgis-tokens.css` (`--p-*`). Dashboards and block pages receive the same values through `src/css/purgis-theme.css`, which maps the upstream theme variables and the teal `--primary-*` ramp. The popups load only the tokens, so upstream variables there are not bridged.
- **Do** define a light value and a `-dark` sibling for every new colour.
- **Do** keep the tool strip to icon-over-caption tools, in one row unless the captions need a second, with the same short captions in both editions.
- **Do** keep popup counts to one secondary line with tabular numerals: the blocked count is a single 12px muted line under the power status in both editions, the total is one row of two figures under the tools, and MV2 adds 14px/600 values over 12px muted captions in its closed-by-default stats row.
- **Do** make the safe action primary on block pages: "Back" in Deep Teal leads, and "Proceed" stays on the neutral button surface at the far end.
- **Do** use the same concepts, words and layout in Purgis and Purgis Lite, and differ only where the engines differ (MV3 segmented strength against MV2 per-site switches and stats).
- **Do** add new Purgis strings to `src/_locales/*/messages.json` before the `"dummy"` entry. A string Purgis Lite also shows is written only there and listed in `platform/mv3/shared-locale-keys.json`; `platform/mv3/extension/_locales` keeps only Lite-only strings and Lite-specific wording of a shared key name (the edition name).
- **Do** keep layouts loose enough for longer translations: equal-width tools wrap below 64px (`minmax(64px, 1fr)`), and the site pill ellipsizes the subdomain only.

### Don't:
- **Don't** put a dashboard in the popup: no rows of numbers and buttons like uBlock Origin's popup, which leaves the user unsure where to look.
- **Don't** add per-category pie or donut charts, or per-category counts. Neither edition has that data.
- **Don't** add decoration that competes with the on/off state.
- **Don't** use teal for idle or decorative elements or for plain information that is not a link, and don't introduce a second brand accent (orange is not part of the identity).
- **Don't** nest a card inside a card. Group with wells instead.
- **Don't** load remote fonts or add a display face. Use the system UI stack only.
- **Don't** claim Purgis is lighter or faster, or show speed or memory numbers, until they are measured. The data saved in the popup is an estimate, marked with "≈".
