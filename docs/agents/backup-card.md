# Backup Card

The backup, restore and reset buttons of both settings pages sit in one `.backupCard`. Other dashboard parts are in [Dashboard components](dashboard-components.md).

- **Shared code:** each edition's HTML marks its buttons with `data-backup-action`, and `src/js/shared/backup-card.js` handles file picking, the reset confirmation, the note under the card and the optional busy state (Purgis Lite only).
- **Edition code:** what is saved and how a file is validated stay in each edition's `settings.js`, because the backup formats differ.
- **Wording:** both editions word the buttons the same ("Back up…", "Restore…", "Reset to default settings…").
- **Restore:** both check that the file is a backup, ask before it overwrites the settings, and report a refused restore in a note under the card (`#backupNote`) instead of a dialog. Both show `restoreFailed` when the restore itself fails; Purgis has a second message for a failure after its storage was wiped (below).
- **Refusals differ:** Purgis Lite says `restoreInvalidFile` for any file it cannot read or accept, while Purgis has one sentence per cause (`restoreWrongType`, `restoreUnreadable`, `restoreInvalidFile`).
- **Failure in Purgis:** it learns of a failed restore from the `error` in the background page's answer to the restore message. A restore that succeeds restarts the extension, so no answer comes back. `restoreUserData()` in `messaging.js` checks the data before it wipes the storage, so unusable data changes nothing. A failure after the wipe leaves the storage partly written while memory holds the old state, so the extension restarts after 5 seconds to make both agree; the answer carries `restarting: true` and the note shows `restoreFailedRestart`. Keep new checks before the wipe.
