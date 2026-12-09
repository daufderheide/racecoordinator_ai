# Changelog

## [v1.1.0] - 2026-12-09

### 🚀 New Features

- **ui-editor**: add background color selector to all widgets. [#1187](https://github.com/daufderheide/racecoordinator_ai/issues/1187) ([a28b8092c](https://github.com/daufderheide/racecoordinator_ai/commit/a28b8092c))
- **ui-editor**: add background color configuration to race state and timer widgets [#1183](https://github.com/daufderheide/racecoordinator_ai/issues/1183) [skip-screendiffs] ([a12a52ef3](https://github.com/daufderheide/racecoordinator_ai/commit/a12a52ef3))
- **ui-editor**: add shared border controls to all widgets [#1183](https://github.com/daufderheide/racecoordinator_ai/issues/1183) [skip-screendiffs] ([3ec6b4940](https://github.com/daufderheide/racecoordinator_ai/commit/3ec6b4940))
- **ui-editor**: rename to next heat list and add background color and row contrast options [#1183](https://github.com/daufderheide/racecoordinator_ai/issues/1183) [skip-screendiffs] ([89355f03e](https://github.com/daufderheide/racecoordinator_ai/commit/89355f03e))
- **database**: add downgrade compatibility evaluation, unmapped property preservation, and race copy fallbacks ([bbdffa044](https://github.com/daufderheide/racecoordinator_ai/commit/bbdffa044))
- **assets**: add description label to custom rotations in rotation editor [#1155](https://github.com/daufderheide/racecoordinator_ai/issues/1155) ([df425fb16](https://github.com/daufderheide/racecoordinator_ai/commit/df425fb16))
- **rotation-editor**: sort rotations by driver count with smart insertion and manual sort action [#1154](https://github.com/daufderheide/racecoordinator_ai/issues/1154) [skip-screendiffs] ([1eded706a](https://github.com/daufderheide/racecoordinator_ai/commit/1eded706a))
- **installer**: add raspberry pi board detection and help center setup guide ([692b2be1b](https://github.com/daufderheide/racecoordinator_ai/commit/692b2be1b))
- **asset-manager**: persist and restore filter tab selection across visits [#1143](https://github.com/daufderheide/racecoordinator_ai/issues/1143) [skip-screendiffs] ([b2c959ae0](https://github.com/daufderheide/racecoordinator_ai/commit/b2c959ae0))
- **hardware**: add brownout reset detection, alert reporting, and fix heat leader lane mapping [#1131](https://github.com/daufderheide/racecoordinator_ai/issues/1131) ([407ad1900](https://github.com/daufderheide/racecoordinator_ai/commit/407ad1900))
- **theme**: thems can now be configured for which themes show up on raceday setup->theme menu [#1111](https://github.com/daufderheide/racecoordinator_ai/issues/1111) ([68b7ee5dd](https://github.com/daufderheide/racecoordinator_ai/commit/68b7ee5dd))
- **layout-editor**: save last edited widget and grid tab per layout [#1007](https://github.com/daufderheide/racecoordinator_ai/issues/1007) [skip-screendiffs] ([2bd374e71](https://github.com/daufderheide/racecoordinator_ai/commit/2bd374e71))
- **layout-editor**: replace scaling mode with min and max font size range for tighter control over scaling ([ddfd522d6](https://github.com/daufderheide/racecoordinator_ai/commit/ddfd522d6))
- **raceday**: display track name after theme in race preview ([#1113](https://github.com/daufderheide/racecoordinator_ai/issues/1113)) [skip-screendiffs] ([d30094539](https://github.com/daufderheide/racecoordinator_ai/commit/d30094539))
- **layout-editor**: allow template selection when creating a new layout [#1093](https://github.com/daufderheide/racecoordinator_ai/issues/1093) [skip-screendiffs] ([d0d5bda54](https://github.com/daufderheide/racecoordinator_ai/commit/d0d5bda54))
- **theme-editor**: extract theme editor into standalone editor page [#1086](https://github.com/daufderheide/racecoordinator_ai/issues/1086)" ([5314ccb42](https://github.com/daufderheide/racecoordinator_ai/commit/5314ccb42))
- **ui-editor**: add last laps border and best lap style options and fix layout persistenc [#1070](https://github.com/daufderheide/racecoordinator_ai/issues/1070) ([60ab8fa3b](https://github.com/daufderheide/racecoordinator_ai/commit/60ab8fa3b))
- **theme**: add driver audio configuration overrides to themes [#974](https://github.com/daufderheide/racecoordinator_ai/issues/974) ([3ca473025](https://github.com/daufderheide/racecoordinator_ai/commit/3ca473025))
- **ui-editor**: allow placing any widget on canvas multiple times without removing from library ([054a1fcfc](https://github.com/daufderheide/racecoordinator_ai/commit/054a1fcfc))
- **ui-layout**: Moved the layout editor into its own editor page.  This makes the experience less overwhelming from where it was in the custom ui page and it's not more consistent with the other editor experiences. ([87b54ee0b](https://github.com/daufderheide/racecoordinator_ai/commit/87b54ee0b))
- **driver-station**: Make it possible to customize driver audio at each driver station without changing the main raceday page audio configuration [#974](https://github.com/daufderheide/racecoordinator_ai/issues/974) Squashed commit of the following: ([1ece44f16](https://github.com/daufderheide/racecoordinator_ai/commit/1ece44f16))
- **modify-heats**: added original heat number to the heat display fix(modify-heats): fixed how empty lanes are displayed in existing heats. [#1063](https://github.com/daufderheide/racecoordinator_ai/issues/1063) ([81a2e4601](https://github.com/daufderheide/racecoordinator_ai/commit/81a2e4601))
- **raceday**: added count of laps to display for the last laps widget. [#1070](https://github.com/daufderheide/racecoordinator_ai/issues/1070) [skip-screendiffs] ([c70c2efd9](https://github.com/daufderheide/racecoordinator_ai/commit/c70c2efd9))
- **raceday**: add configurable lap highlight styles for extreme lane colors [#1068](https://github.com/daufderheide/racecoordinator_ai/issues/1068) ([7d1849ac9](https://github.com/daufderheide/racecoordinator_ai/commit/7d1849ac9))
- **export**: Add date/time to the database export file making it easier to use as a backup archive. [#1058](https://github.com/daufderheide/racecoordinator_ai/issues/1058) [skip-screendiffs] ([a328421fe](https://github.com/daufderheide/racecoordinator_ai/commit/a328421fe))
- **raceday**: consolidate gap widgets into configurable heat and overall gap widgets and add support for laps only gap calculation. [#1049](https://github.com/daufderheide/racecoordinator_ai/issues/1049) ([b659455a8](https://github.com/daufderheide/racecoordinator_ai/commit/b659455a8))
- **drivers**: Added driver labeling and filtering on the raceday setup page [#896](https://github.com/daufderheide/racecoordinator_ai/issues/896) ([7bd01adb8](https://github.com/daufderheide/racecoordinator_ai/commit/7bd01adb8))
- **driver**: move drift lap sound from theme to driver configuration [#1021](https://github.com/daufderheide/racecoordinator_ai/issues/1021) [skip-screendiffs] ([f081b3515](https://github.com/daufderheide/racecoordinator_ai/commit/f081b3515))
- add fastest laps tab to the Excel default template [#1020](https://github.com/daufderheide/racecoordinator_ai/issues/1020) [skip-screendiffs] ([422e1b52d](https://github.com/daufderheide/racecoordinator_ai/commit/422e1b52d))
- deprecate lane-view widget and auto-convert existing lane-view widgets to the new data grid widgets.  This includes user capable undo/redo so if there are issues they can still use their existing layouts. ([737846ef8](https://github.com/daufderheide/racecoordinator_ai/commit/737846ef8))
- **ui-editor**: persist zoom settings per layout across sessions [skip-screendiffs] ([5c317ca62](https://github.com/daufderheide/racecoordinator_ai/commit/5c317ca62))
- add driver export functionality with associated UI components and tests ([9961c9f12](https://github.com/daufderheide/racecoordinator_ai/commit/9961c9f12))
- default custom ui page to the layout and theme used in the race currently selected [#965](https://github.com/daufderheide/racecoordinator_ai/issues/965) [skip-screendiffs] ([ce94f50ed](https://github.com/daufderheide/racecoordinator_ai/commit/ce94f50ed))
- **raceday**: Add support to adjust driver total time.  When adjusted, this changes the drivers avg lap time, gaps, rankings, etc. for the race [#926](https://github.com/daufderheide/racecoordinator_ai/issues/926) ([271ce8bcd](https://github.com/daufderheide/racecoordinator_ai/commit/271ce8bcd))
- **ui-editor**: support timer formatting options for total time widgets and lane-view columns [#932](https://github.com/daufderheide/racecoordinator_ai/issues/932) [skip-screendiffs] ([b8b170892](https://github.com/daufderheide/racecoordinator_ai/commit/b8b170892))
- Add support for only showing lap decimal values in the heat grid if and only if there are segments assigned to the lane: [#928](https://github.com/daufderheide/racecoordinator_ai/issues/928) ([d59a7b596](https://github.com/daufderheide/racecoordinator_ai/commit/d59a7b596))
- **race**: add support for pause auto-segments which tell the user where the car was when the heat went to a yellow flag.  This helps in placing deslotted cars back onto the track [#928](https://github.com/daufderheide/racecoordinator_ai/issues/928) ([3ecbe62d0](https://github.com/daufderheide/racecoordinator_ai/commit/3ecbe62d0))
- **race**: order heat standings by lane at heat start [#924](https://github.com/daufderheide/racecoordinator_ai/issues/924) ([0d81102d4](https://github.com/daufderheide/racecoordinator_ai/commit/0d81102d4))
- **heat-list**: Add independent display mode dropdowns for active, completed, and future heats [#917](https://github.com/daufderheide/racecoordinator_ai/issues/917) [no-screendiffs] ([912e1bb21](https://github.com/daufderheide/racecoordinator_ai/commit/912e1bb21))
- add per-column decimal precision settings and pacing support to lane view widget and inspector ([cc0e82c7d](https://github.com/daufderheide/racecoordinator_ai/commit/cc0e82c7d))
- add support for overall position and seed binding modes with lane replication and new inspectors. [#883](https://github.com/daufderheide/racecoordinator_ai/issues/883) ([e0b73a462](https://github.com/daufderheide/racecoordinator_ai/commit/e0b73a462))
- **import**: add multi-format driver import engine, conflict resolution, and asset mapping [#882](https://github.com/daufderheide/racecoordinator_ai/issues/882) ([ecb108b71](https://github.com/daufderheide/racecoordinator_ai/commit/ecb108b71))
- **raceday**: Add multi-driver highlighting with high contrast and spotlight focus in modify heats modal [#877](https://github.com/daufderheide/racecoordinator_ai/issues/877) ([a337bf031](https://github.com/daufderheide/racecoordinator_ai/commit/a337bf031))
- **raceday**: Allow inserting heats between existing heats via drag and drop on the modify heats page [#875](https://github.com/daufderheide/racecoordinator_ai/issues/875) [skip-screendiffs] ([bd178e9b7](https://github.com/daufderheide/racecoordinator_ai/commit/bd178e9b7))
- **uno-q**: add Arduino Uno Q support, automated installation, Zephyr compilation, and auto-update handling ([864388dd5](https://github.com/daufderheide/racecoordinator_ai/commit/864388dd5))
- add heat data widgets to layout editor and raceday view [skip-screendiffs] ([ee5776e90](https://github.com/daufderheide/racecoordinator_ai/commit/ee5776e90))

### 🐛 Bug Fixes

- **race**: decouple track power from flag names and wait for healthy hardware before heat 1 auto-start [#1313](https://github.com/daufderheide/racecoordinator_ai/issues/1313) ([6cd25f113](https://github.com/daufderheide/racecoordinator_ai/commit/6cd25f113))
- **theme-editor**: allow flag and countdown image picker dialogs to escape expander.  Also fixed scaling of the selected images so the full image shows unclipped by the space available to them. [#1312](https://github.com/daufderheide/racecoordinator_ai/issues/1312) ([e1c4e91c8](https://github.com/daufderheide/racecoordinator_ai/commit/e1c4e91c8))
- **arduino**: implement FastLED lap sensor and lap indicator RGB LED behaviors.  These were added to the config options but never implemented. [#1282](https://github.com/daufderheide/racecoordinator_ai/issues/1282) ([4e3649d86](https://github.com/daufderheide/racecoordinator_ai/commit/4e3649d86))
- **protocols**: fix warmup relay desynchronization and force manual power toggles to hardware [#1116](https://github.com/daufderheide/racecoordinator_ai/issues/1116) ([b216ff9c7](https://github.com/daufderheide/racecoordinator_ai/commit/b216ff9c7))
- **phidget**: align NC/NO relay polarity with Arduino logic ([3ce07c0c2](https://github.com/daufderheide/racecoordinator_ai/commit/3ce07c0c2))
- **raceday**: hide team swap pulldown when car is not pitting and able to refuel [#1217](https://github.com/daufderheide/racecoordinator_ai/issues/1217) ([6f07befdd](https://github.com/daufderheide/racecoordinator_ai/commit/6f07befdd))
- **widgets**: widget audit fixes ([#1193](https://github.com/daufderheide/racecoordinator_ai/issues/1193)) ([#1194](https://github.com/daufderheide/racecoordinator_ai/issues/1194)) ([7fa385164](https://github.com/daufderheide/racecoordinator_ai/commit/7fa385164))
- **race-editor**: don't lose edits typed while an auto-save is in flight [#1195](https://github.com/daufderheide/racecoordinator_ai/issues/1195) ([#1198](https://github.com/daufderheide/racecoordinator_ai/issues/1198)) ([891db5197](https://github.com/daufderheide/racecoordinator_ai/commit/891db5197))
- **raceday**: resolve UI freezing and start lights sticking with large driver counts [#1179](https://github.com/daufderheide/racecoordinator_ai/issues/1179) [skip-screendiffs] ([432b03c7d](https://github.com/daufderheide/racecoordinator_ai/commit/432b03c7d))
- **rotation-editor**: elevate track pulldown above driver racing list [#1165](https://github.com/daufderheide/racecoordinator_ai/issues/1165) ([441c60ae5](https://github.com/daufderheide/racecoordinator_ai/commit/441c60ae5))
- **theme-editor**: resolve flags expander cursor jumpiness and optimize image selector rendering ([7aa815931](https://github.com/daufderheide/racecoordinator_ai/commit/7aa815931))
- **arduino**: prevent double reboot on connect and break recursive reset alert loop [#1131](https://github.com/daufderheide/racecoordinator_ai/issues/1131) ([889a6e3c3](https://github.com/daufderheide/racecoordinator_ai/commit/889a6e3c3))
- **audio**: keep-alive audio session and prime TTS for mobile driver stations [#1156](https://github.com/daufderheide/racecoordinator_ai/issues/1156) ([7560f0246](https://github.com/daufderheide/racecoordinator_ai/commit/7560f0246))
- **custom-rotations**: Renamed custom rotations to custom rotation sets and added help center documentation for custom rotations.  Hopefullly this clarifies their power and usefullness to the user [#1141](https://github.com/daufderheide/racecoordinator_ai/issues/1141) ([3b7703daa](https://github.com/daufderheide/racecoordinator_ai/commit/3b7703daa))
- **heat-results**: prevent heat selector dropdown from rendering behind lane cards [#1151](https://github.com/daufderheide/racecoordinator_ai/issues/1151) ([39d58af31](https://github.com/daufderheide/racecoordinator_ai/commit/39d58af31))
- **audio**: assign urgent priority to white flag callouts and prevent dropping timed audio [#970](https://github.com/daufderheide/racecoordinator_ai/issues/970) [skip-screendiffs] ([0dd69f7b2](https://github.com/daufderheide/racecoordinator_ai/commit/0dd69f7b2))
- **race-history**: move reset race records button from race editor to race history dialog ([2ec1c5804](https://github.com/daufderheide/racecoordinator_ai/commit/2ec1c5804))
- **raceday-setup**: fix the raceday summary's event summary to not truncate so much of the text. ([e2ddcfaf5](https://github.com/daufderheide/racecoordinator_ai/commit/e2ddcfaf5))
- **i18n**: localize lane abbreviations across components and languages [#1144](https://github.com/daufderheide/racecoordinator_ai/issues/1144) [skip-screendiffs] ([824c618b9](https://github.com/daufderheide/racecoordinator_ai/commit/824c618b9))
- **pacing-widet**: Prevent pacing widget from falling back to different values than the assigned widget.  This caused them to display values even before the first lap of a heat was run. ([25919a3be](https://github.com/daufderheide/racecoordinator_ai/commit/25919a3be))
- **race**: resolve equal lap standings by track position and expand fastest lap tiebreakers [#1138](https://github.com/daufderheide/racecoordinator_ai/issues/1138) ([65efdf127](https://github.com/daufderheide/racecoordinator_ai/commit/65efdf127))
- **race**: prevent premature heat finish and lane power loss during warmup laps [#1116](https://github.com/daufderheide/racecoordinator_ai/issues/1116) ([b1e4edf60](https://github.com/daufderheide/racecoordinator_ai/commit/b1e4edf60))
- **audio**: expand TTS spoken word count and deduplicate halfway announcements - Expand decimal numbers and symbols in estimateSpokenWordCount to prevent TTS safety timeout from truncating lap times after the 2nd decimal place. - Calculate dynamic TTS safety timeout with a 4,000ms minimum floor and 15,000ms ceiling. - Deduplicate halfway and seconds-left audio set announcements at the halfway mark in timed races. - Allow high-priority callouts to break through cadence spacing cooldown when channel is silent. [#1128](https://github.com/daufderheide/racecoordinator_ai/issues/1128) [skip-screendiffs] ([3ea677108](https://github.com/daufderheide/racecoordinator_ai/commit/3ea677108))
- **layout-editor**: prevent geometry inputs from prematurely clamping while typing [#1132](https://github.com/daufderheide/racecoordinator_ai/issues/1132) [skip-screendiffs] ([de0ac386b](https://github.com/daufderheide/racecoordinator_ai/commit/de0ac386b))
- **race-editor**: update adjust drift laps label to exclude laps with drift from records [#1123](https://github.com/daufderheide/racecoordinator_ai/issues/1123) ([f83e02e0d](https://github.com/daufderheide/racecoordinator_ai/commit/f83e02e0d))
- **raceday-setup**: keep season summary races column header on single line ([ffbcb6e18](https://github.com/daufderheide/racecoordinator_ai/commit/ffbcb6e18))
- **help-center**: enabled offline version of the help center for users with no network connection ([7e701bb93](https://github.com/daufderheide/racecoordinator_ai/commit/7e701bb93))
- **hardware**: abort serial teardown on write timeout and debounce auto-save [#1039](https://github.com/daufderheide/racecoordinator_ai/issues/1039) ([da0c54372](https://github.com/daufderheide/racecoordinator_ai/commit/da0c54372))
- **theme**: shorten default theme and layout names from RaceCoordinator AI to RC AI [#1094](https://github.com/daufderheide/racecoordinator_ai/issues/1094) ([0cb69d958](https://github.com/daufderheide/racecoordinator_ai/commit/0cb69d958))
- **raceday**: add pulldown indicator and driver selector for team name widget.  Removed duplicate teamname if the team name is added as an inset [#1100](https://github.com/daufderheide/racecoordinator_ai/issues/1100) ([375afaa2d](https://github.com/daufderheide/racecoordinator_ai/commit/375afaa2d))
- **raceday**: move team pulldown indicator next to team name in lane column widgets [#1101](https://github.com/daufderheide/racecoordinator_ai/issues/1101) [skip-screendiffs] ([151404cb0](https://github.com/daufderheide/racecoordinator_ai/commit/151404cb0))
- **assets**: safely remove legacy duplicate assets using checksum verification [#1105](https://github.com/daufderheide/racecoordinator_ai/issues/1105) ([ea05c3501](https://github.com/daufderheide/racecoordinator_ai/commit/ea05c3501))
- **race**: calculate fastest lap gap deltas for heat and overall standings [#1091](https://github.com/daufderheide/racecoordinator_ai/issues/1091) [skip-screendiffs] ([fcff4fea9](https://github.com/daufderheide/racecoordinator_ai/commit/fcff4fea9))
- **ui-editor**: fix widget scaling mode binding and font size controls for header widgets [#1097](https://github.com/daufderheide/racecoordinator_ai/issues/1097) [#1098](https://github.com/daufderheide/racecoordinator_ai/issues/1098) ([ca42f76fb](https://github.com/daufderheide/racecoordinator_ai/commit/ca42f76fb))
- **layout-editor**: support CustomUI layoutJson imports and alert user on import failure ([6929f8e0c](https://github.com/daufderheide/racecoordinator_ai/commit/6929f8e0c))
- **updater**: prevent downgrade dialog when updating between daily and manual alpha releases [skip-screendiffs] ([8e633df04](https://github.com/daufderheide/racecoordinator_ai/commit/8e633df04))
- **raceday**: wrap names and nicknames while keeping numbers single-line. chore: fix client test runner hanging [#1083](https://github.com/daufderheide/racecoordinator_ai/issues/1083) [skip-screendiffs] ([41bc114a2](https://github.com/daufderheide/racecoordinator_ai/commit/41bc114a2))
- **raceday**: auto-scale and wrap grid title, column headers, and labels to prevent truncation and overflow [#1083](https://github.com/daufderheide/racecoordinator_ai/issues/1083) [skip-screendiffs] ([9924336a6](https://github.com/daufderheide/racecoordinator_ai/commit/9924336a6))
- **help**: close guided help overlay when navigating away from current page [skip-screendiffs] ([8d612dc14](https://github.com/daufderheide/racecoordinator_ai/commit/8d612dc14))
- **help**: prevent arrow key navigation from changing selected items during guided help [#1089](https://github.com/daufderheide/racecoordinator_ai/issues/1089) [skip-screendiffs] ([7dcbbabe4](https://github.com/daufderheide/racecoordinator_ai/commit/7dcbbabe4))
- **database**: fixed importing databases with custom rotations references that do not work properly [skip-screendiffs] ([8e5ecbebc](https://github.com/daufderheide/racecoordinator_ai/commit/8e5ecbebc))
- resolve Windows shutdown deadlock and ghost tray icons across Win7 and modern PCs ([66fd13b9c](https://github.com/daufderheide/racecoordinator_ai/commit/66fd13b9c))
- **raceday**: format zero and sub-millisecond gaps as +0.000 instead of placeholder dashes [#1051](https://github.com/daufderheide/racecoordinator_ai/issues/1051) ([74fe16aac](https://github.com/daufderheide/racecoordinator_ai/commit/74fe16aac))
- **asset-manager**: display list view alphabetically in columns with horizontal scroll [#1048](https://github.com/daufderheide/racecoordinator_ai/issues/1048) ([00c552a56](https://github.com/daufderheide/racecoordinator_ai/commit/00c552a56))
- **custom_layout**: Create new now sets up a factory default not a copy of an existing layout [#1041](https://github.com/daufderheide/racecoordinator_ai/issues/1041) [skip-screendiffs] ([131638771](https://github.com/daufderheide/racecoordinator_ai/commit/131638771))
- **auto_update**: fixed issue where manual alpha builds caused the downgrade warning to show up when installing the next daily alpha, which in reality is an upgrade [#1042](https://github.com/daufderheide/racecoordinator_ai/issues/1042) ([bf3c3fad3](https://github.com/daufderheide/racecoordinator_ai/commit/bf3c3fad3))
- **ui-editor**: preserve layout customization when countdown widget is removed ([40059434d](https://github.com/daufderheide/racecoordinator_ai/commit/40059434d))
- **logging**: resolve InvalidStateError and multi-tab append conflicts in client file logging [#1033](https://github.com/daufderheide/racecoordinator_ai/issues/1033) ([494776b6b](https://github.com/daufderheide/racecoordinator_ai/commit/494776b6b))
- **editor**: await in-flight auto-save before exit confirmation ([33029f0f1](https://github.com/daufderheide/racecoordinator_ai/commit/33029f0f1))
- **ui-editor**: capture single undo state when clearing layout [skip-screendiffs] ([602957c98](https://github.com/daufderheide/racecoordinator_ai/commit/602957c98))
- **widgets**: reload custom widgets and re-fetch server directories on connection restore [skip-screendiffs] ([3eb484741](https://github.com/daufderheide/racecoordinator_ai/commit/3eb484741))
- **race**: preserve active race during browser refresh grace period ([1a70b780b](https://github.com/daufderheide/racecoordinator_ai/commit/1a70b780b))
- undo previous change and make the custom ui page remember the last opened expander for the layout and theme.  When re-entering these are the open expanders and the layout is scrolled into view [#984](https://github.com/daufderheide/racecoordinator_ai/issues/984) [skip-screendiffs] ([84aa95d14](https://github.com/daufderheide/racecoordinator_ai/commit/84aa95d14))
- **ui-editor**: changed widget toolbox and widget inspector to Widget Library and Widget Configuration [#975](https://github.com/daufderheide/racecoordinator_ai/issues/975) ([eca419475](https://github.com/daufderheide/racecoordinator_ai/commit/eca419475))
- Fixed database import not correctly setting up custom countdown images in a theme [skip-screendiffs] ([ac717cac1](https://github.com/daufderheide/racecoordinator_ai/commit/ac717cac1))
- update demo config time input steps to 0.5 seconds and add rounding for millisecond conversions [#966](https://github.com/daufderheide/racecoordinator_ai/issues/966) [skip-screendiffs] ([52ba112e4](https://github.com/daufderheide/racecoordinator_ai/commit/52ba112e4))
- **results**: restore persistent custom scrollbars preventing auto-hide on inactivity for the horizontal scrollbar [skip-screendiffs] ([cef8b0c01](https://github.com/daufderheide/racecoordinator_ai/commit/cef8b0c01))
- **raceday**: update auto-advance warmup wording to cooldown ([8c939eae2](https://github.com/daufderheide/racecoordinator_ai/commit/8c939eae2))
- **raceday**: summarized the lane equality check on the modify heats page better to make it easier to understand [#879](https://github.com/daufderheide/racecoordinator_ai/issues/879) ([5cee1508c](https://github.com/daufderheide/racecoordinator_ai/commit/5cee1508c))
- **ci**: robust release sync conflict detection with git merge-tree write-tree and develop VERSION preservation ([6cedd2965](https://github.com/daufderheide/racecoordinator_ai/commit/6cedd2965))
- replace 'Manche' with 'Heat' in Dutch DLR translation strings ([#774](https://github.com/daufderheide/racecoordinator_ai/issues/774)) ([5ab14f858](https://github.com/daufderheide/racecoordinator_ai/commit/5ab14f858))

### ⚡ Improvements & Refactoring

- **raceday**: gate segment change detection and restore responsive race time updates [#1179](https://github.com/daufderheide/racecoordinator_ai/issues/1179) [skip-screendiffs] ([be5347ae4](https://github.com/daufderheide/racecoordinator_ai/commit/be5347ae4))
- add viewport-aware fitting, font caching, and timer change detection optimization [#1179](https://github.com/daufderheide/racecoordinator_ai/issues/1179) [skip-screendiffs] ([f1e0e2b2b](https://github.com/daufderheide/racecoordinator_ai/commit/f1e0e2b2b))
- eliminate layout thrashing in raceday lane-column widgets on timer updates [#1179](https://github.com/daufderheide/racecoordinator_ai/issues/1179) [skip-screendiffs] ([d0773d2a8](https://github.com/daufderheide/racecoordinator_ai/commit/d0773d2a8))
- **core**: optimize startup database backfill, hardware power toggles, and countdown latching [skip-screendiffs] ([4cd2ef01f](https://github.com/daufderheide/racecoordinator_ai/commit/4cd2ef01f))
- **race**: debounce rapid auto-save database writes to eliminate event loop lag ([b35c77468](https://github.com/daufderheide/racecoordinator_ai/commit/b35c77468))
- **raceday**: decompose default-raceday component into focused bases and helpers ([c11039b3c](https://github.com/daufderheide/racecoordinator_ai/commit/c11039b3c))

<details>
<summary>🔍 <b>Full Commit History</b></summary>

<p>View full commit comparison on <a href="https://github.com/daufderheide/racecoordinator_ai/compare/v1.0.3...v1.1.0">GitHub</a></p>
</details>

## [v1.0.3] - 2026-11-02

### 🐛 Hotfix Notes

- **hardware / serial**: Abort serial port teardown after a 2-second write timeout when closing or disconnecting unresponsive or stalled serial ports, preventing server shutdown hangs and orphaned background `javaw.exe` processes ([#1039](https://github.com/daufderheide/racecoordinator_ai/issues/1039)).
- **client**: Correctly handle the `/api/close-interface` response format in the client data service to ensure clean UI disconnection without unhandled error alerts.

### 📋 Cumulative Updates (Included from v1.0.2)

This hotfix builds directly on top of the recent `v1.0.2` release and includes all its features, fixes, and improvements:

#### 🐛 Key Fixes from v1.0.2
- **serial**: Increased microcontroller heartbeat watchdog tolerance to 5s (was 2s) in `DefaultProtocol` to prevent false disconnections and destructive auto-reconnect loops between heats over Bluetooth SPP / wireless serial links ([#1040](https://github.com/daufderheide/racecoordinator_ai/issues/1040)).
- **connection**: Extended client interface watchdog timeout default to 10s to ensure clean server disconnection handling without premature "No Status" alert popups.

<details>
<summary>🔍 <b>Full Commit History</b></summary>

<p>View full commit comparison on <a href="https://github.com/daufderheide/racecoordinator_ai/compare/v1.0.2...v1.0.3">GitHub</a></p>
</details>

## [v1.0.2] - 2026-10-23

### 🐛 Hotfix Notes

- **serial**: Increase microcontroller heartbeat watchdog tolerance to 5s (was 2s) in `DefaultProtocol` to prevent false disconnections and destructive auto-reconnect loops between heats when running over Bluetooth SPP / wireless serial links.
- **connection**: Extend client interface watchdog timeout default to 10s to ensure clean server disconnection handling without premature "No Status" alert popups.

### 📋 Cumulative Updates (Included from v1.0.1)

This hotfix builds directly on top of the recent `v1.0.1` official release and includes all its features, fixes, and improvements:

#### 🚀 Features from v1.0.1
- **UI & Controls**: Added shortcut to toggle between edit and view mode, changed eye icon to checkmark for clarity ([#947](https://github.com/daufderheide/racecoordinator_ai/issues/947)).
- **Updater**: Added warning and confirmation when downgrading release versions; channel-filtered discovery for alpha/beta/official tracks.
- **Hardware Editor**: Added "Active Low Analog LED" configuration options for Arduino and Phidget interfaces ([#911](https://github.com/daufderheide/racecoordinator_ai/issues/911)).
- **Diagnostics**: Added port conflict diagnosis when port 7070 is in use.
- **Widgets**: Updated heat-view widget with 'use lane colors' and independent text coloring ([#897](https://github.com/daufderheide/racecoordinator_ai/issues/897)).
- **Widgets**: Added auto-hide countdown widget and 'show summary for future heats' in heat list widget ([#869](https://github.com/daufderheide/racecoordinator_ai/issues/869)).

#### 🐛 Key Fixes from v1.0.1
- **Raceday**: Account for minimized state in layout editor position clamping.
- **Race Session**: Preserved active race during browser refresh grace period.
- **Rotations**: Fixed custom rotation editor heat drag-and-drop ([#986](https://github.com/daufderheide/racecoordinator_ai/issues/986)).
- **Avatars**: Clarified placeholder text on team and driver avatars ([#982](https://github.com/daufderheide/racecoordinator_ai/issues/982)).
- **Raceday Setup**: Adjusted mouseover, left-click, and keyboard navigation handling for racing and available lists ([#983](https://github.com/daufderheide/racecoordinator_ai/issues/983)).
- **Audio**: Resolved asset UUIDs in audio set entries to download endpoints ([#973](https://github.com/daufderheide/racecoordinator_ai/issues/973)).
- **Serial & Hardware**: Prevented host sleep, added serial write timeouts, and auto-recovered on microcontroller reboot ([#934](https://github.com/daufderheide/racecoordinator_ai/issues/934)).
- **Analog LEDs**: Fixed analog LED state during start sequence (yellow flag LEDs off during green start) ([#953](https://github.com/daufderheide/racecoordinator_ai/issues/953)).
- **Timers**: Stabilized auto-start/advance timers, track calls, and countdown audio cascade ([#881](https://github.com/daufderheide/racecoordinator_ai/issues/881)).
- **False Starts**: Fixed false start penalty handling to properly adjust lap counts and reaction times ([#910](https://github.com/daufderheide/racecoordinator_ai/issues/910)).

#### ⚡ Improvements from v1.0.1
- Synchronized serial writes and connection lifecycles to prevent thread contention.
- Coalesced realtime prediction updates and prewarmed theme flags.
- Optimized startup backfills, ticker delay calculations, and audio abort handling.
- Standardized hardware and demo protocol schedulers to named daemon threads.
- Eliminated scheduler self-deadlock, optimized standings indexing, and memoized timer options.

<details>
<summary>🔍 <b>Full Commit History</b></summary>

<p>View full commit comparison on <a href="https://github.com/daufderheide/racecoordinator_ai/compare/v1.0.0...v1.0.2">GitHub</a></p>
</details>

## [v1.0.1] - 2026-10-22

### 🚀 New Features

- add shortcut to toggle between edit and view mode fix: changed they eye icon to a checkmark to make it more identifiable. [#947](https://github.com/daufderheide/racecoordinator_ai/issues/947) ([26b04c90](https://github.com/daufderheide/racecoordinator_ai/commit/26b04c90))
- **updater**: warn and confirm when downgrading release versions.  Also made it so that when configured for alpha releases, it will only discover alpha releases ([b87d3291](https://github.com/daufderheide/racecoordinator_ai/commit/b87d3291))
- add Arduino and Phidget editor "active low analog led" config options. [#911](https://github.com/daufderheide/racecoordinator_ai/issues/911) ([0c993d0a](https://github.com/daufderheide/racecoordinator_ai/commit/0c993d0a))
- Added more port diagnosis when RC AI cannot be started because port 7070 is busy/not available.  This will be useful for users to help troubleshoot what's going on. ([f258adde](https://github.com/daufderheide/racecoordinator_ai/commit/f258adde))
- for the heat-view widget, changed 'use lane background colors' to use lane colors' and disabled summary row text color controls when lane colors are enabled.  Coloring is now completely controlled by the track lane data or the text color set in the widget. [#897](https://github.com/daufderheide/racecoordinator_ai/issues/897) [skip-screendiffs] ([7df44d18](https://github.com/daufderheide/racecoordinator_ai/commit/7df44d18))
- Auto hide the countdown widget when a different widget is selected. [#869](https://github.com/daufderheide/racecoordinator_ai/issues/869) [skip-screendiffs] ([29801310](https://github.com/daufderheide/racecoordinator_ai/commit/29801310))
- Added 'show summary for future heats' option for the heat list widget.  This allows all heats to be shown with the same size and column data [#869](https://github.com/daufderheide/racecoordinator_ai/issues/869) [skip-screendiffs] ([5f63db0f](https://github.com/daufderheide/racecoordinator_ai/commit/5f63db0f))

### 🐛 Bug Fixes

- **raceday**: account for minimized state in layout editor position clamping [skip-screendiffs] ([61b68285](https://github.com/daufderheide/racecoordinator_ai/commit/61b68285))
- **race**: preserve active race during browser refresh grace period ([d4446765](https://github.com/daufderheide/racecoordinator_ai/commit/d4446765))
- Fixed custom rotation editor heat drag and drop [#986](https://github.com/daufderheide/racecoordinator_ai/issues/986) [skip-screendiffs] ([bd00af24](https://github.com/daufderheide/racecoordinator_ai/commit/bd00af24))
- Clarify text on team and driver avatar when no image is selected [#982](https://github.com/daufderheide/racecoordinator_ai/issues/982) ([e14739e6](https://github.com/daufderheide/racecoordinator_ai/commit/e14739e6))
- adjust mouse over/left click and keyboard handleing for the racing and available lists on the raceday setup page [#983](https://github.com/daufderheide/racecoordinator_ai/issues/983) ([ddb62208](https://github.com/daufderheide/racecoordinator_ai/commit/ddb62208))
- **audio**: resolve asset UUIDs in audio set entries to download endpoint [#973](https://github.com/daufderheide/racecoordinator_ai/issues/973) [skip-screendiffs] ([dc152413](https://github.com/daufderheide/racecoordinator_ai/commit/dc152413))
- resolve widget discovery 404 errors and duplicate empty lane tracking keys" [skip-screendiffs] ([cd2677f3](https://github.com/daufderheide/racecoordinator_ai/commit/cd2677f3))
- add core server app entry point and client subscription management logic.  This helps shutdown and startup when rc ai is already running [#908](https://github.com/daufderheide/racecoordinator_ai/issues/908) [skip-screendiffs] ([8e02bf37](https://github.com/daufderheide/racecoordinator_ai/commit/8e02bf37))
- **race**: prevent racetime reset on restart during auto segment finish lap [#958](https://github.com/daufderheide/racecoordinator_ai/issues/958) ([18a9c09f](https://github.com/daufderheide/racecoordinator_ai/commit/18a9c09f))
- **serial**: prevent host sleep, add serial write timeout, and auto-recover on microcontroller reboot [#934](https://github.com/daufderheide/racecoordinator_ai/issues/934) ([22fff6d4](https://github.com/daufderheide/racecoordinator_ai/commit/22fff6d4))
- **raceday**: Fixed state of analog leds.  In particular yellow flag leds were on during the start sequence. [#953](https://github.com/daufderheide/racecoordinator_ai/issues/953) ([df65b8ce](https://github.com/daufderheide/racecoordinator_ai/commit/df65b8ce))
- **raceday**: remove automatic updates option from options menu ([21ac049d](https://github.com/daufderheide/racecoordinator_ai/commit/21ac049d))
- fixed export of the custom rotation name.  Also removed the custom rotation asset id as it's not usefull to the user [#938](https://github.com/daufderheide/racecoordinator_ai/issues/938) ([913274a8](https://github.com/daufderheide/racecoordinator_ai/commit/913274a8))
- **raceday-setup**: support enter key on mouse-selected drivers [#940](https://github.com/daufderheide/racecoordinator_ai/issues/940) [skip-screendiffs] ([5aeb7759](https://github.com/daufderheide/racecoordinator_ai/commit/5aeb7759))
- changed the delete object confirmation from the browser system confirmation to the RC AI confirmation fix: added delete ability in view mode to the season and event pages.  This is consistent with the other pages [#942](https://github.com/daufderheide/racecoordinator_ai/issues/942) ([6dadacee](https://github.com/daufderheide/racecoordinator_ai/commit/6dadacee))
- fixed selecting image names with the mouse, it no longer drags the image fix: fixed being able to edit multiple assets at one time [#944](https://github.com/daufderheide/racecoordinator_ai/issues/944) [#943](https://github.com/daufderheide/racecoordinator_ai/issues/943) [skip-screendiffs] ([4af79d15](https://github.com/daufderheide/racecoordinator_ai/commit/4af79d15))
- Clicking the trashcan on the avatar in the driver editor now correctly removes the image [#946](https://github.com/daufderheide/racecoordinator_ai/issues/946) [skip-screendiffs] ([bd95dcab](https://github.com/daufderheide/racecoordinator_ai/commit/bd95dcab))
- Added !isConnected safeguard for TM to prevent data from being sent before the port is open ([21596348](https://github.com/daufderheide/racecoordinator_ai/commit/21596348))
- Fixed renaming default theme/layouts and the names displayed in places like the race summary on the raceday setup page. [#930](https://github.com/daufderheide/racecoordinator_ai/issues/930) [skip-screendiffs] ([968ee365](https://github.com/daufderheide/racecoordinator_ai/commit/968ee365))
- prevent backfilling deleted default themes, layouts, and races [#933](https://github.com/daufderheide/racecoordinator_ai/issues/933) [skip-screendiffs] ([11f98fe8](https://github.com/daufderheide/racecoordinator_ai/commit/11f98fe8))
- handle drift laps and pending times correctly during heat transitions [#929](https://github.com/daufderheide/racecoordinator_ai/issues/929) ([dcb77006](https://github.com/daufderheide/racecoordinator_ai/commit/dcb77006))
- **heat-list**: Updated the Heat Columns 'Auto (Responsive)' option including the default heat list widget configuration to fit names and columns better into the layout. [#916](https://github.com/daufderheide/racecoordinator_ai/issues/916) ([94af8398](https://github.com/daufderheide/racecoordinator_ai/commit/94af8398))
- select next driver after adding or removing via keyboard navigation on raceday setup [#912](https://github.com/daufderheide/racecoordinator_ai/issues/912) ([3395e6f7](https://github.com/daufderheide/racecoordinator_ai/commit/3395e6f7))
- Set the theme name as the title of the new page when opened from the raceday window menu [#915](https://github.com/daufderheide/racecoordinator_ai/issues/915) [skip-screendiffs] ([5726a587](https://github.com/daufderheide/racecoordinator_ai/commit/5726a587))
- Fixed xls export so that the race info on the sammary tab output the correct track data.  Also adjusted the column widths automatically based on size and left justified all cell values. [#914](https://github.com/daufderheide/racecoordinator_ai/issues/914) [skip-screendiffs] ([dc61c127](https://github.com/daufderheide/racecoordinator_ai/commit/dc61c127))
- Fixed false start penalty handling to properly adjust lap counts and handle subsequent reaction times. [#910](https://github.com/daufderheide/racecoordinator_ai/issues/910) [skip-screendiffs] ([fad4474e](https://github.com/daufderheide/racecoordinator_ai/commit/fad4474e))
- **raceday**: stabilize auto-start/advance timers, track calls, and countdown audio [skip-screendiff] [#881](https://github.com/daufderheide/racecoordinator_ai/issues/881) ([aba288c1](https://github.com/daufderheide/racecoordinator_ai/commit/aba288c1))
- Changed lane-view column 'Lap Count' to "Lap Count (Raw)" for a bit more clarity [#893](https://github.com/daufderheide/racecoordinator_ai/issues/893) [skip-screendiffs] ([a71408b6](https://github.com/daufderheide/racecoordinator_ai/commit/a71408b6))
- Update the xls export template per user request [#898](https://github.com/daufderheide/racecoordinator_ai/issues/898) ([a7cbd71a](https://github.com/daufderheide/racecoordinator_ai/commit/a7cbd71a))
- Changed how countdown blur works as on some gpus it doesn't work right.  This should also be a performance optimization, although it doesn't look as good, but it's good enough: [#899](https://github.com/daufderheide/racecoordinator_ai/issues/899) ([995cb29c](https://github.com/daufderheide/racecoordinator_ai/commit/995cb29c))
- prompt with confirmation dialog when leaving ended race [#900](https://github.com/daufderheide/racecoordinator_ai/issues/900) [skip-screendiffs] ([cc5a30cf](https://github.com/daufderheide/racecoordinator_ai/commit/cc5a30cf))
- reset race ended and connection state when restarting race session [#900](https://github.com/daufderheide/racecoordinator_ai/issues/900) [skip-screendiffs] ([7174420b](https://github.com/daufderheide/racecoordinator_ai/commit/7174420b))
- Fixed Starting state timer to use a proper timer rather than a constant 'tick' timer. ([fc6037f8](https://github.com/daufderheide/racecoordinator_ai/commit/fc6037f8))
- prevent redirect to raceday-setup when acknowledging save modals after race ends [#878](https://github.com/daufderheide/racecoordinator_ai/issues/878) [skip-screendiffs] ([6a4ae651](https://github.com/daufderheide/racecoordinator_ai/commit/6a4ae651))
- **installer**: exclude redundant portable setup scripts from windows installer.  This should fix issues with having to skip files during the install [#876](https://github.com/daufderheide/racecoordinator_ai/issues/876) ([cf26c841](https://github.com/daufderheide/racecoordinator_ai/commit/cf26c841))
- Updated scrollbar so that its always visible when needed.  This should prevent user confusion as to what can be scrolled and what cannot [#890](https://github.com/daufderheide/racecoordinator_ai/issues/890) [skip-screendiffs] ([c998ad1d](https://github.com/daufderheide/racecoordinator_ai/commit/c998ad1d))
- **heat-list**: Fixed group titles for heat list component. [#869](https://github.com/daufderheide/racecoordinator_ai/issues/869) [#874](https://github.com/daufderheide/racecoordinator_ai/issues/874) [skip-screendiffs] ([36f61826](https://github.com/daufderheide/racecoordinator_ai/commit/36f61826))
- **raceday**: ensure driver station/view display back/forward nav buttons and theme windows show no hardcoded navigation.  Also ensure heat, race, season, predictions results, etc windows show a close button when in full screen mode. [#885](https://github.com/daufderheide/racecoordinator_ai/issues/885) ([5382813a](https://github.com/daufderheide/racecoordinator_ai/commit/5382813a))
- Attempt to make the heat, race and driver results pages more readable by making the foreground data standout over the background more [#870](https://github.com/daufderheide/racecoordinator_ai/issues/870) ([a3336144](https://github.com/daufderheide/racecoordinator_ai/commit/a3336144))
- Extended editor object selector (drriver, race, track, etc) to the bottom of the page or as far as needed to minimize scrolling when large numuber of items have been created [#865](https://github.com/daufderheide/racecoordinator_ai/issues/865) [skip-screendiffs] ([7d362757](https://github.com/daufderheide/racecoordinator_ai/commit/7d362757))
- Trying to fix client side start lamp synchronization but pre-loading start lamp images, and adding caching to the get request. [#871](https://github.com/daufderheide/racecoordinator_ai/issues/871) [skip-screendiffs] ([46ed328d](https://github.com/daufderheide/racecoordinator_ai/commit/46ed328d))
- Updated default countdown images to be pixel correct.  This prevents them from slightly shifting positions on screen which is particularly noticeable when the blur effects are disabled: [#866](https://github.com/daufderheide/racecoordinator_ai/issues/866) [skip-screendiffs] ([64615c3c](https://github.com/daufderheide/racecoordinator_ai/commit/64615c3c))
- localize leaderboard widget title with RD_WIN_LEADER_BOARD key ([dbf82f16](https://github.com/daufderheide/racecoordinator_ai/commit/dbf82f16))
- Unify tooltip icons, including making all delet operations a red trash can to signify a dangerous operation. ([67774bb2](https://github.com/daufderheide/racecoordinator_ai/commit/67774bb2))
- Changed default countdown lamps so they do not overlap fix: Auto-enable countdown preview if the countdown widget is selected. [#859](https://github.com/daufderheide/racecoordinator_ai/issues/859) ([021b6061](https://github.com/daufderheide/racecoordinator_ai/commit/021b6061))
- Fixed driver editor audio expander and track editor lane expander.  They both required multiple clicks to open/close properly [skip-screendiffs] ([cfded194](https://github.com/daufderheide/racecoordinator_ai/commit/cfded194))
- Removed duplicate delete widget button in the widget inspector ([4a06b3fd](https://github.com/daufderheide/racecoordinator_ai/commit/4a06b3fd))

### ⚡ Improvements & Refactoring

- **serial**: synchronize serial writes and connection lifecycle to prevent thread contention ([6011d7be](https://github.com/daufderheide/racecoordinator_ai/commit/6011d7be))
- **race**: coalesce realtime prediction updates and prewarm theme flags [skip-screendiff] ([acb86c69](https://github.com/daufderheide/racecoordinator_ai/commit/acb86c69))
- optimize startup backfills, ticker delay calculations, and audio abort handling [skip-screendiff] ([90fed865](https://github.com/daufderheide/racecoordinator_ai/commit/90fed865))
- standardize hardware and demo protocol schedulers to named daemon threads [skip-screendiffs] ([68e59442](https://github.com/daufderheide/racecoordinator_ai/commit/68e59442))
- deduplicate pre-race prediction simulations and make lane QR codes lazy [skip-screendiffs] ([f38eb9cb](https://github.com/daufderheide/racecoordinator_ai/commit/f38eb9cb))
- eliminate scheduler self-deadlock, optimize standings indexing and memoize timer options [skip-screendiffs] ([a3dab0f0](https://github.com/daufderheide/racecoordinator_ai/commit/a3dab0f0))
- offload lap predictions to daemon worker and remove redundant ngZone.run() [skip-screendiffs] ([9bf7d372](https://github.com/daufderheide/racecoordinator_ai/commit/9bf7d372))
- eliminate hot-path SQLite DDL, ticker lock contention [skip-screendiffs] ([f1e7c96b](https://github.com/daufderheide/racecoordinator_ai/commit/f1e7c96b))
- Warm / Reuse StartingTicker:  To eliminate the ~150 ms initial tick jitter on older CPUs when starting/aborting, we can avoid creating and tearing down a brand-new ScheduledExecutorService on every abort/start, or move non-critical database deletions (deletePredictionEvaluationRecord) off the critical ticker startup path. ([803548dc](https://github.com/daufderheide/racecoordinator_ai/commit/803548dc))
- **timer**: async websocket broadcast queue, racetime coalescing, and telemetry batching [#880](https://github.com/daufderheide/racecoordinator_ai/issues/880) [skip-screendiff] ([541dfcee](https://github.com/daufderheide/racecoordinator_ai/commit/541dfcee))
- **timer**: eliminate ticker drift, async auto-save, and countdown audio cascade [skip-screendiffs] ([127e9e0e](https://github.com/daufderheide/racecoordinator_ai/commit/127e9e0e))

<details>
<summary>🔍 <b>Full Commit History</b></summary>

<p>View full commit comparison on <a href="https://github.com/daufderheide/racecoordinator_ai/compare/v1.0.0...v1.0.1">GitHub</a></p>
</details>

## [v1.0.0] - 2026-09-27

### 🎉 Initial Release

Initial release.

View the full commit history on [GitHub](https://github.com/daufderheide/racecoordinator_ai/commits/v1.0.0).
