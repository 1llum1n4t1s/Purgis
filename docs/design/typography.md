# Typography

**UI Font:** "Yu Gothic UI", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Meiryo", system-ui, sans-serif. It is the operating system's own Japanese UI sans, so it is bundled-free, crisp at small sizes and written for Japanese first.
**Mono Font:** ui-monospace, "Cascadia Mono", Consolas, monospace. It is used only for URLs and filter text on block pages.

### Hierarchy
- **Page title** (700, 24px, 1.3): the name of a dashboard page (`--p-text-xl`). It is used nowhere else.
- **Headline** (700, 17px, 1.5): the one-sentence lead on a block page ("Purgis has prevented the following page from loading:").
- **Title** (600, 14px, 1.5): the site pill, the power status line, segment labels, dashboard sidebar items and button labels.
- **Body** (400, 14px, 1.5): running text and site-switch captions. 14px is the popup base size, and MV2 lets the user override it with its popup font-size setting.
- **Numeral** (600, 14px, tabular numerals): changing counts in the MV2 stats line, so digits do not jitter. The two figures of the total card are the same at 17px. The counts at the end of a switch use the same tabular numerals at 12px.
- **Label** (600, 12px, 1.5): panel titles that name the control below them.
- **Small** (400, 12px, 1.5): hints under a control, captions of numbers and the version line.
- **Caption** (400, 12px, 1.3): the short captions under tool icons.

### Named Rules
**The One Family Rule.** One family at three text sizes (12, 14, 17px), plus 24px for dashboard page titles. In both popups the three sizes follow the `--font-size` setting. Hierarchy comes from weight (400, 600, 700) and colour (ink against muted ink), never from a display face or remote font.

