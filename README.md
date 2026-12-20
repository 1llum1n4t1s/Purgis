# Purgis

Purgis is a wide-spectrum content blocker for Chromium and Firefox. It blocks ads, trackers, coin miners, popups, annoying anti-blockers and malware sites, using the EasyList filter syntax and its extensions.

Purgis is a fork of [uBlock Origin](https://github.com/gorhill/uBlock) by Raymond Hill and its contributors, and keeps its license (GPL-3.0). See [Fork notice](#fork-notice).

## Editions

| Edition | Source | Build output |
| --- | --- | --- |
| Purgis (Manifest V2, Firefox / Thunderbird / Opera) | `src/`, `platform/` | `dist/build/Purgis.<platform>` |
| Purgis Lite (Manifest V3, Chromium / Edge / Firefox / Safari) | `platform/mv3/` | `dist/build/PurgisLite.<platform>` |

Releases go to the Chrome Web Store for Purgis Lite (Chromium build) and to Firefox Add-ons for Purgis. Purgis Lite for Firefox is not distributed; it is available only by building from source.

## Building

See [dist/README.md](dist/README.md) for the Manifest V2 edition and [platform/mv3/README.md](platform/mv3/README.md) for Purgis Lite.

## Privacy

Purgis does not collect browsing data or send it to the developer. See the [privacy policy](docs/privacy-policy.en.md) ([Japanese](docs/privacy-policy.md)).

## Fork notice

- The code in this repository derives from uBlock Origin. Copyright notices in the source files are kept as they are.
- The filter lists used by default (uBlock filters, EasyList, EasyPrivacy, Peter Lowe's list, and others) are maintained by third parties under their own licenses. They are fetched from their upstream locations.
- Internal identifiers that keep compatibility with uBlock Origin (the `µBlock` / `uBO` internals, filter syntax names, the backup format) are intentionally left unchanged to keep merging upstream changes practical.

## License

[GPLv3](LICENSE.txt). The original [MANIFESTO.md](MANIFESTO.md) of uBlock Origin is kept for reference. [CHANGELOG.md](CHANGELOG.md) lists the Purgis releases first, followed by the uBlock Origin history.
