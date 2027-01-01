---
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
    fontFamily: &ui "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.3
  headline:
    fontFamily: *ui
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.5
  title:
    fontFamily: *ui
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: *ui
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  numeral:
    fontFamily: *ui
    fontSize: "14px"
    fontWeight: 600
    fontFeature: "\"tnum\""
  label:
    fontFamily: *ui
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.5
  small:
    fontFamily: *ui
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: *ui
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
---

# Design System: Purgis

Purgis is a fork of uBlock Origin with two editions that share one look: Purgis (Manifest V2, `src/` + `platform/`, Firefox and others) and Purgis Lite (Manifest V3, `platform/mv3/`). The filtering engine follows upstream's, apart from targeted fixes and speed-ups; Purgis mainly changes the screens, names and icons. Product goals and audiences are in [PRODUCT.md](PRODUCT.md).

Tokens and shared CSS/JS live once under `src/` and are copied into both builds; see [Shared UI architecture](docs/design/shared-ui-architecture.md).

## Overview

**Creative North Star: "The Quiet Switch"**. Every surface first answers whether Purgis is protecting this site and how hard, with one large control rather than a panel of numbers; everything else sits one step away, in the popup's other tabs or the dashboard. The reasoning is in [Visual direction](docs/design/visual-direction.md).

## Details

- [Design tokens](docs/design/design-tokens.md): the full token set (normative tokens are in the frontmatter above).
- [Component tokens](docs/design/component-tokens.md): default `components` values that reference the token groups.
- [Colors](docs/design/colors.md): the teal accent, neutrals and the Teal Means On / Both Modes rules.
- [Typography](docs/design/typography.md): the system Japanese UI sans and the size hierarchy.
- [Layout, elevation and shapes](docs/design/layout-and-surfaces.md): spacing, flat one-level cards and corners.
- [Components](docs/design/components.md): popup parts, buttons, inputs and focus.
- [Popup status](docs/design/popup-status.md): site name, power button and blocked count.
- [Popup tabs](docs/design/popup-tabs.md): the tab row and the filter list and settings tabs.
- [Strength control](docs/design/strength-control.md): states, keyboard use and stored values in both editions.
- [MV2 popup parts](docs/design/mv2-popup-parts.md): stats line, section buttons, notices and dynamic-filtering cells.
- [Block page](docs/design/block-page.md): contents and button rules of the page shown instead of a blocked document.
- [Do's and don'ts](docs/design/dos-and-donts.md): key characteristics and guard rails for new screens.
- [Popup prefilter](docs/design/popup-prefilter.md): how the MV3 edition decides which pages get the popup-blocking data.
- [Scriptlet injection data](docs/design/scriptlet-injection.md): the packed string format shared by the scriptlet generator and the injected template.
- [Cosmetic filter data](docs/design/cosmetic-filter-data.md): how Purgis Lite stores and looks up element-hiding filters.
- [Dynamic rule quota](docs/design/dynamic-rule-quota.md): how Purgis Lite shares the browser's rule limits between list, user and imported rules.
- [Imported list updates](docs/design/imported-list-updates.md): download, retry and re-registration of downloaded lists in Purgis Lite.
- [List syntax detection](docs/design/list-syntax-detection.md): telling AdGuard lists from uBlock Origin lists to evaluate `!#if`.
