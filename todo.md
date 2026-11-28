# PermaPlanner project tracker

## Architecture review

- [ ] 6. Remove the `LegacyImport` and `LocalFile` forwarding modules. Have the import controller supply the default name and call `Gardens.create_garden` directly. Keep the current validation responses.

## Observation drafts and sync

- [ ] Save drafts and pending observations on the phone. Keep them when the grower switches apps or restarts the app. Show “Saved on this phone” until the server confirms the save, then show “Synced.”
- [ ] Open the last garden offline with its aerial image, plants, and observation history. When the phone reconnects, sync each observation once and preserve edits from other devices.
  - To verify sync, record an observation in airplane mode. Close and reopen the app. Check that the observation is still there. Reconnect and verify that exactly one copy appears on the laptop.

## Mobile imports and browser checks

- [ ] Add a standard file input for garden imports when the mobile browser does not support the file picker API.
- [ ] Add WebKit browser coverage. Check key flows on a real iPhone and Android phone, including installation, launch, and garden import.

## Tasks and reminders

- [ ] Create tasks for a plant, a guild, or the whole garden. Let growers create a follow-up task from an observation.
- [ ] Support optional reminders and recurring tasks.
- [ ] Show weekly tasks in Calendar, grouped by guild. Include overdue tasks.
- [ ] Let the grower record a Care observation when they complete a task.
