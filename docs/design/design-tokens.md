# Design Tokens

Full token set of the Purgis design system. The `colors`, `typography`, `rounded` and `spacing` groups are normative in the [DESIGN.md](../../DESIGN.md) frontmatter (impeccable reads them there) and this copy must stay in sync. The danger and warning colours are not in these groups; their values are in [colors.md](colors.md). Component defaults built on these tokens are in [component-tokens.md](component-tokens.md).

```yaml
name: Purgis
description: A wide-spectrum content blocker whose screens answer one question at a glance, is this site protected and how hard.
colors:
  ground: "#f4f7f7"
  ground-dark: "#16181c"
  surface: "#ffffff"
  surface-dark: "#212429"
  well: "#e9efee"
  well-dark: "#2a2e34"
  hover: "#dfe7e6"
  hover-dark: "#343941"
  segment-thumb: "#ffffff"
  segment-thumb-dark: "#3d434c"
  ink: "#142322"
  ink-dark: "#f1f3f4"
  ink-muted: "#4f6260"
  ink-muted-dark: "#a5adb3"
  hairline: "rgba(20, 35, 34, 0.12)"
  hairline-dark: "rgba(255, 255, 255, 0.10)"
  hairline-strong: "rgba(20, 35, 34, 0.5)"
  hairline-strong-dark: "rgba(255, 255, 255, 0.42)"
  teal: "#0f8f86"
  teal-dark: "#2bb3a8"
  teal-text: "#0a756e"
  teal-text-dark: "#4cc9be"
  teal-ink: "#ffffff"
  teal-ink-dark: "#062320"
  teal-halo: "#d8efec"
  teal-halo-dark: "rgba(43, 179, 168, 0.16)"
  teal-deep: "#0d6e67"
  teal-deep-dark: "#4cc9be"
  off-grey: "#7c8987"
  off-grey-dark: "#808990"
  focus: "#0f8f86"
  focus-dark: "#4cc9be"
typography:
  page-title:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.3
  headline:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.5
  title:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  numeral:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    fontFeature: "\"tnum\""
  label:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.5
  small:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.3
  mono:
    fontFamily: "ui-monospace, \"Cascadia Mono\", Consolas, monospace"
rounded:
  radius: "12px"
  radius-sm: "8px"
  pill: "999px"
  circle: "50%"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "24px"
```
