# Changelog

## Unreleased

## 0.46.0

- [CHANGE] You can leave a one-time €5 tip on Patreon from the Plan drawer or the sign-in and registration pages. PermaPlanner stays free. No subscription is required.

## 0.45.1

- [CHANGE] Added tests for merged plant profiles after garden export and import, and for custom growth values in connected apps.
- [FIX] The aerial map test now checks landmark corners so the focus outline cannot cause a false failure on Linux.

## 0.45.0

- [CHANGE] Link a custom species or cultivar to the catalog from Plants or Guilds. Preview the changes, choose which values to keep and confirm the link for all guilds. One undo reverses the link.
- [CHANGE] See the combined plant count before you merge matching profiles. Profiles with different customizations stay separate.
- [FIX] Renaming an imported plant now preserves nursery widths when the garden file omits the cultivar ID.

## 0.44.0

- [CHANGE] Create a missing species or cultivar from a guild search. Plants and Guilds use the same editor.
- [CHANGE] Edit a saved plant across all its guilds or replace it in one guild.
- [CHANGE] See how many plants an edit affects and which guilds use them. Restore catalog defaults one field at a time.

## 0.43.0

- [CHANGE] The Garden plants list shows the count and guilds for each saved plant type. Counts include plants without a map position. Unused types stay in the list with a count of zero.
- [CHANGE] Search by guild name or filter by guild and catalog status. Select a plant type to see each plant’s condition, growth phase and latest observation. Select a guild name to open that guild.
- [CHANGE] On phones, plant details open on a separate screen. Your search and filters stay in place when you return to the list.

## 0.42.0

- [CHANGE] Select catalog plants from a searchable list that groups cultivars by species.
- [CHANGE] Search saved garden plants by species or cultivar. Plants and Guilds show profile details when names match.
- [CHANGE] Create custom species and cultivars in Plants and select them in guilds. Set bloom and harvest months, mature width and years to maturity for Calendar and Future view.
- [CHANGE] Connected apps can read the bloom and harvest months, mature width and years to maturity for each saved plant when available.
- [DB] Garden format 13 adds optional plant profiles. Existing gardens keep their data and save revisions.

## 0.41.12

- [CHANGE] Move background image and opacity controls into the map feature. The reference line now reads onboarding progress directly from the onboarding store.

## 0.41.11

- [FIX] Update Erlang/OTP to 29.2.1 and 13 server dependencies. The dependency updates address 11 Hex security advisories.
- [CHANGE] Update Node.js to 26.15.1 and use PostgreSQL 18.7 in CI to match local development.
- [CHANGE] Registration now counts Unicode code points when it checks email and password lengths. A letter and a combining accent count as two code points.
- [CHANGE] Keep the 8 MB JSON limit. Plug can reject smaller documents with very detailed map boundaries if they exceed its memory limit. Multipart fields and files now have separate 8 MB limits. Background images still have a 3 MB limit.

## 0.41.10

- [FIX] Pin `cross-spawn` 7 to 7.1.2 and `minimatch` 11 to 11.0.28 to address four security alerts in the frontend development tools.

## 0.41.9

- [CHANGE] Group frontend code by feature and keep unit tests beside the code they test. The API client stays in its own folder.

## 0.41.8

- [CHANGE] The MCP connection screen shows which garden data an app can read. From Manage connections, you can return to the same consent request after revoking access.
- [CHANGE] Preview the connection screen with sample data at `/dev/mcp` on the Phoenix development server.

## 0.41.7

- [FIX] Garden import uses the standard file chooser on phones and desktops. You can select the same JSON file again after a failed import.

## 0.41.6

- [CHANGE] The server supplies the default name “Imported garden” when an imported file has no name before the `.json` extension.

## 0.41.5

- [CHANGE] The editor and MCP read only summary fields when listing gardens. Listing or creating share links now reads only the garden ID to check ownership.

## 0.41.4

- [FIX] The garden footer, guild view, and plant calendar use the same plant counts for harvest and bloom colors and tooltips. Trees of the same variety count together even when they come from separate plant records.
- [FIX] Guild badges count each plant once per function and layer, even when a saved record lists a trait twice.

## 0.41.3

- [FIX] The editor opens the garden you create or import without waiting for another garden list request.

## 0.41.2

- [FIX] The plant editor keeps your selected guild functions and layers when you change a plant’s name or icon before saving.

## 0.41.1

- [FIX] Opening a garden shows its layout and aerial image from the same saved revision, even when another device saves at the same time.

## 0.41.0

- [CHANGE] Install PermaPlanner on an iPhone or Android home screen. Tap the sprout icon to open the planner in its own window.

## 0.40.1

- [CHANGE] On small screens, tap the X beside the selected guild name to clear the selection from Details or Aerial.
- [FIX] Keyboard focus follows the edge of a landmark, path, or plot border at a fixed width as the map zooms.
- [FIX] Show the plant number beside its latest observation in a collapsed group. The observation form now rejects dates beyond year 9999 before you save the garden.

## 0.40.0

- [CHANGE] Record dated Flowering, Harvest, Care, and Note observations for a plant, a guild, or the whole garden. Calendar lists all observations, newest first, and shows older entries as you scroll.
- [DB] Garden document version 12 converts existing plant and guild notes to observations dated on the day of migration or file import.

## 0.39.1

- [CHANGE] Update the GitHub Actions that run tests, upload coverage and save browser reports.

## 0.39.0

- [CHANGE] Update the editor and server dependencies. The release uses Node.js 26, Elixir 1.20 and Erlang/OTP 29.
- [DB] Move the production database to PostgreSQL 18.6.

## 0.38.1

- [FIX] Swipe across an unselected feature to pan the aerial map. Tap a path or landmark to select it, then drag it to move it. A slight finger movement still counts as a tap.
- [FIX] Keep small landmarks and nearby paths reachable when resize handles overlap. Keep the handles for visible edges on screen.
- [CHANGE] Tap the path or landmark details heading to collapse the panel and reach the map beneath it. Reopen it from the map toolbar.

## 0.38.0

- [CHANGE] On small screens, open the guild list from the top bar and switch between Details and Aerial for the selected guild. The editor scrolls horizontally below 320 pixels.
- [CHANGE] Group the map tools beside Map settings. Use Season to open the garden calendar, which now starts collapsed on all screen sizes.
- [CHANGE] On small screens, show plant condition as a five-part ring. Expand a plant group to see its individual removal controls.
- [FIX] Drag the aerial map with one finger and pinch to zoom. Minimum zoom shows the whole map. Panning stops at the map edges.
- [FIX] Keep the selected guild in view when the screen rotates. A click without movement preserves that focus.
- [FIX] Keep edits within the map bounds. Use Map settings to recover off-map features or individual handles on oversized reference lines and plot borders. Recovery preserves calibration and supports undo.

## 0.37.1

- [CHANGE] Moved Future view into Map settings below Scale. Select Off to hide projections. The help button explains the slider.
- [FIX] Kept plant measurements inside the map and made smaller plants selectable under larger canopies in the same guild. Final shows when a mature size is unknown.
- [FIX] Kept Delete and drawing shortcuts from changing the map while using Map settings or the Plan menu. Holding Delete removes one plant placement.
- [FIX] Kept projected canopies and map controls visible in narrow and landscape guild layouts.
- [DB] Added common maple (field maple) and its Carnival, Elsrijk, and William Caldwell cultivars to the catalog.
- [DB] Added sycamore maple and Norway maple to the catalog, with two cultivars each.
- [DB] Corrected growth estimates for Annabelle, Haas' Halo, and White Dome smooth hydrangeas.

## 0.37.0

- [CHANGE] Add Future view to the aerial map and guild layouts. Preview tree and shrub spread at 1–10, 15 or 20 years. Select Final to see each plant at its typical mature width. Each plant can use a width from its nursery label.
- [CHANGE] Hover over or select a plant to see its diameter and radius beside its current canopy. The label shows the projected size in Future view.
- [DB] Add sourced mature widths for named catalog plants, published maturity periods for trees and shrubs where available, and apple rootstock widths.

## 0.36.0

- [CHANGE] Toggle plant labels in the guild layout and reveal hidden labels on hover or keyboard focus. Placement pins show each plant's status and provide accessible descriptions.
- [CHANGE] Remove individual plants from any guild view and expose plant placement coordinate conventions in MCP garden responses.
- [FIX] Draw new plant canopies from a fixed top-left corner and keep aerial guild and plant labels above map graphics.

## 0.35.0

- [CHANGE] Arrange individual plants in a guild closeup with organic tree, shrub, and plant canopies. Select plants from the guild card, draw their canopies, move and resize placements, and remove placements without deleting individuals. Placement edits support undo/redo.
- [CHANGE] Share the sidebar and guild card between aerial and layout routes, with animated pan and zoom transitions that respect reduced-motion preferences and restore the aerial position.
- [CHANGE] Label plants in guild layouts and optionally show aerial plant names at maximum zoom, replacing guild names only when plant labels are visible.
- [FIX] Keep small selected plants draggable, prevent size jumps when resizing, and move plant graphics and labels with guild drag previews.
- [DB] Upgrade garden documents to version 11 with explicit plant placement. New individuals and legacy automatic 16×16 placeholders remain unplaced; stored gardens and imported files retain plant details and non-placeholder layouts.

## 0.34.0

- [CHANGE] Add paths with all drawing brushes, shape editing, and undo/redo.
- [CHANGE] Store paths in document version 10 and preserve older gardens through migration and file import.

- [FIX] Keep map tools and shape editors accessible on narrow screens.

## 0.33.0

- [CHANGE] Separate map features from path, polygon, and bounding-box brushes; all three brushes work for guilds, landmarks, and the plot border.
- [CHANGE] Hold Shift to lock path strokes to the nearest horizontal or vertical axis.
- [CHANGE] Save all feature outlines as paths in document version 9, preserving old shapes through database and local-file conversion.

- [CHANGE] Show icons alongside the guild, landmark, and plot-border labels.
- [FIX] Apply pending local database migrations during dev startup so existing landmarks load correctly.

## 0.32.1

- [DB] Added Bluebeard (Caryopteris × clandonensis) to the catalog, with Heavenly Blue, Dark Knight, and Worcester Gold cultivars.

## 0.32.0

- [FIX] Keep plant labels consistent across editing, saving, exports, and reloads.
- [FIX] Preserve undo for edits made immediately after loading a garden and discard pending image pastes when a document is replaced.
- [CHANGE] Make map drawing, editing, moving, and merging mutually exclusive through shared interaction state.
- [CHANGE] Bound undo history to the latest 100 edits and share snapshots between adjacent edits.
- [CHANGE] Separate guild summaries from editor state, expose readonly plan views, and centralize saved garden metadata.

## 0.31.6

- [FIX] Preserve disconnected guild regions and intentional holes as separate saved boundaries, eliminating connecting-line artefacts.
- [CHANGE] Smooth new guild brush strokes and simplify boundaries in the browser before saving.
- [CHANGE] Migrate garden documents to version 8 using the same geometry conversion as legacy file imports.

## 0.31.5

- [FIX] Make recovery-code consumption and TOTP setup atomic under concurrent requests.
- [FIX] Give authentication bootstrap one owner and ignore stale authentication and garden-share responses.
- [FIX] Reject duplicate document IDs and dangling plant references on save and import.
- [CHANGE] Give the map a single pointer-based guild brush and remove obsolete scene coordinates and rectangle state.
- [FIX] Prevent deletion of plants used by guilds, and allow different share links to be revoked concurrently.

## 0.31.4

- [FIX] Enforce a 3 MB background image limit on the server for saves and imports, and reduce the request limit to 8 MB.
- [FIX] Preserve HTTP error statuses for non-JSON responses so save failures show the appropriate recovery message.

## 0.31.3

- [FIX] Reduce background-save memory use with multipart image uploads and avoid reloading the image after saving.
- [FIX] Validate pasted backgrounds against a 3 MB limit and preserve the current background when a paste is rejected.
- [FIX] Show a dismissible error toast with retry when a garden save fails.
- [FIX] Prevent sidebar layout changes from moving landmarks during selection, and keep rotation and resize handles above other map objects.

## 0.31.2

- [CHANGE] Upgrade the production runtime and CI to Elixir 1.20 and Erlang/OTP 29.

## 0.31.1

- [FIX] Allow garden saves with larger background images by raising the JSON request limit to 16 MB, and return a proper error when that limit is exceeded.

## 0.31.0

- [CHANGE] Add an optional polygon plot border with corner editing, deletion, undo/redo, and JSON import/export. New gardens start without a border.
- [DB] Upgrade garden documents to version 7, preserving existing data and adding an empty plot border.

## 0.30.1

- [DB] Added common periwinkle (Vinca minor) to the catalog, with Bowles's Variety, Gertrude Jekyll, and Ralph Shugert cultivars.

## 0.30.0

- [CHANGE] Add two-finger touchpad panning and smooth pinch zoom to the aerial view, including Safari gesture support. Use Ctrl+wheel to zoom with a mouse.
- [FIX] Keep touchpad panning accurate after resizing and allow panning immediately after a middle-button drag.

## 0.29.1

- [CHANGE] Separate admin garden details from inventory with shared authorization and admin layout.
- [FIX] Deduplicate admin plant entries by reference before resolving catalog names and legacy fallbacks.
- [FIX] Handle malformed admin query parameters and stale inventory events without crashing.

## 0.29.0

- [CHANGE] Let admins open gardens to view guild names and distinct plant names, without quantities, notes, growth stages, condition, or layout details.

## 0.28.0

- [CHANGE] Add a read-only Phoenix LiveView admin dashboard at `/admin` with user and garden totals, searchable paginated tables, and a persistent admin banner styled to match the app.
- [CHANGE] Restrict admin access to configured existing accounts with completed TOTP; keep the dashboard out of app navigation and return 404 for unauthorized requests.
- [CHANGE] Support ignored development-only admin configuration and proxy LiveView connections through the local frontend server.

## 0.27.0

- [FIX] Keep map selection and Delete targeting consistent across route changes; share captured pointer handling across landmark, guild, and scale drags.
- [DB] Migrate stored documents atomically while preserving revisions and geometry.
- [CHANGE] Add independent map-label toggles for guild and landmark names, remembered in the browser, with smaller labels that grow to a capped size when zooming.
- [CHANGE] Refine parchment panels and map controls, with locally hosted Lora headings and Source Sans 3 text.
- [CHANGE] Add selectable map scale units and named rectangle landmarks with movement, resizing, rotation, and undo/redo.
- [CHANGE] Expose landmarks, scale units, and coordinate conventions through MCP garden and guild reads.
- [DB] Upgrade garden documents to version 6, preserving existing scale values with an unspecified unit and supporting version 5 file imports.

## 0.26.2

- [DB] Added the mulcher role to hazelnut for its coppiced wood and pruning material.

## 0.26.1

- [DB] Added greater snowdrop, false spirea, sea buckthorn, hybrid mahonia, flowering quince, firethorn, dappled willow, and broom to the catalog, with named cultivars.
- [DB] Added December white spruce, Madame Lemoine and Lavender Lady lilacs, and Mirabelle de Nancy, Opal, and Topend Plus plums to the catalog.

## 0.26.0

- [CHANGE] Add four read-only MCP tools for listing gardens, reading saved garden and guild details, and searching the plant catalog.
- [CHANGE] Add self-hosted OAuth sign-in, consent, and connection revocation, with predefined registrations for ChatGPT, Claude, Cursor, VS Code, and Gemini CLI.
- [DB] Store OAuth grants and hashed credentials with expiring access, refresh-token rotation, and replay revocation.

## 0.25.16

- [FIX] Validate garden documents on every write and reject competing saves atomically, including background image changes.
- [FIX] Keep map-scale drag previews outside saved state, discard cancelled gestures, and commit scale and onboarding changes together.
- [FIX] Complete list and bootstrap loading independently of garden activation; discard obsolete image loads and clipboard reads.

- [CHANGE] Add the repo-local ship-it skill for versioning, release commits, pushes, and Fly deployment.

## 0.25.15

- [FIX] Group successive keyboard slider adjustments into one undoable change, with undo and redo available while a slider is focused.
- [FIX] Keep the map calibration completion message timer independent of saved state and undo history.
- [FIX] Cancel map interactions cleanly when switching tools, changing selection, or leaving the view; ignore map shortcuts while editing fields and enforce brush size limits.
- [CHANGE] Centralize editable plan state so saving, dirty tracking, and undo share the same state owner.

## 0.25.14

- [DB] Added herbaceous peony (Paeonia lactiflora) with Sarah Bernhardt, Duchesse de Nemours, and Bowl of Beauty cultivars and May–June flowering.

- [DB] Correct cultivar taxonomy for comfrey, White Lisbon onion, birches, hibiscus, Miss Kim lilac, and paperwhite narcissus; remove misleading shared species names from mixed groups.
- [DB] Give Heritage and Fall Gold raspberries autumn harvest periods, classify hardy hibiscus as herbaceous, and clear harvest and edible/pollinator roles for sterile snowball viburnum.

- [CHANGE] Rename fruiting to harvest across the plant catalog, calendars, summaries, and tooltips to cover all crop types.

## 0.25.13

- [FIX] Focus the species and cultivar field and select its current text when editing an existing plant in guild details or the Plants page.
- [CHANGE] Adjust the selected guild workspace to 40% details and 60% aerial map, preserving the animated transition and full-width map when no guild is selected.

## 0.25.12

- [CHANGE] Add matching icons and consistent styling to Undo, Redo, Add guild, and Save; use compact icon-only Undo and Redo controls with accessible labels.

- [DB] Added florist's cyclamen (Cyclamen persicum) with Sierra Fuchsia, Metis Victoria, and Ashwood Silver Leaf cultivars and winter–spring flowering.

## 0.25.11

- [CHANGE] Remove obsolete guild-view wrappers, unused navigation styles, and the duplicate plant icon list; keep existing coverage on the underlying components.
- [CHANGE] Simplify shared header search bindings, map-tool permissions, selection logic, and event listener lifecycles.

- [FEATURE] Combine guild details and the aerial map in one Guilds view, retaining the guild sidebar and animating the details panel between hidden and one third of the main area.
- [FEATURE] Consolidate navigation, breadcrumbs, search, and actions into one header with labeled navigation icons.
- [FEATURE] Add an animated plan sidebar with two-column JSON and sharing actions, an aligned close button, and account links at the bottom.
- [FEATURE] Move map scale and background opacity into a collapsible, animated map settings panel with sage sliders and translucent backgrounds.
- [FIX] Populate the plant icon picker from the complete icon catalog so new icons are always available.
- [FIX] Ignore the map Delete shortcut while editing text fields.
- [CHANGE] Show fewer calendar cards per row at each responsive breakpoint.

- [FIX] Use distinct raspberry, Yamlina, goji, currant, and elderflower icons instead of blueberry placeholders.

- [FIX] Give mulberry its own elongated clustered fruit icon.

- [FIX] Give blackberry a dedicated dark purple clustered berry icon.

- [FIX] Give haskap its own elongated blue berry icon while retaining the round blueberry icon.

- [FIX] Correct the strawberry silhouette to taper downward beneath a green leafy cap.

- [FIX] Redraw the apple icon with a red, notched silhouette, stem, and green leaf.

- [FIX] Replace the small berry cluster used by haskap and other berries with one large blue berry.

- [FIX] Give the shared herb icon a broader green leaf silhouette that stays legible at small sizes.

- [FEATURE] Add optional notes to individual guild plants, with inline editing and undo support.

## 0.25.10

- [DB] Added Lawson's cypress (Chamaecyparis lawsoniana) to the catalog with Ellwoodii, Ellwood's Gold, and Columnaris cultivars
- [FIX] Restore the missing left halves of the evergreen icon's foliage tiers

## 0.25.9

- [DB] Added spring crocus (Crocus vernus) to the catalog with Pickwick, Flower Record, and Jeanne d’Arc cultivars and March–April flowering periods

## 0.25.8

- [DB] Added hosta to the catalog with June, Patriot, and Sum and Substance cultivars and flowering periods

- [DB] Added hellebore (Helleborus × hybridus) to the catalog with Quintessa Wine, SP Anja Oudolf, and SP Conny cultivars and flowering periods

- [DB] Added missing bloom or fruit periods for 10 catalog plants and all 30 cultivars through inherited defaults and cultivar-specific overrides

- [DB] Added houseleek, white spruce, Mexican orange blossom, tree peony, Chinese silver grass, and Highclere holly to the catalog with three cultivars each, including dwarf white spruces, Vínová poloplná, Missmini, and Golden King

## 0.25.7

- [DB] Added bigleaf, panicle, smooth, and oakleaf hydrangeas to the catalog with three cultivars each

## 0.25.6

- [DB] Added Abraxas rosemary (Salvia rosmarinus) to the catalog
- [DB] Added Hebe (Veronica pinguifolia) to the catalog with the Green Feeling Sutherlandii cultivar
- [DB] Added Clematis to the catalog with Jackmanii, Nelly Moser, and The President cultivars
- [DB] Added Heather (Calluna vulgaris) to the catalog with Dark Beauty, Silver Knight, and Firefly cultivars

## 0.25.5

- [DB] Added Paulownia (Empress tree) to the catalog with Hulsdonk, Fast Blue, and Shan Tong cultivars

## 0.25.4

- [DB] Added Pampas grass (Cortaderia selloana) to the catalog with Rosea, Pumila, and Highfield Pink cultivars

## 0.25.3

- [DB] Added Seed-grown (unknown variety) peach to the catalog
- [DB] Added Italian aster (Aster amellus) to the catalog with King George, Brilliant, and Blue King cultivars
- [DB] Added Golden rain tree (Koelreuteria paniculata) to the catalog with Fastigiata, September, and Rose Lantern cultivars

## 0.25.2

- [REFACTOR] Centralize garden activation, bootstrap, reset, and save lifecycle state in the garden session store
- [FIX] Ignore stale garden loads, list refreshes, and save results after switching or resetting the active garden

## 0.25.1

- [REFACTOR] Render garden share summaries from the current guild model and share server summary generation between HTML and JSON responses
- [TEST] Verify client and server share summaries against shared fixtures covering labels, empty values, and HTML escaping

## 0.25.0

- [REFACTOR] Remove frontend migration runners; export the existing merged backend document format
- [FIX] Convert downloaded files with split guild geometry at the frontend import entry point, preserving guild and plant positions by ID

## 0.24.2

- [REFACTOR] Consolidate undo and redo replay logic while preserving history behavior

## 0.24.1

- [REFACTOR] Simplify search highlight range calculation to a single pass while preserving highlighting behavior

## 0.24.0

- [FEATURE] Sort plants in the selected guild detail card by name or layer, with optional layer grouping
- [TWEAK] Order layers from highest to lowest: overstory, understory, vine, shrub, herb, ground cover, and root; place unassigned plants last
- [REFACTOR] Extract reusable radio button group and toggle button components with accessible states and disabled support

## 0.23.1

- [TWEAK] Replace the guild merge text button with a circular icon beside the aerial-map remove button; tighten button spacing and separate controls from map dimensions
- [TEST] Assert ordered action labels instead of SVG markup and sibling relationships; document this guideline in the testing skill

## 0.23.0

- [FEATURE] Merge guilds by selecting a source in the list and a target in the list or aerial map, with confirmation, a merge cursor, and Escape to cancel
- [FEATURE] Guild merges combine aerial areas and plant contents, join names and notes with `+`, and support undo/redo
- [FIX] Preserve separate aerial areas and holes when joining or subtracting guild paths, without drawing connecting lines between them
- [DB] Added American sweetgum (Liquidambar styraciflua) to the catalog with Worplesdon, Slender Silhouette, and Rotundiloba cultivars
- [DB] Added Sweet chestnut (Castanea sativa) to the catalog with Marron de Lyon, Gros Merle, and Paragon cultivars

## 0.22.2

- [REFACTOR] Split the guild card into `GuildEditor`, list row, season strip, and `useGuildCardModel`; removed leftover GitHub OAuth/sync and shard migration paths
- [REFACTOR] Garden store is mutations-only over the plan document; aerial hover UI lives in `useGuildHover`
- [REFACTOR] Aerial brush edit and guild move extracted from `GardenGuild` into dedicated path helpers
- [TWEAK] Playwright e2e covers moving a placed guild bed with the Move tool

## 0.22.1

- [FIX] Aerial map wheel zoom keeps a stable anchor during trackpad bursts instead of following cursor movement
- [FIX] Middle-mouse pan no longer jumps at the background edge or drifts after release; wheel zoom is suppressed during and briefly after panning (including rapid consecutive pans)
- [FIX] Guild move and draw-box drags use pointer coordinates instead of stale scene cursor position

## 0.22.0

- [FEATURE] Aerial map toolbar with separate **Select** (`V`), **Edit brush** (`B`), and **Move guild** (`M`) tools; brush and move are disabled until a guild is selected

## 0.21.5

- [TWEAK] Vitest component tests use `@testing-library/jest-dom` (`toBeVisible`, `toBeInTheDocument`, etc.) with `waitFor` + `getBy*` / `queryBy*` assertion patterns

## 0.21.4

- [FEATURE] Plan sidebar **Copy guild JSON** copies the public share JSON payload (garden name, guilds, and summary) to the clipboard

## 0.21.3

- [TWEAK] Guild list scrolls to the selected guild on the Aerial and Guilds tabs, including when switching tabs with the same selection

## 0.21.2

- [DB] Removed duplicate Latin from catalog display names (garden sage, nectarine, kidney weed, and several cultivars) where `name_latin` already supplies the binomial

## 0.21.1

- [DB] Added Baby's breath (Gypsophila paniculata) with Starflakes, Bristol Fairy, and Festival Star cultivars
- [DB] Added black chokeberry (Aronia melanocarpa) with Viking, Nero, and McKenzie cultivars

## 0.21.0

- [FEATURE] Sign-in completes 2FA setup when the account has not confirmed TOTP yet (QR code, manual secret, recovery codes)
- [REFACTOR] Plan save coordinator targets Permaplanner cloud only; removed the multi-integration save plug-in layer
- [REFACTOR] Removed persisted local file-handle binding (IndexedDB); JSON import always opens the file picker
- [REFACTOR] Removed GitHub import from the garden setup screen
- [TWEAK] Plan sidebar shows save status inline without a collapsible “Permaplanner cloud” section
- [DB] Dropped `import_source` from gardens; imports are local JSON files only
- [FIX] Autosave stops retrying after a failed save until the next edit or a manual save

## 0.20.3

- [TWEAK] Calendar plant list sorts by total plants, then unique cultivars (both descending)

## 0.20.2

- [FIX] Share links use the current site origin instead of `localhost` in deployed apps

## 0.20.1

- [DB] Added Aurora haskap cultivar; corrected haskap bloom (Apr–May) and fruit (Jun–Jul) calendars for species and existing cultivars (Berry Blue, Indigo Gem, Borealis, Tundra)

## 0.20.0

- [REFACTOR] Phoenix app moved from `server/` to the repo root (`lib/`, `config/`, `priv/`, `test/`, `mix.exs`) so Elixir and frontend share one project directory
- [TWEAK] npm scripts, CI, Dockerfile, and docs run `mix` from the root; merged `.gitignore` for frontend and Elixir build artifacts

## 0.19.0

- [FEATURE] Public garden share links: create from the plan menu, list existing links, revoke when no longer needed
- [FEATURE] Share page at `/share/:id` renders a plain-text guild overview (HTML generated on each request from the saved garden)
- [REFACTOR] GitHub backup sync no longer writes `viewer.html` to the sync repo (sharing is handled by the Phoenix app instead)
- [DB] Postgres `shares` table links a garden to a public share id (no HTML stored in the database)

## 0.18.0

- [TWEAK] Guild cards not placed on the aerial map use a warmer parchment background so they stand out from placed guilds
- [DB] Expanded plant catalog: added jujube, purpletop vervain, snapdragon, sunflower, night-scented stock, bunching onion, hyssop, English lavender, common mallow, watermelon, magnolia, Indian lilac (neem), and fir (Nordmann fir); cultivars Blauhilde (pole bean), Blues (hyssop), Mandala Silver / Berggarten / Purpurascens (garden sage), and Caldesi 2010 (nectarine); optional `name_latin` for search; English-first display names with Latin on species/cultivar only when distinct
- [FIX] Guild list sidebar no longer shows a horizontal scrollbar when plant badge labels are long
- [FEATURE] Replace Node production server with a Phoenix app (GitHub OAuth token proxy and SPA static hosting)
- [REFACTOR] Local dev runs Phoenix and Vite together; Vite proxies `/api` to the Elixir server
- [TWEAK] Phoenix code reloader enabled in dev
- [TWEAK] asdf toolchain (`.tool-versions`, prebuilt Erlang on macOS, `npm run install:toolchain`)
- [TWEAK] README development and deploy notes; CI runs server ExUnit tests
- [FIX] GitHub OAuth proxy forwards GitHub response headers correctly (Req list-valued headers)

## 0.17.0

- [FEATURE] Open an existing garden from GitHub: browse backed-up plans in your sync repo, restore the one you pick, then choose where to save a local copy
- [FIX] GitHub pull restores aerial map data (guild layout, map scale, and background image) instead of guild list content only
- [FIX] Open from GitHub saves locally only and does not re-push to the remote backup while binding the file

## 0.16.0

- [FIX] GitHub save force-updates `main` after each push so branch races no longer fail the ref step; removed pre-push remote timestamp conflict check so the in-app save queue can overwrite the backup tip

## 0.15.0

- [DB] Added service tree (Sorbus domestica) to the catalog
- [DB] Added Josta jostaberry cultivar
- [DB] Added oregano to the catalog
- [DB] Added Meteor sour cherry cultivar
- [DB] Added kiwi and hardy kiwi (kiwiberry) to the catalog
- [DB] Added Judas tree (Cercis siliquastrum) to the catalog
- [FEATURE] Undo and redo for plan edits (guilds, plants, map scale, background opacity, reference line, and related aerial onboarding steps)
- [FEATURE] Undo and Redo buttons in the guild tab header
- [FEATURE] Undo with ⌘Z / Ctrl+Z; redo with ⌘⇧Z / Ctrl+Shift+Z or Ctrl+Y (skipped while typing in a field)
- [TWEAK] Autosave waits 5 seconds after the last edit (leading edge saves soon after editing starts; trailing edge saves again after a pause)

## 0.14.0

- [REFACTOR] Plan save tracking no longer uses a content digest; edits mark all linked destinations unsaved and autosave flushes every linked integration together
- [FIX] GitHub save conflicts compare the remote commit timestamp (loaded when the plan opens, checked before push, kept in memory) instead of retrying branch ref updates to overwrite
- [FIX] GitHub sync no longer stores remote save timestamps in localStorage
- [FIX] "Save plan" always writes the local file and pushes to GitHub when connected, even if nothing changed since the last save
- [TWEAK] Autosave waits 20 seconds after the last edit (leading edge saves soon after editing starts; trailing edge saves again after a pause)
- [FIX] GitHub conflict message directs you to pull remote instead of pushing to overwrite

## 0.13.1

- [DB] Added globe artichoke, leaf celery (Par-Cel), Swiss chard (Rhubarb Chard), kidney weed, white willow, lamb's lettuce, and wild rocket to the catalog
- [DB] Added Geisha Girl calendula and Orange Flame French marigold cultivars

## 0.13.0

- [FEATURE] Privacy statement at `/privacy` (local-first data, GitHub sync, Fly.io hosting, and EEA/UK rights)
- [FEATURE] Privacy links on the plan setup gate and in the plan drawer
- [REFACTOR] Plan save coordinator fans out autosave to linked destinations (local file, GitHub) with per-integration status in the plan drawer
- [FIX] Serialize all plan saves (local file then GitHub, one job at a time) to avoid concurrent GitHub push conflicts
- [FIX] Plan save status uses content digest (baseline on load) so refresh no longer shows false "unsaved" or spurious GitHub pushes
- [FIX] "Save plan" no longer forces a GitHub push when the plan is unchanged; digest matches on-disk export shape
- [FEATURE] Persist aerial onboarding progress in the plan file (and GitHub `config.json`), not browser local storage
- [DB] Plan format v5: `onboardingState` on monolithic saves and config shard; existing plans default to `done`
- [FEATURE] Expandable save destinations in the plan drawer (timestamps, GitHub links, retry on failure)
- [TWEAK] Pin the season calendar to the bottom of guild list cards in browse mode
- [FIX] Size guild list rows to their content instead of stretching cards to fill the viewport
- [FIX] Align Plants, Functions, and Layers section titles with Season and Note on the guild detail card

## 0.12.1

- [TWEAK] Keep ESLint `vue/html-indent` and `vue/html-closing-bracket-newline` enabled; document matching Prettier options in `.prettierrc.mjs` and `eslint.config.mjs` instead of disabling those rules via `eslint-config-prettier`
- [TWEAK] Reformat Vue templates so Prettier and ESLint agree (block content inside wrapped tags; small script helpers for long attributes)
- [REFACTOR] Remove dead code (`isCalendarRoute`, unused Playwright helper) and inline or unexport single-use helpers across app and sync modules
- [REFACTOR] Drop unused `focusSearch` return from search-focus hotkey composable

## 0.12.0

- [DB] Updated Drogana Yellow sweet cherry cultivar name and phenology (late May bloom, late June–early August fruit)
- [DB] Set distinct bloom and fruit calendars for Amaty, Apistar, Carmeliter Reinette, and Francuska kožarka apples
- [DB] Verified sweet and sour cherry cultivar phenology; added overrides where cultivars differ from species defaults
- [DB] Verified apricot cultivar phenology (early Korai piros, late-blooming Tilton/Goldcot, extended Moorpark harvest)
- [FEATURE] Calendar tab: browse garden plants by species with search, cultivar and instance counts, aggregated season calendar, and per-cultivar condition and calendars
- [FEATURE] Search guilds by name, plants, and notes on the Guilds tab (fuzzy match via Fuse.js; name ranked above plants and notes)
- [FEATURE] Highlight matched text in the guild list while searching
- [TWEAK] Focus guild and calendar search with ⌘F / Ctrl+F or `/` (platform-specific hint in the search placeholder)

## 0.11.4

- [FEATURE] Generate a static GitHub Pages guild viewer per garden at `plans/<garden>/viewer.html` (plain-text guild content baked into HTML for LLM-friendly sharing)
- [FEATURE] Link to the GitHub Pages guilds view from the GitHub backup sidebar
- [FIX] Keep the remote backup timestamp after a page refresh
- [FIX] Resolve guild plant names from plant records when saving locally and to GitHub (avoid stale "Plant" labels)

## 0.11.3

- [FEATURE] Per-guild notes in guild details (plain text with line breaks and indentation)

## 0.11.2

- [TWEAK] Explain which private GitHub repo is created or reused when connecting

## 0.11.1

- [FIX] Keep guild selected when refreshing on a `/guilds/:id` or `/aerial/:id` URL

## 0.11.0

- [FEATURE] Icon theme
- [FEATURE] Color theme
- [DB] Added elderberry, asparagus, pole bean, bush bean, and pinks (Dianthus) to the catalog
- [TWEAK] Add/Remove buttons on plants

## 0.10.0

- [FEATURE] Improve card layout, edit plants

## 0.9.0

- [FEATURE] Further layout improvements

## 0.8.0

- [FEATURE] Show guild size in card, iconize buttons, format code, add style skill

## 0.7.1

- [DB] Added Carmeliter Reinette apple cultivar and Loch Ness blackberry cultivar to the catalog
- [FEATURE] Confirmation prompt when deleting guild

## 0.7.0

- [FEATURE] New app layout

## 0.6.0

- [FEATURE] Restructure github json to be more LLM friendly
- [FIX] Syncing to github improvements
- [DB] Added coneflower, viburnum, and aubrieta to the catalog

## 0.5.0

- [FEATURE] Migration support
- [DB] Bunch of new plants added
- [REFACTOR] E2E passes again

## 0.4.3

- [DB] Aprisali appricot
- [DB] Larkspur
- [DB] Goumi

## 0.4.2

- [FIX] Allow cultivar to unset species phenology
- [FEATURE] Add rosehip, ornamental rose, curry plant

## 0.4.1

- [FEATURE] Add thyme to plant catalog
- [FEATURE] Add apistar apple cultivar
- [FEATURE] Add narcisus to database

## 0.4.0

- [FEATURE] App footer session with aggregated blooming and fruiting calendar

- [FEATURE] Use combobox for plant selection

## 0.3.0

### A full revamp of the UI.

- The app is now primarily a guild manager with aerial view and location being secondary.
- Github Sync has been added
- Local save approachg as been improved
- Plant designer has been removed
- Global plant database has been added, with the option of extending locally

## 0.1.0

- [FEATURE] allow adding plants to garden bed
- [REFACTOR] Deduplicate drawing code
