# Privacy Policy - Purgis / Purgis Lite

Last updated: December 27, 2026

## Overview

"Purgis" (Manifest V2 edition) and "Purgis Lite" (Manifest V3 edition) are content blockers that block ads, trackers and similar content. They do not collect your personal information or browsing data, and they do not send it to the developer's servers.

## Data Collection

These extensions do not collect, sell or transmit your browsing history, the URLs you visit, page contents, anything you type, or any personally identifiable information. They contain no analytics tools and no advertising SDKs.

Settings, custom filters, the list of allowed or blocked sites and block statistics are stored only inside your browser (the extension's storage).

Only if you turn on "Sync settings between your computers" on the settings page (off by default), your settings, enabled filter lists (including the URLs you added), custom filters and rules, and per-site settings (including site names) are also saved to the browser's sync storage. The browser vendor syncs this data through the browser account you are signed in to (Google, Mozilla and so on). The developer never receives it. Browsing history and block statistics are not synced. Turning the setting off keeps the data already synced.

## Network Requests

- **Purgis (MV2)**: To update filter lists (EasyList, uBlock filters and others), it sends ordinary download requests to each list's host (CDNs such as `ublockorigin.github.io` and `cdn.jsdelivr.net`, and the list maintainers' servers). The requests carry no browsing information. The Public Suffix List is updated the same way.
- **Purgis Lite (MV3)**: The standard filters are bundled with the extension, so it normally makes no network requests. It downloads a list when you add a URL under "Imported lists", or when you enable one of the additional filter lists shown in the list (such as the AdGuard and Japanese lists; all are off by default). Each list is downloaded from its own URL (its publisher), and enabled lists are downloaded again by scheduled updates and by "Update now". When you open the filter list page, a list that has been updated is also read once more from the same URL, to check how much the enabled lists overlap.
- In both editions, only filter lists are downloaded, and no user information is attached to the requests.

## Permissions

### Purgis Lite (MV3)

- **declarativeNetRequest**: register blocking rules with the browser and show the number of blocked requests on the toolbar icon.
- **declarativeNetRequestFeedback**: count how often blocking rules were applied, to show the total number of blocked requests and an estimate of the data saved in the popup. Only the count, and the numbers and times of the rules that were counted, are stored, never the URLs or names of the sites you visit. If you allow the extension in Incognito windows, their count is part of the total.
- **scripting / userScripts**: inject element-hiding rules and anti-circumvention scripts into pages, only on sites where you have granted access. If you turn on "Hide notification permission prompts" in the settings, scripting is also used to inject a script that suppresses sites' requests for notification permission.
- **activeTab**: switch the filtering mode and pick elements on the page where you press the toolbar button.
- **storage / unlimitedStorage**: save settings and filters, and share them through the browser's sync feature if you turn that on.
- **alarms**: scheduled updates of additional and imported lists, adding up the number of blocked requests, and periodic internal housekeeping.
- **offscreen**: parse filters and fetch additional and imported lists in an internal browser page.
- **Host access (all sites)**: apply blocking and element hiding on every site. Page content is never read out and sent anywhere.

### Purgis (MV2)

- **webRequest / webRequestBlocking / webNavigation / all sites**: evaluate and block network requests. Evaluation happens in your browser and nothing is sent out.
- **tabs**: show block counts and apply per-page settings.
- **storage / unlimitedStorage**: save settings and filters, and share them through the browser's sync feature if you turn that on.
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
