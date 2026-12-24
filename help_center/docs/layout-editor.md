# Layout Editor

The **Layout Editor** provides a dedicated, full-screen canvas interface for customizing, organizing, and designing visual screen layouts for Race Coordinator 2. It shares the same unified toolbar, object selection, read-only protection, and edit mode lifecycle used across the Driver, Track, and Race editors.

---

## Overview & Navigation

The Layout Editor is accessible from several locations across the application:

- **Race Day Setup Toolbar**: Select **Customization > Layout Editor** (`/layout-editor` or `/layout-manager`).
- **Race Day Customization Menu**: Select **Customization > Layout Editor** (`/layout-editor`). Navigating during an active race preserves race connection and state.
- **UI Editor**: Click **Open Layout Editor** from the UI Layouts section in the UI Editor (`/ui-editor`).

### Read-Only and Edit Mode Lifecycle

- **Read-Only Mode (Default)**: Layout properties, canvas widgets, dimensions, and inspector fields are protected against accidental modifications.
- **Edit Mode**: Clicking the **Edit** (pencil) icon on the toolbar unlocks the layout canvas, zoom controls, widget repositioning/resizing, and inspector editing.
- **Auto-Save & Validation**: When leaving edit mode, changes are validated (e.g. ensuring a unique, non-empty layout name) and saved. Invalid configurations prompt an alert and keep the editor in Edit Mode.
- **Discard Changes**: Exiting or navigating away with unsaved edits displays the standard discard confirmation modal, protecting against data loss.
- **Undo / Redo**: Fully integrated with standard undo/redo controls (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Cmd</kbd>+<kbd>Z</kbd> and <kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>).

All built-in Raceday secondary windows (**Heat Results**, **Race Results**, **Season Results**, **Prediction Results**, **ELO Rankings**, and **Driver Results**) are editable Layout Editor designs made from elemental widgets (grids, line/bar graphs, heat selectors, ELO filters, status banners, labels, and action buttons). Configure custom View menu entries and layouts directly in the **Menu Bar** widget inspector.

---

## Toolbar Actions

The top toolbar provides standardized management actions:

- **Layout Selector**: Dropdown to select any system or user-defined layout, sorted naturally with localized default names (*Default Raceday UI*, *Default Practice UI*, *Default Driver Station UI*).
- **Edit / Done Editing**: Toggles between Read-Only Mode and Edit Mode.
- **Widget Library (<span class="material-icons">widgets</span>)**: Toggles visibility of the floating Widget Library toolbox.
- **Widget Configuration (<span class="material-icons">tune</span>)**: Toggles visibility of the Widget Configuration sidebar panel.
- **Countdown Preview (<span class="material-icons">visibility</span>)**: Toggles a live countdown light sequence preview on the canvas without starting an actual race.
- **Add Layout (<span class="material-icons">add</span>)**: Opens a template selection dialog allowing you to create a new layout from any default Race Coordinator 2 layout (*Race Day (RC2)*, *Practice (RC2)*, *Fuel (RC2)*, *Driver Station (RC2)*) or start from a completely empty layout.
- **Copy Layout (<span class="material-icons">content_copy</span>)**: Duplicates the currently selected layout under a unique name (e.g. *Layout Name (Copy)*).
- **Delete Layout (<span class="material-icons">delete</span>)**: Deletes the current custom layout after confirmation. System default layouts are protected and cannot be deleted.
- **Help Tour (<span class="material-icons">help_outline</span>)**: Launches an interactive guided tour highlighting the layout selector, header actions, raceday canvas, widget library, and widget inspector.

---

## Canvas & Resolution Controls {: #layout-controls }

Located in the controls bar beneath the toolbar:

### Aspect Ratio & Resolution Presets
Select an aspect ratio preset (**16:9**, **16:10**, **4:3**, **21:9**, **Custom**, or **Dynamic Height (1920px Scrollable)**) to automatically configure the base canvas dimensions (e.g. 1920×1080, 1920×1200, 1440×1080). Choosing **Dynamic Height** keeps a 1920px base width, switches scaling to **Fit Width**, and expands or contracts the page height automatically to fit all widgets and expanding content blocks.

### Scaling Modes
- **Auto-Fit (Uniform Scale)**: Preserves widget aspect ratio while fitting the target screen.
- **Stretch to Fit**: Stretches widgets independently across width and height.
- **Fixed / 1:1 Pixel Mapping**: Retains exact coordinate dimensions without scaling.
- **Fit Width (Scrollable Canvas)**: Scales the canvas width proportionally to the window width while allowing smooth vertical scrolling for tall analytics and results pages.

### Zoom Controls
- Adjust zoom smoothly from **25%** to **400%** using the **-** and **+** buttons or by typing a percentage directly.
- Click **Reset Zoom** to restore 100% zoom.
- Zoom settings are remembered in local browser storage per layout.

### Widget Library & Configuration Controls {: #widget-panels }

In the **Heat List** widget, open **Content** and change **Layout** to **Table** to show one row per heat. Choose whether to display status, groups and lane assignments. Lane assignments use the current driver and team names, and lane colours can be switched off independently. Choose **Cards** to use the heat card and summary options. Turn on **Expandable Heat Details** and select a heat number to see the upcoming lineup, live timing or completed results.

To build a Records panel, add Label widgets and choose a record holder or value under **Content source**. The possible sources are the all-time best lap, the all-time best score, the fastest lap of the current race, and the fastest lap of the current heat. Number labels can use zero to three decimal places. Choose dashes, a blank, or your own text for missing data. Use ordinary Labels for headings and position each widget on the canvas.

To place the race clock on its own, choose **Race Timer** under **Content source**. The label follows the built-in timer’s display, including automatic countdowns. The editor shows a sample time for positioning. Add a separate text label for a caption.

Located on the main toolbar to the left of the countdown preview icon:
- **Widget Library (<span class="material-icons">widgets</span>)**: Toggles visibility of the floating Widget Library toolbox. Clicking also unminimizes the toolbox and ensures it is clamped within the visible screen area if previously moved off-screen.
- **Widget Configuration (<span class="material-icons">tune</span>)**: Toggles visibility of the Widget Configuration sidebar panel. When hidden, the canvas can extend across the full width of the page if it makes sense for the layout's aspect ratio (just like in read-only mode).
- **Dark / Yellow Panel (<span class="material-icons">dark_mode</span> / <span class="material-icons">light_mode</span>)**: Located in the floating toolbox header to switch the Widget Library between the classic yellow theme and dark mode (saved in your browser).
- **Reset Position (<span class="material-icons">restart_alt</span>)**: Located in the floating toolbox header to instantly return the toolbox to its default top-left origin `(0, 0)`.
- **Minimize (<span class="material-icons">keyboard_arrow_up</span> / <span class="material-icons">keyboard_arrow_down</span>)**: Collapses the toolbox to a compact header bar to free up canvas workspace while keeping the library immediately accessible.

---

## Widget Canvas & Inspector {: #canvas-and-widgets }

The canvas serves as an authentic live preview of your layout exactly as drivers and spectators will experience it during a race event. In **Edit Mode**, you can add, remove, reposition, resize, and configure the widgets that make up the layout.

### Canvas Interactions
- **Placement & Selection**: Click any widget directly on the canvas or pick it from the **Select Widget** dropdown in the top controls bar.
- **Repositioning & Sizing**: Drag widgets freely across the canvas. Use the Configuration Inspector panel to enter exact numeric **X**, **Y**, **Width**, and **Height** coordinates.
- **Keyboard Nudging**:
  - <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Nudges the selected widget by 1px.
  - <kbd>Shift</kbd> + <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Nudges the selected widget by 10px.
  - <kbd>Delete</kbd> or <kbd>Backspace</kbd>: Removes the selected widget.
- **Replicate Lanes**: Replicate a selected lane column card across all active track lanes, heat positions, overall standings, or driver seeds.
- **Stacked Columns Detection & Repair**: The editor automatically detects duplicate or overlapping columns across lane grids. An alert banner provides one-click **Quick Fix** or **Review Issues** in an interactive dialog.

### Available Widgets & Configuration Options

Race Coordinator 2 includes a comprehensive collection of built-in widgets:

1. **Leaderboard / Grid**:
   - **Purpose**: Displays a live tabular leaderboard of drivers, positions, lap counts, telemetry metrics, and gaps.
   - **Configuration Options**: Data source (**Heat Data** vs. **Overall Race Data**), **Expand to Match Lane Count** (for Heat Data grids, automatically adapts the grid at race time to match the track's active lane count so one layout works across 2, 4, 6, or more lanes), custom column order and visibility, row heights, sorting rules, automatic paging for fields larger than the screen, and custom typography.
2. **Lane Column (Modular Cards)**:
   - **Purpose**: Renders telemetry data for a single lane, finishing position, overall rank, or (when placed standalone for **Heat Track Calls** or **Overall Track Calls**) heat/race-wide pause & track call counts as an independent modular card.
   - **Configuration Options**: Target binding (**Track Lane 1–8**, **Heat Position**, **Overall Standings**, or **Driver Seed**; omitted when **Scope** is set to **Total** on standalone track call widgets), up to 8 perimeter **Inset Slots** (for avatars, secondary metrics, or custom badges), title bar settings, text alignment, foreground/background coloring, borders, and font scaling.
3. **Timer & Total Time**:
   - **Purpose**: Displays the heat remaining time, heat elapsed time, or overall event duration.
   - **Configuration Options**: Display presets (**Dynamic**, **Minutes & Seconds**, **Full Clock**, **Total Seconds**), sub-second precision thresholds (e.g. show decimals in the final 10 seconds), format preview, **Status Text** settings (**Show status text** master toggle, **Uppercase** formatting, and individual **Show**, custom label, **Top** / **Bottom** position, **Outer glow** [color, size, intensity], and **Pulse** [cycle, min opacity, scale] controls for **Auto-Starting**, **Auto-Advancing**, **Warmup**, **Cooldown**, and **Allow Finish**), and individual typography/font size controls in the **Text** folder.
4. **Countdown Widget (Start Lights)**:
   - **Purpose**: Visual start sequence lights with synchronized start audio.
   - **Configuration Options**: Lamp count (1 to 10), horizontal or vertical orientation, fade-in animation, background blur, and lamp glow effects.
5. **Action Buttons**:
   - **Purpose**: Interactive touch and click buttons for race control.
   - **Configuration Options**: Trigger actions (**Start/Pause**, **Yellow Flag / Track Call**, **Audio Callout**, **Reset**, **Layout Switch**), custom button text, vector Material Icons, and color styling.
6. **Records Widget**:
   - **Purpose**: Displays track and session records (all-time fastest lap, fastest lane lap, total laps record) and driver achievements.
   - **Configuration Options**: Record metric types, title formatting, typography, and background styling.
7. **Image Widget**:
   - **Purpose**: Renders circuit diagrams, sponsor banners, club logos, and graphic assets.
   - **Configuration Options**: Image URL/path from asset manager, scaling mode (**Fit**, **Fill**, **Stretch**), opacity, and border radius.
8. **Text Info Widgets (Heat Info, Race Name, Event Name, Season Name, Track Name)**:
   - **Purpose**: Displays dynamic race metadata tags (Race Name, Heat Info, Track Name, Event Name, Season Name).
   - **Configuration Options**: **Heat Info** and **Race Name** allow toggling (**Show label**) or customizing (**Label text**) the prefix label under **Content**, plus font family, size, style, alignment, and colors for label and value.
9. **Menu Bar Widget**:
   - **Purpose**: Top-level race day menu bar: **Home** (back to setup, save, export, history), **Race Control** (heat controls, track power, corrections), **View** (secondary windows), **Customization** (editors), **Settings** (language), and **Help**. A badge on the right shows who is logged in (Viewer, Race Director or Admin); click it to log in or out.
   - **Configuration Options**: Toggle visibility for **Home**, **Race Control**, **View**, **Customization**, and **Settings** under **Content** (all enabled by default; **Help** is always shown and cannot be removed), plus menu text typography, colors, background, border (including **Border glow**), and layout options.
10. **Upcoming Heats (Next Heat & On Deck)**:
    - **Purpose**: Informs drivers of upcoming heat lineups and scheduled lane rotations.
    - **Configuration Options**: **Next Heat** allows toggling (**Show title**) or customizing (**Title text**) its header under **Content**, configuring title glow, row shading, alternating row contrast, and typography for title and lanes. Both **Next Heat** and **On Deck** support configurable **Row spacing** under **Layout** (**Auto**, **Compact**, or **Custom** with pixel **Row gap** and **Row padding**).
11. **Custom Widgets**:
    - **Purpose**: Dynamically loads external web components and telemetry gauges from your custom widgets folder.
    - **Configuration Options**: Custom property fields (colors, thresholds, toggles, text labels) defined in the widget manifest.
12. **Drift Indicator Widget**:
    - **Purpose**: Displays an indicator when a driver records a drift lap during the heat. When present on the layout (as a standalone widget, table column, or inset slot), it automatically replaces the default "drift" badge displayed beneath the lap time.
    - **Configuration Options**: Display mode (**Static Text** with customizable text, typography, and text color, or **Asset Image** selected from your image library), lane binding, background color (with optional lane color inheritance), borders, and inset placement.
13. **Min Lap Time Indicator Widget**:
    - **Purpose**: Displays an indicator when a driver triggers a minimum lap time event during the heat, remaining visible until the driver completes their next valid lap. Supports standalone widgets, table columns, and inset slots.
    - **Configuration Options**: Display mode (**Static Text** with customizable text, typography, and text color, or **Asset Image** selected from your image library), lane binding, background color (with optional lane color inheritance), borders, and inset placement.
14. **False Start Indicator Widget**:
    - **Purpose**: Displays an indicator when a driver triggers a false start, remaining visible until the driver completes their next counted lap or a new heat starts. Supports standalone widgets, table columns, and inset slots.
    - **Configuration Options**: Display mode (**Static Text** with customizable text, typography, and text color, or **Asset Image** selected from your image library), lane binding, background color (with optional lane color inheritance), borders, and inset placement.
15. **Clock Widget**:
    - **Purpose**: Displays the local PC time (or any configured IANA timezone) in digital, analog, or combined mode.
    - **Configuration Options**: Display style (**Digital**, **Analog**, or **Both** with stacked, side-by-side, or inside-dial layouts), 12/24-hour or system format, seconds, leading zeros, AM/PM, blinking/custom separator, tabular digits, digit glow, optional date display (above, below, or inline with preset or custom token patterns), timezone label, analog dial presets (*Classic*, *Modern*, *Swiss Railway*, *Motorsport Chronograph*, *Retro Vintage*), dial shape, numerals, tick marks, hand styles, sweep/tick second motion, and independent typography and color styling for every part.

16. **Graphs, Analytics & Elemental Window Widgets**:
    - **Race Line Graph (`race-line-graph`)**: Server-calculated lap-time or ranking-history charts scoped to either a selected heat or the full race.
    - **Lap Bar Chart (`lap-bar-chart`)**: Individual driver per-lap time bar chart with optional average reference line and personal-best bar highlighting.
    - **ELO History Graph (`elo-history-graph`)**: Multi-driver rating progression chart synced with the live ELO scope.
    - **Track Records (`track-records`)**, **Heat Lane Details (`heat-expanders`)**, **Driver Results (`driver-profile`, `driver-stats`, `driver-overall-standing`, `driver-heat-participations`)**, **Heat Selector (`heat-selector`)**, **ELO Filter Bar (`elo-filter-bar`)**, **Status Banner (`status-banner`)**, **Season Race Breakdown (`season-race-breakdown`)**, **ELO Matchups (`elo-matchups`)**, **ELO Table (`elo-table`)**, and **Prediction Table (`prediction-table`)**: Modular components for building custom secondary dashboards (including global and per-lane race records).
    - **Grid & Action Extensions**: Grids support a **Car Name (`car.name`)** column, **Heat Source** (*Current Active Heat* vs. *Selected Heat*), **Row Click Action** (*None* vs. *Open Driver Results*), and **Expand with Content (Push Page)** on vertical grids and results tables (enabled on Results/Season/Prediction/ELO pages so pages grow/shrink with rows and use a single page scrollbar); **Menu Bar** exposes editable **View Menu Entries**; **Label** supports season/prediction/ELO/driver summary sources; and **Action Button** includes **Open Driver Results**, **Open ELO Explorer**, **Refresh ELO**, and **Refresh Predictions**.

17. **Last Lap Time Indicator Widget (Heat & Overall Data)**:
    - **Purpose**: Displays a green or red directional arrow comparing a driver's most recent lap time against a configurable benchmark metric (personal average lap, median lap, previous lap, personal best, heat/overall leader metrics, lane/track records, or a custom target time). Available under both **Heat Data** (`lastLapTimeIndicator`) and **Overall Race Data** (`overallLastLapTimeIndicator`), supporting standalone cards, grid columns, `lane-view` columns, and inset slots.
    - **Configuration Options**: **Comparison Metric**, **Target Time (s)** (for custom benchmarks), **Arrow Direction** (**Green Up / Red Down** or **Green Down / Red Up**), lane/overall binding, alignment, and border styling.

For complete widget styling details, formulas, and custom widget development, see the [UI Editor Guide](ui-editor.md) and [Custom Widgets Guide](custom-widgets.md).

---

## Import, Export & Migration

- **Import Layout**: Import an existing layout JSON file via the file input.
- **Export Layout**: Download the active layout as a standalone JSON file.
- **Pre-Migration Backups**: For layouts upgraded from legacy versions, restore pre-migration backup snapshots or export migration diagnostics for troubleshooting.
---

## Canvas Background {: #canvas-background }

Each layout manages its own background independently. In **Edit Mode**, click empty canvas space or the **Canvas Background** (<span class="material-icons">wallpaper</span>) button in the controls bar to open the background inspector in the right-hand panel:

- **Presets**: Choose from curated styles (*RC Blue*, *Carbon Pit*, *Cyber Neon*, *Crimson Apex*, *Emerald Track*, *Checkered*, *Midnight Dark*, *Transparent*) or reset to default. Race Day layouts default to the classic Race Coordinator blue gradient, while Results layouts (*Heat Results*, *Race Results*, *Driver Results*) default to the built-in results backdrop image unless customized.
- **Fill & Image Modes**:
  - **Solid**: Pick any color with `0–100%` opacity or **Transparent** for stream overlays.
  - **Gradient**: Configure **Linear**, **Radial**, or **Conic** gradients with start color, optional center highlight stop, end color, angle/focal position, and spread.
  - **Image**: Select an image from your Asset Library with fit modes (**Cover**, **Contain**, **Stretch**, **Tile**), alignment, independent opacity, and optional color tint + blend mode (**Normal**, **Multiply**, **Overlay**, **Screen**).
- **Visual Effects**: Layer a procedural **Pattern Overlay** (**Telemetry Grid**, **Carbon Fiber**, **Racing Stripes**, **Checkered Flag**, **Dots**, **Scanlines**), dual **Ambient Glows**, an edge **Vignette**, and non-destructive backdrop filters (**Blur**, **Brightness**, **Contrast**, **Saturation**) without affecting widget crispness.
- **Display Scope**: For letterboxed layouts, choose whether the custom background fills the **Full screen** or only the **Layout frame**.
---

## Driver Audio Overrides {: #driver-audio }

In standard racing, each driver has personalized lap sounds and voice callouts configured in the [Driver Editor](driver-editor.md). Each layout also has a **Driver Audio Overrides** button (<span class="material-icons">graphic_eq</span>) in its controls bar to selectively override any of the driver audio events when that layout is displayed (for example, overriding lap sounds on a **Driver Station** window to speak `<Driver name> <Lap Time>` while the main Race Day window plays simple beeps).

- **Default Inherit Behavior**: By default, every override slot is unchecked (unset), so it inherits any override configured in the [Race Editor](race-editor.md#media-driver-audio) and otherwise falls back to each driver's configured sound profile. When set on a layout, layout overrides take precedence over race overrides per slot.
- **Per-Slot Override**: Enable any slot in Edit Mode to select a preset sound, uploaded audio asset, Text-to-Speech phrase (with `{driver}`, `{time}`, `{lane}`, `{lap}`, `{gap}` variables), or **None** (mute) for that layout.
- **Set All to None**: In Edit Mode, click **Set All to None** to override and mute every driver audio slot for this layout in one step. Use **Undo** to restore previous overrides.
- **Reset All Overrides**: Click **Reset Driver Overrides** in the toolbar to clear all overrides and revert every slot back to inheriting each driver's profile.
