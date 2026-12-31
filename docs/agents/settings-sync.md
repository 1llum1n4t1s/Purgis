# Settings Sync

Shares the settings of the computers of a user through `storage.sync`. Off by default, turned on per computer. The card is described in [Dashboard components](dashboard-components.md).

- **Engine:** `src/js/shared/settings-sync.js` (both editions). Settings are items `{ id: value }`; each item has a record `[value, time, count, device]` and the most recent record wins. A deleted item keeps a record with a null value, so that another computer does not bring it back.
- **Adapters:** `platform/mv3/extension/js/sync-settings.js` and `src/js/sync-settings.js` say what the items are, and read and apply them with the code the dashboard uses. The two editions have different extension ids and never share data.
- **Joining:** the synced settings come first. Texts and custom filters the user wrote are combined, never dropped. A value nobody changed since joining has time 0, so any later change wins over it, and between two such values the computer which joined first wins (its `device` sorts higher).
- **Storage:** records are packed per kind into chunks under 8 KB (`purgis.sync.v1.<kind>`), 100 KB in total. When they don't fit, the state is `full` and the local settings stay as they are. Change the version in the prefix if the format changes: an older version must never misread the data.
- **Local keys:** `settingsSyncEnabled`, `settingsSyncRetry` (written by the pages), `settingsSyncStatus`, `settingsSyncState` (written by the background). None is in a backup.
- **Old cloud storage:** the manual cloud storage of uBlock Origin was removed from Purgis in favor of this sync, so do not bring it back when merging upstream. What users stored with it (`myFiltersPane*`, `tpFiltersPane*`, `myRulesPane*`, `whitelistPane*`) is left in `storage.sync` and shares its quota.
- **Left out:** what an administrator set, window layout, debugging settings, statistics and, in Purgis Lite, the per-site modes without access to all sites (`masked`). A masked item keeps its record and is applied once it is available.
- **Restore and reset:** a restore counts as changes and is synced. A reset first turns the sync off on that computer, so that the other ones are not reset.
- **New settings:** a switch of Purgis Lite must be added to `SWITCH_MESSAGES`. A user setting of Purgis is synced unless listed in `localUserSettings`.
- **Open pages:** a change from another computer must not drop what is being edited, nor may saving undo that change. Purgis pages listen to the `settingsSynced` broadcast; Purgis Lite pages watch the storage or the `uBOL` channel, and its text editors merge with `merge-edits.js`.
