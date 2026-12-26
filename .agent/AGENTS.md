# Race Coordinator 2 Agent Rules

## SQLite Database Engine
Race Coordinator 2 uses embedded SQLite (`sqlite-jdbc`) for all persistent data storage. MongoDB has been completely removed.

## UI Localization
- **Localize all UI text**: Any new text added to the UI must be localized across all supported languages (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt` in `client/src/assets/i18n/`).

## Test Coverage Quality Gates
- **Add unit tests for all changes**: For every change made, add client and/or server unit tests as appropriate to cover the modifications and new functionality.
- **Never lower test coverage thresholds**: The AI agent must never unilaterally reduce code coverage minimum thresholds (e.g. in `server/pom.xml`, `client/karma.conf.js`, or any CI configuration) to make tests pass or resolve coverage gate failures.
- **Add tests instead**: If coverage falls below the configured limits, the agent must write new unit or integration tests to satisfy and exceed the required coverage.
- **Explicit user approval required**: If the coverage values are ever deemed too tight or need reduction, the agent must not reduce them automatically. The decision must be brought to the user for careful review and explicit approval first.

## Code Quality & Length Limits (No Length Suppressions)
- **Do not suppress length limits**: The AI agent must NEVER add length check suppressions in Java (e.g., `@SuppressWarnings("checkstyle:FileLength")`, `@SuppressWarnings("checkstyle:MethodLength")`, `@SuppressWarnings("FileLength")`, `@SuppressWarnings("MethodLength")`) or TypeScript/JavaScript (e.g., `/* eslint-disable max-lines */`, `/* eslint-disable max-lines-per-function */`).
- **Refactor instead**: When a file, class, method, or function exceeds length limits or triggers length linter warnings, the agent must refactor the code by decomposing large methods into helper functions, extracting classes/services/components, or splitting responsibilities into smaller modules.

## Visual & Screendiff Testing (Docker Preferred, Native Mode Supported)
- **Do not run screendiff suite by default**: Unless new screendiff tests are added or explicitly requested by the user, do not run the screendiff test suite. They take too long and require a developer to review the images before accepting new baselines. Instead, include a reminder in the manual verification / testing steps to run the screendiff tests.
- **Run screendiffs inside Docker for canonical baselines**: All official Playwright visual snapshot generations must be executed inside the Linux Docker container via `./run_client_screendiff_tests.sh` (or `run_client_screendiff_tests.ps1`) to ensure 100% pixel-identical rendering with CI.
- **Native Host Mode (`-Native` / `--native`)**: For environments where Docker cannot run (e.g. Windows VMs or environments without Docker Desktop), developers can execute tests natively on host Chromium using `./run_client_screendiff_tests.sh --native` or `.\run_client_screendiff_tests.ps1 -Native` to visually inspect rendered UI in the Playwright HTML report.
- **Always run screendiffs non-interactively (`CI=1`)**: When executing visual / screendiff tests in Docker (`./run_client_screendiff_tests.sh`), always pass `CI=1` (or `--no-report`), e.g., `CI=1 ./run_client_screendiff_tests.sh ...`, to ensure Playwright's interactive HTML report server never launches or hangs the terminal on test failures or snapshot diffs.
- **Pass Playwright flags directly (no `--`)**: Pass flags directly to `./run_client_screendiff_tests.sh` without `--` (e.g., `CI=1 ./run_client_screendiff_tests.sh --update-snapshots ...` or `--repeat-each=3 --retries=0`). Note that `--update-snapshots` only copies updated baselines back when Playwright exits `0`; use `--sync-only` after inspecting failed `*-actual.png` renders.
- **No host snapshots**: Never commit host macOS/Windows visual snapshots (`*-darwin.png`, `*-win32.png`). All snapshot baselines must remain consistent with the Linux Docker environment used in CI.
- **Image validation only (no functional `expect` statements)**: Do not use `expect()` statements in screendiff tests unless strictly needed for test setup (e.g. ensuring an element is attached before triggering an action). Visual validation must rely solely on screenshot comparison (`expect(...).toHaveScreenshot(...)`), while behavioral and DOM value assertions belong in Angular unit tests.
- **Strict single screenshot assertion per test**: Each screendiff `test(...)` MUST contain exactly ONE `toHaveScreenshot()` assertion. NEVER include multiple `toHaveScreenshot()` calls within a single `test(...)` block. When a screenshot fails, Playwright immediately aborts that test, preventing subsequent screenshots in the same test from running and requiring multiple full test suite runs and `--sync-only` cycles to update each image one-by-one. Extract navigation and setup into shared helper functions and create dedicated, isolated `test(...)` cases for every visual state, tab, hover effect, or modal.
- **Element-scoped & isolated baselines (prevent cascade diffs)**: Keep at most 1–2 full-page (`expect(page).toHaveScreenshot(...)`) baselines per top-level route (`en` default + `fr` stress locale). All sub-states, panels, modals, dropdowns, and widgets MUST use element-scoped `expect(locator).toHaveScreenshot(...)`, `TestSetupHelper.getClipForLocators(page, [...])`, or `TestSetupHelper.hideElements(...)` / `TestSetupHelper.hideEditorChrome(page)` (`visibility: hidden`, preserving layout geometry). Rely on `client/playwright.config.ts` defaults instead of permissive `maxDiffPixelRatio >= 0.05` overrides.
- **French (`fr`) stress-locale coverage**: Include one French (`fr`, longest overall translation in `client/src/assets/i18n/fr.json`) main-view screendiff on every top-level page and major modal to catch overflow, wrapping, and truncation, instead of duplicating sub-states across all 7 languages.
- **No skipped/focused tests & zero orphaned snapshots**: Never leave `test.skip`, `test.only`, or `test.fixme` in `*_screendiff_test.ts`; delete obsolete screendiff tests and unused `*.png` / `*-snapshots` directories when features are removed or changed. Co-locate `*_screendiff_test.ts` inside each component's own directory using kebab-case filenames and test names matching what is captured.
- **Enforce screendiff hygiene via audit script**: Run `node scripts/audit_screendiff_single_assertion.js` (also run in CI via `npm run test:scripts`) to verify single-screenshot-per-test, zero skipped/focused tests, zero `waitForTimeout()` calls, zero orphaned `*-snapshots` dirs, zero non-Linux PNGs, and zero unused baseline PNGs.
- **UI Component Screendiff Commit Gate**: Commits modifying client UI components (`*.component.{ts,html,scss,css}`, global styles, index.html) must include updated screendiff snapshots or visual tests. For strict refactors with no visual change, bypass using `refactor:` commit prefix, `[skip-screendiff]` in commit message, or `SKIP_SCREENDIFF_CHECK=1`.

## Protobuf Synchronization
- **Regenerate bindings on proto changes**: Whenever modifying `.proto` files in `proto/`, always run `./generate_protos.sh` (or `npm run proto`) to ensure both Java server models and Angular TypeScript bindings are regenerated and in sync before creating tests or committing code.

## Cross-Platform Compatibility & Paths
- **No hardcoded path separators**: Never hardcode `/` or `\\` path separators in Java server code or cross-platform scripts. Always use `Paths.get()`, `Path.of()`, or `File.separator`.
- **Support all target platforms**: Code must remain fully compatible across Windows, macOS, and Linux (x86_64 and arm64).

## Custom Select Component (Cross-Platform Windows Consistency)
- **Always use `app-custom-select` instead of native `<select>`**: Native `<select>` and `<option>` elements cannot be reliably styled across operating systems. In particular, Chromium and Edge on Windows render native `<option>` dropdown lists using OS-level popup widgets that flash white/grey backgrounds, ignore custom hover styles, and drop custom color highlights.
- **Implementation**: Always use `<app-custom-select>` and `<app-custom-option>` from `@app/components/shared/custom-select/custom-select.component` for all dropdown controls across the application.
- **Testing & Harnesses**: When writing E2E or screendiff tests, interact with custom selects via the component test harness (`CustomSelectHarnessE2e`) or by clicking the custom trigger and target options (`.custom-select-option[data-value='...']`) rather than using `page.selectOption()`.

## Material Icons Standardization
- **Always use Material Icons**: Use `<span class="material-icons">...</span>` for all UI icons, action buttons, status indicators, and controls whenever possible. Material Icons are bundled locally via `@font-face` from `assets/fonts/materialicons.woff2`.
- **Unified delete icon**: All deletion, removal, and discard actions across the application MUST use the trashcan icon (`<span class="material-icons">delete</span>`) rather than an "X", close, or cancel icon.
- **No unbundled libraries or raster icon assets**: Do not use FontAwesome (`fas`, `fa-*`), external icon fonts, or raster PNG/GIF images for action icons. Use vector Material Icons instead.
- **No raw unicode or HTML entity action icons**: Do not use raw Unicode geometric characters or HTML entities for interactive controls or action buttons (e.g. avoid `&times;`, `✕`, `×`, `+`, `&#10004;`, `&#9998;`, `▶`, `■`, `🔍`). Replace them with standard Material Icons (`close`, `delete`, `add`, `check`, `edit`, `play_arrow`, `stop`, `search`).
- **Button flex alignment and icon sizing**: Buttons and wrappers containing `.material-icons` must specify flex centering (`display: inline-flex; align-items: center; justify-content: center;`) and explicit font sizing on the icon to guarantee consistent vertical alignment and cross-browser rendering.
- **Ghost icon button standard**: All contextual action icons and buttons across cards, lists, modals, and tables (such as edit, delete, add, play, expand, swap) MUST follow the Ghost Icon Button pattern: borderless and transparent at rest (`background: transparent; border: 1px solid transparent;`) to prevent visual clutter and box fatigue, revealing a subtle, rounded background tint on hover (e.g. `rgba(239, 68, 68, 0.15)` for delete, `rgba(56, 189, 248, 0.15)` for primary/edit actions) with `border-radius: 6px`.
- **Unified reset icon & color semantics**: All reset actions across toolbars, editors, and canvas bars MUST use the counter-clockwise reset icon (`<span class="material-icons">restart_alt</span>`). Do not use `refresh` (which signifies reloading external data). All reset (`restart_alt`), clear (`delete_sweep`), and delete (`delete`) actions use Danger Red (`#ef4444`, hover background `rgba(239, 68, 68, 0.15)`) to maintain visual consistency for actions that wipe, discard, or reset data/state.

## Cross-Browser Compatibility (Safari, Edge, Chrome, Firefox)
- **Support all major browsers**: The web client must fully support Safari, Microsoft Edge, Google Chrome, and Mozilla Firefox. Web APIs and UX patterns that are restricted to a single browser engine (such as Chromium-only APIs like `window.showDirectoryPicker()`) must not be relied upon exclusively.
- **Cross-browser parity or graceful alternatives**: Always provide cross-browser solutions (e.g. server-assisted native desktop dialogs on localhost, file inputs, manual path inputs, or polyfills) so functionality remains accessible across all four supported browsers.
- **Flag limitations to the developer**: If full cross-browser support for a requested capability is impossible or fundamentally restricted by web standards / browser security models, this limitation MUST be explicitly called out to the developer before proceeding.
- **User notification of incompatibility**: If an incompatible or browser-restricted feature is implemented anyway, the code MUST detect browser support and proactively notify the user in the UI with a clear, localized explanation of the incompatibility and guidance on supported browsers or alternatives.

## Git Branching & Release Pipeline Discipline
- **Develop is the default base**: Standard feature and bugfix work branches from `develop` and merges into `develop`.
- **Main is the stable trunk**: `main` contains stable, production-ready code and documentation. Pushes/merges to `main` only trigger a release when `VERSION` (`vX.Y.Z`) does not yet have an official tag (e.g. when merging `release/vX.Y.Z` or a `hotfix/*` into `main`), allowing docs, READMEs, and maintenance commits to land without accidental releases.
- **Official releases**: Merging an untagged `VERSION` onto `main`, pushing an official Git tag (`vX.Y.Z`), or manually dispatching a release on `main` publishes an official release (`vX.Y.Z` derived from the tag or `VERSION` file).
- **Release branches are for beta prereleases**: Pushes to `release/vX.Y.Z` automatically publish an incremented beta prerelease (`vX.Y.Z-beta.N`). Manual release dispatch on `release/*` branches is blocked.
- **Automated downstream sync to develop**: Pushes to `release/vX.Y.Z` automatically merge into `develop` on release completion, ensuring `develop` always contains all fixes.
- **Daily schedule builds**: Automatically publish daily alpha builds from `develop` named `vX.Y.Z-alpha.YYYYMMDD` (where `X.Y.Z` comes from the `VERSION` file). Daily builds pre-check active release branches to guarantee `develop` is synced before publishing.
- **Manual releases from develop**: Manual workflow dispatch on `develop` without an explicit version override publishes an alpha build named `vX.Y.Z-alpha.<hash>` (using the commit SHA).
- **README, Changelog & Help Center Updates Restricted to Beta & Official Releases**: Automated `README.md`, `CHANGELOG.md`, and `help_center/docs/changelog.md` updates on `main` (and automated `docs.yml` Help Center deployment) are strictly restricted to official stable releases (`vX.Y.Z`) and beta prereleases (`vX.Y.Z-beta.N`). Daily alpha and manual develop builds (`*-alpha.*`) must never update the main README or open documentation PRs.
- **Release Sync PRs Must Use Merge Commits (Never Squash or Rebase)**: When an automated release sync PR (e.g. from `release/vX.Y.Z` into `develop`) encounters merge conflicts, it MUST be merged using a true two-parent merge commit ("Create a merge commit" in GitHub, or local `git merge`). NEVER squash or rebase a release sync PR, as squashing destroys the Git merge-base history and causes recurring merge conflicts on all subsequent releases.

## Autonomous Read-Only Operations & Unit Test Execution
- **Execute read-only operations without prompting**: The AI agent should autonomously run non-destructive diagnostic, inspection, and verification commands without pausing to ask the user for permission. This includes inspecting repository state (`git status`, `git log`, `git diff`, `git branch`), reading and searching files, checking build status, and executing unit tests.
- **Run unit tests proactively**: Proactively execute client and server unit tests (`./run_client_unit_tests.sh`, `./run_server_tests.sh`, `mvn test`) as appropriate to verify code changes, satisfy test coverage gates, and check for regressions without asking the user beforehand.
- **Client unit tests require sandbox bypass**: Angular client unit tests (`./run_client_unit_tests.sh`) execute Karma and ChromeHeadless, which communicate via local loopback TCP sockets (`127.0.0.1`). Because the default macOS sandbox blocks loopback socket connections (`EPERM`), the AI agent MUST ALWAYS execute `./run_client_unit_tests.sh` with `BypassSandbox: true` to prevent the test runner from stalling or timing out.
- **Visual & screendiff suite strictly prohibited by default**: Despite running unit tests autonomously, the AI agent must NEVER run the screendiff test suite (`./run_client_screendiff_tests.sh` or `run_client_screendiff_tests.ps1`) unless authoring a brand new visual test or explicitly requested by the user. Screendiffs take too long and require developer baseline review.

## Git Commit & Push Policy (No AI Agent Commits or Pushes)
- **AI Agent must never commit or push to git**: The AI agent must NEVER execute `git commit` or `git push` under any circumstances. All git changes must be reviewed, committed, and pushed manually by the user. The user needs time to verify code changes and ensure the commit message is formatted accurately for release logs.
- **Provide commit suggestions & git commands**: When changes are complete and verified, provide the user with:
  1. A suggested commit message adhering to the Conventional Commit Message Discipline (`feat:`, `fix:`, `refactor:`, etc.).
  2. The list of modified, added, or deleted files.
  3. The exact git commands needed to review (`git diff`), stage (`git add`), commit, and push.

## Meaningful Test Assertions & Mutation Resistance
- **Test real behavior, not just line coverage**: New unit and integration tests must validate outputs, state changes, and boundary conditions with explicit assertions rather than writing trivial executions that only aim to pass line coverage counters. Tests must withstand mutation testing (PIT / Stryker).

## Flake-Free Async Testing
- **Avoid arbitrary sleep timers**: In visual and unit tests, avoid arbitrary wall-clock timers (`page.waitForTimeout(ms)`, `Thread.sleep(ms)`) where deterministic alternatives exist (e.g., `waitFor({ state: 'visible' })`, `TestSetupHelper.waitForLocalization()`, `document.fonts?.ready` plus two `requestAnimationFrame` frames for auto-sized headers/`FitTextDirective`, or explicit event/condition polling).

## Zoneless Angular Change Detection
- **Trigger change detection in async callbacks**: The Angular client runs zoneless (`client/src/main.ts` without `provideZoneChangeDetection()`). Whenever async callbacks or `.subscribe(...)` handlers update component template state outside signal writes or template events, invoke `ChangeDetectorRef.markForCheck()` (or store state in Angular signals) so views render deterministically in runtime and unit/screendiff tests.

## Conventional Commit Message Discipline
- **Use supported conventional commit prefixes**: All git commit messages must use supported conventional prefixes (`feat:`, `fix:`, `refactor:`, `perf:`, `docs:`, `test:`, `chore:`, `ci:`, `style:`, `build:`), optional scopes (e.g. `feat(phidget): ...`), and concise descriptions to ensure automated release changelog generation remains accurate and clean.
- **Strict use of `feat` and `fix` for clean release notes**: Commits must ONLY use `feat:` and `fix:` for specific bug fixes and initial new feature commits. The intent is to keep user-facing release notes clean and free of noise. Non-user-facing work, internal refactoring, test adjustments, tooling, CI, docs, and follow-up tweaks should use other appropriate prefixes (`refactor:`, `test:`, `docs:`, `chore:`, `ci:`, `style:`, `perf:`, `build:`).


## Server-Side Calculations & Single Source of Truth
- **All calculations performed on the server**: All calculations with very few if any exceptions should be done on the server. The client should get calculations from the server and display them.
- **Calculations scope**: Calculations include overall/heat standings, average lap times, median lap times, gaps, probabilities, etc.
- **Server as single source of truth**: The server is the authoritative source of truth and the client is strictly a display layer.

## Production Code Hygiene (No Test or Leftover Debug Code)
- **No test code in production files**: Test hooks, test-specific methods, test fixtures, or test branches must never be added to production code files. All testing logic belongs strictly in dedicated test files (`*.spec.ts`, `*Test.java`, test harnesses, or testing helper directories).
- **Remove temporary debug code**: Temporary debug code (e.g., temporary `console.log` / `System.out.println`, debug flags, or ad-hoc bypasses) may only be added during active debugging and must be completely removed before the task is finished.

## Guided Tour & Help Synchronization
- **Keep guided help in sync**: Whenever modifying, adding, or removing UI controls, form fields, tabs, or sections on editor pages or any view with guided help (`getHelpSteps()` in `*-editor.component.ts` or similar):
  - Add or update the corresponding guided help step (`GuideStep`) with its DOM selector (`#...`), localized title, content, and `onEnter` accordion/tab expansion hook.
  - Define all new guided help translation keys across all 7 supported languages (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt` in `client/src/assets/i18n/`).
  - Update client unit tests (`*.spec.ts`) asserting `getHelpSteps()` order, step count, selectors, and `onEnter` execution.

## End-to-End Object Configuration & Field Lifecycle Checklist
Whenever a new configuration setting, property, or field is added, modified, or moved on domain entities (e.g. `Race`, `Track`, `Theme`, `CustomUI`, `Driver`, `Heat`, `FuelOptions`, `SeasonScoring`), changes MUST be completed and validated across ALL layers of the end-to-end stack:

1. **Java Server Domain Model & Builders (`server/src/main/java/com/antigravity/models/`)**:
   - Add field, getters/setters, and Jackson annotations (`@JsonProperty("snake_case") @JsonAlias("camelCase")`).
   - Add `with<Field>(...)` builder method and sensible default in `Builder`.
   - **CRITICAL - Copy Constructor / `Builder.from(other)`**: Always update `Builder.from(Other other)` to copy the new field. Omitting this causes silent regressions where updates/saves reset the property to its default.
   - Update `DatabaseInitializer` and `AssetDefaultsInitializer` for default/factory entities or backfill migrations.

2. **Java Server Task Handlers & Repositories (`server/src/main/java/com/antigravity/handlers/`)**:
   - Ensure `create<Entity>()` and `handleUpdate<Entity>()` explicitly populate the field when constructing the new instance.
   - Verify SQLite repository (`SqliteRepository<Entity>`) insert/replace operations persist the field.

3. **Protobuf Schema & Code Generation (`server/proto/`)**:
   - Add the field tag and type to the corresponding `.proto` message (e.g. `RaceModel`, `TrackModel`).
   - Immediately execute `./server/generate_protos.sh` (or `npm run proto`) to regenerate both Java classes and TypeScript bindings.

4. **Protobuf & DTO Converters (`server/.../converters/` & `client/.../converters/`)**:
   - Java Server `*Converter.java`: Update `toProto()` and `fromProto()` to serialize and deserialize the field.
   - Angular Client `*.converter.ts`: Update `fromProto()` and `toProto()` to map between protobuf DTOs and TypeScript models (including constructor parameter ordering).

5. **Client Models & Editor Components (`client/src/app/models/`, `client/src/app/components/*-editor/`)**:
   - Update TypeScript model class constructors, interfaces, and default instances.
   - Ensure editor components include the field in `buildPayload()`, dirty state comparison (`isDirtyState()`), undo/redo tracking (`captureState()`), and `originalEntity` deep copies.

6. **Guided Help & Interactive Tours (`client/src/app/components/*-editor/`)**:
   - Add or update the guided help step (`getHelpSteps()`) for the new field with appropriate DOM selector (`#...`), localized title, content, and `onEnter` accordion expansion hook.

7. **UI Localization Across All 7 Languages (`client/src/assets/i18n/*.json`)**:
   - Every label, tooltip, error message, guided help title/content, and select dropdown placeholder (e.g. `-- Select Option --`) MUST be defined in all 7 translation files (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`). Never leave hardcoded English strings in templates.

8. **Mandatory Multi-Layer Automated Tests**:
   - **Server Unit Tests**:
     - `*ConverterTest.java`: Verify protobuf `toProto()` and `fromProto()` preserve the field with custom values.
     - `*TaskHandlerTest.java`: Test complete CRUD lifecycle (Create with custom value -> verify in SQLite repository -> Update -> verify field persists and is not reset to default).
     - Model tests verifying `Builder.from(other)` preserves the field.
   - **Client Unit Tests**:
     - `*.converter.spec.ts`: Test `fromProto()` maps the new field into the client model.
     - `*-editor.component.spec.ts`: Test UI selection updates dirty tracking, `update<Entity>` sends the field in the payload, and `getHelpSteps()` asserts the new step selector/order.

9. **Help Center Documentation Synchronization Across All 7 Languages (`help_center/docs/`)**:
   - Whenever adding a new resource (audio slot, theme setting, configuration property, UI option) or modifying an existing one:
     - Update the corresponding Help Center article (e.g., `audio.md`, `themes.md`, `tts.md`, `driver-editor.md`, etc.) with its purpose, configuration options, priority tier, and relevance.
     - Synchronize the update across all 7 supported language files (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`).
     - Verify the build with `python3 -m mkdocs build --config-file help_center/mkdocs.yml` to guarantee zero errors or unmapped page warnings.

## Entity Identity & No String/Regex Heuristics
- **No string/regex heuristics for domain identity**: Never use string parsing, regex matching, or name heuristic patterns (e.g. checking for "Empty", "Lane X", "rd_empty_lane", or case-insensitive name matching) to determine domain entity identity, active status, or emptiness.
- **Use clean identifiers**: All domain entity relationships, driver matching, team resolution, and lane status must be determined cleanly through explicit IDs (`entity_id`, `objectId`, `id`, `driverId`, `teamId`) or standard model flags.
- **Do not rabbit hole into ad-hoc name parsing**: If the domain model or protobufs lack the necessary IDs or structure to resolve an entity cleanly, do not paper over it with heuristic string parsing or complex fallback chains. Address that structure directly at the model/data layer in an explicit follow-up change.

## Form Text Inputs (Prevent Password Manager & Autofill Hijacking)
- **Global Autofill & Password Manager Protection**: Non-credential text inputs across the application (e.g. entity names, nicknames, descriptions, search bars, filter inputs, configuration fields) must never trigger password manager popups, autofill prompts, or extension icons (such as Dashlane, 1Password, LastPass, Bitwarden).
- **Enforced globally at runtime & in tests**: Protection is applied globally at application boot (`index.html`, `main.ts`, and `unit-test-mocks.ts` via `client/src/app/utils/form-security.ts`). The global observer automatically stamps every non-credential input and textarea with the required attributes:
  ```html
  autocomplete="off"
  data-dashlane-ignore="true"
  data-dashlane-disabled-on-field="true"
  data-1p-ignore="true"
  data-lpignore="true"
  data-bwignore="true"
  data-form-type="other"
  data-field-type="other"
  ```
- **Templates remain clean**: Individual HTML templates do NOT need to hardcode these 8 attributes on inputs; the global system automatically secures all current and future inputs.
- **Avoid name attributes with credential keywords**: Non-credential inputs must not use `name` attributes containing keywords like `name`, `username`, `password`, `email`, or `identity` (e.g. do not use `name="trackNameInput"`, `name="driverNameInput"`, etc.), which trigger browser and password manager heuristic scanners. In Angular templates, `[(ngModel)]` does not require `name` attributes outside of `<form>`.

## Unified Template Variable & Telemetry Binding Rule
- **Single Syntax & Naming Standard**: All variable expressions across Excel export templates (Jxls), Raceday UI custom widgets (`CustomWidgetBaseComponent`), and Text-to-Speech (TTS) audio callouts MUST adhere to unified variable naming and syntax.
- **Support both `{...}` and `${...}`**: Both `{variable.path}` and `${variable.path}` formats MUST be accepted and produce identical output across XLS export, Raceday UI interpolation, and TTS callouts. Users must be able to copy and paste expressions between systems without modification.
- **CamelCase telemetry fields**: Telemetry bindings must use clean camelCase property names (`totalLaps`, `totalTime`, `bestLapTime`, `lastLapTime`, `averageLapTime`, `medianLapTime`, `gapLeader`, `gapPosition`, `lane`). Do not introduce or maintain snake_case telemetry aliases in client widget code.
- **No legacy `{{...}}`**: Audio resources, theme sound configurations, and factory defaults must use `{...}` or `${...}` single-brace syntax. Legacy double-curly brace `{{...}}` syntax is deprecated and forbidden in default resources.
- **Automated Parity Tests**: Whenever adding new telemetry metrics or template variables, update both server (`TemplateVariableParityTest.java`) and client (`template-variables-parity.spec.ts`) automated parity test suites to guarantee cross-system alignment.

## Audio Architecture, Priority Tiers & Sound Classification
- **Explicit Priority Level Required for All Audio**: Whenever new audio slots, events, or callouts are created (theme, driver, or system audio), you MUST decide and configure its priority level (`urgent`, `high`, `normal`, or `low`).
- **Audio Association & UI Page Relevance Required for All Audio**: Whenever new audio slots, events, or callouts are added, you MUST define its audio association (`AudioAssociation`):
  - Driver & lap audio (lap sounds, personal bests, records, leader changes, false start / penalties, min lap time, drift lap, pit-in, fuel alerts) MUST be associated with `laneIndex`, `driverId`, and `widgetType: 'lane-view'`.
  - Countdown sounds (sequence beeps, green lamp GO) MUST be associated with `widgetType: 'countdown'`.
  - Timer sounds (seconds left countdown, halfway callouts) MUST be associated with `widgetType: 'timer'`.
  - Race state sounds (yellow flag, heat over, race over) MUST be associated with `widgetType: 'flag'`.
  - Audio dispatches (`playCallout`, `playSfx`, `dispatchLapAudio`) MUST always pass this association so each UI page only plays audio relevant to the widgets and driver/lane actively displayed on that page.
- **Per-Page Audio Engine Isolation**: Any page or view playing racing audio (e.g. `DefaultRacedayComponent`, `DefaultDriverStationComponent`) MUST declare `providers: [AudioService]` in its `@Component` decorator to ensure a dedicated, isolated audio engine instance per page. Audio on a driver station or secondary monitor must never preempt, block, or be queued behind audio on another page.
- **Verbal vs Non-Verbal Classification**:
  - Only general lap sounds (`driver.lapAudio`) and personal best lap sounds (`driver.bestLapAudio`) are non-verbal SFX (when configured as presets) that can play polyphonically on top of other sounds via `AudioService.playSfx()`.
  - All other sounds (including false start, track/race/heat record laps, leader changes, time announcements, flags, minimum lap time, drift lap, etc.) are verbal callouts and MUST be routed through `AudioService.playCallout()` with their designated priority level, preemption handling, and cadence spacing so they never clash or talk over other announcements.
- **Priority Tier Standard**:
  - `urgent`: Critical safety, race control, and rule infractions (e.g. Yellow Flag, Heat Over, Race Over, False Start, Minimum Lap Time, Drift Lap). Preempts lower priorities immediately and queues behind active urgent callouts.
  - `high`: Major race milestones (e.g. Overall Record Lap, Overall Lane Record Lap, New Race Leader, Race Best Lap). Preempts normal and low priority callouts.
  - `normal`: Running race commentary and heat events (e.g. Race Time countdown announcements, Halfway, Heat Best Lap, Race Lane Best Lap, New Heat Leader, Personal Best Lap when configured as TTS).
  - `low`: Routine cadence events (e.g. Driver Lap Sound when configured as TTS).
- **Milestone Audio Fallback to Driver Lap SFX**: When a lap occurs, if the milestone sound for that lap is not played (due to priority drop, spacing cooldown, configured as `none`, or missing), playback MUST fall back to the driver's personal best lap sound (`driver.bestLapAudio`) if `isBestLap` is true, or normal lap sound (`driver.lapAudio`) if `isBestLap` is false. If that fallback sound is configured as `none`, no sound plays; otherwise, if configured as a preset SFX, it plays polyphonically via `AudioService.playSfx()`.
- **Documentation Synchronization for Audio Resources**: Whenever a new audio slot or resource is added, removed, or has its priority, classification, or relevance modified, the Help Center Audio System documentation (`help_center/docs/audio.md` and all 6 localized variants `audio.{de,es,fr,it,nl,pt}.md`) MUST be updated immediately to reflect the sound type, priority tier, audio association, and display relevance.

## Proactive Log Performance Inspection
- **Inspect logs for performance issues**: Anytime log files are provided by the user (e.g., for troubleshooting, bug reports, or session diagnostics), the AI agent MUST proactively inspect them for performance issues in addition to addressing the primary user request.
- **Identify and raise as a secondary problem**: The agent must look for performance bottlenecks, slow database queries or transactions, thread stalls, WebSocket message delays or backlogs, excessive/repetitive high-frequency logging, and client-side `[PERF]` warnings. Any identified performance issues must be surfaced and raised to the user as a secondary problem to solve with clear root causes and recommended remediation.

## Arduino Sketch Versioning
- **Increment and sync all 3 version references on every sketch edit**: Whenever modifying `server/src/main/resources/arduino/racecoordinator2_sketch/racecoordinator2_sketch.ino`, the AI agent MUST increment the sketch version (typically the drop/build component unless a major/minor/patch bump is required) and update all 3 places where the version number appears in the file:
  1. The file header comment (`I/O Sketch - V<major>.<minor>.<patch>.<drop>`)
  2. The comment directly above `rcVersion` (`// V<major>.<minor>.<patch>.<drop>`)
  3. The `rcVersion` byte array (`const byte rcVersion[] = {0x56, 0x<major>, 0x<minor>, 0x<patch>, 0x<drop>, term};`)


