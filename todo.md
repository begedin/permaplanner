# PermaPlanner project tracker

## Plants inventory and custom plants

### Phase 2. Searchable inventory

- [ ] Show the count and guilds for each saved plant type in the grouped Garden plants selector. Count individuals in guilds even before map placement. Keep unused types available with a count of zero.
- [ ] Add guild search and filters for guild and catalog status. Show individuals by guild with condition, growth phase, latest observation and a link to the guild. Use a separate detail screen on phones. Keep the search and filters on return.

### Phase 3. Shared plant editor

- [ ] Let growers create a missing species or cultivar directly from a guild search. Use the same editor in Plants and Guilds.
- [ ] Show the scope of edits and let growers restore each catalog default for names, icons, functions, layers, bloom and harvest months, mature width and years to maturity.

### Phase 4. Catalog adoption

- [ ] Offer **Use catalog entry** for a custom plant. Suggest possible matches and allow manual search. Preview changes and the number of individuals and guilds affected. Use catalog defaults unless the grower selects values to keep. Require confirmation.
- [ ] Apply the link across the garden in one undoable edit. Preserve individual IDs, guilds, positions, canopy sizes, nursery widths, condition, growth phase and observations. If the garden already uses the same catalog entry, preview the combined count. Combine only equivalent entries and keep distinct customizations separate.

### Phase 5. Integration checks

- [ ] Verify a missing species and a missing cultivar on desktop and phone. Use each in two guilds, link it to a catalog entry, undo and redo, save and reload, then export and import. Check labels, counts, Calendar, Future view, connected apps and observation history. Include an existing garden with customized plants.

## Observation drafts and sync

- [ ] Save drafts and pending observations on the phone. Keep them when the grower switches apps or restarts the app. Show “Saved on this phone” until the server confirms the save, then show “Synced.”
- [ ] Open the last garden offline with its aerial image, plants, and observation history. When the phone reconnects, sync each observation once and preserve edits from other devices.
  - To verify sync, record an observation in airplane mode. Close and reopen the app. Check that the observation is still there. Reconnect and verify that exactly one copy appears on the laptop.

## Mobile imports and browser checks

- [ ] Add WebKit browser coverage. Check key flows on a real iPhone and Android phone, including installation, launch, and garden import.

## Tasks and reminders

- [ ] Create tasks for a plant, a guild, or the whole garden. Let growers create a follow-up task from an observation.
- [ ] Support optional reminders and recurring tasks.
- [ ] Show weekly tasks in Calendar, grouped by guild. Include overdue tasks.
- [ ] Let the grower record a Care observation when they complete a task.
