## Description

**Purgis Lite** (Purgis Lite), an efficient [MV3 API-based](https://developer.chrome.com/docs/extensions/mv3/intro/) content blocker.

Purgis Lite is entirely declarative, meaning there is no need for a permanent Purgis Lite process for the filtering to occur, and CSS/JS injection-based content filtering is [performed reliably](https://developer.chrome.com/docs/extensions/reference/scripting/#method-registerContentScripts) by the browser itself rather than by the extension. This means that Purgis Lite itself does not consume CPU/memory resources while content blocking is ongoing -- Purgis Lite's service worker process is required _only_ when you interact with the popup panel or the option pages.

The default ruleset corresponds to at least Purgis's default filterset:

- Purgis's built-in filter lists
- EasyList
- EasyPrivacy
- Peter Lowe’s Ad and tracking server list

You can add more rulesets by visiting the options page -- click the _Cogs_ icon in the popup panel.
