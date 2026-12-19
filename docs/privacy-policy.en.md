# Privacy Policy - Purgis / Purgis Lite

Last updated: December 19, 2026

## Overview

"Purgis" (Manifest V2 edition) and "Purgis Lite" (Manifest V3 edition) are content blockers that block ads, trackers and similar content. They do not collect your personal information or browsing data, and they do not send it to the developer's servers.

## Data Collection

These extensions do not collect, sell or transmit your browsing history, the URLs you visit, page contents, anything you type, or any personally identifiable information. They contain no analytics tools and no advertising SDKs.

Settings, custom filters, the list of allowed or blocked sites and block statistics are stored only inside your browser (the extension's storage). Only if you turn on your browser's sync feature (for example Chrome or Firefox account sync) may the browser itself sync your settings.

## Network Requests

- **Purgis (MV2)**: To update filter lists (EasyList, uBlock filters and others), it sends ordinary download requests to each list's host (CDNs such as `ublockorigin.github.io` and `cdn.jsdelivr.net`, and the list maintainers' servers). The requests carry no browsing information. The Public Suffix List is updated the same way.
- **Purgis Lite (MV3)**: The standard filters are bundled with the extension, so it normally makes no network requests. It downloads a list only when you add a URL under "Imported lists", and only from that URL.
- In both editions, only filter lists are downloaded, and no user information is attached to the requests.

## Permissions

### Purgis Lite (MV3)

- **declarativeNetRequest / declarativeNetRequestFeedback**: register blocking rules with the browser and count blocked requests.
- **scripting / userScripts**: inject element-hiding rules and anti-circumvention scripts into pages, only on sites where you have granted access.
- **activeTab**: switch the filtering mode and pick elements on the page where you press the toolbar button.
- **storage / unlimitedStorage**: save settings and filters.
- **alarms**: periodic internal housekeeping.
- **offscreen**: parse filters and fetch imported lists in an internal browser page.
- **Host access (all sites)**: apply blocking and element hiding on every site. Page content is never read out and sent anywhere.

### Purgis (MV2)

- **webRequest / webRequestBlocking / webNavigation / all sites**: evaluate and block network requests. Evaluation happens in your browser and nothing is sent out.
- **tabs**: show block counts and apply per-page settings.
- **storage / unlimitedStorage**: save settings and filters.
- **alarms**: schedule filter list updates.
- **dns**: look up host name aliases (CNAME) so requests can be judged correctly.
- **privacy**: switch browser privacy settings such as hyperlink auditing when you choose to.
- **publicSuffix**: determine domain boundaries correctly.
- **menus / contextMenus**: add items such as the element picker to the right-click menu.

## Remote Code

All code the extensions run is included in the package. They never fetch and run code from outside; only filter lists (data) are downloaded.

## License and Origin

These extensions are forks of uBlock Origin (GPL-3.0).

## Contact

For privacy questions, please use the [Issues page of the GitHub repository](https://github.com/1llum1n4t1s/Purgis/issues).
