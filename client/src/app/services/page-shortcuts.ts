import { DestroyRef, inject } from "@angular/core";
import { Role } from "@app/models/role";

import {
  KeyboardShortcutsService,
  ShortcutGroup,
  ShortcutProvider,
  ShortcutRow,
} from "./keyboard-shortcuts.service";

/**
 * Lists a page's shortcuts on the shortcuts sheet while the page is open.
 * Call it from a constructor or field initializer.
 */
export function registerPageShortcuts(
  id: string,
  provider: ShortcutProvider,
): void {
  const service = inject(KeyboardShortcutsService);
  inject(DestroyRef).onDestroy(service.register(id, provider));
}

/** "ctrl + shift+f4" → "Ctrl+Shift+F4" (layout button keys are free text). */
export function tidyShortcut(text: string): string {
  return text
    .split("+")
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => {
      const low = p.toLowerCase();
      if (low === "control" || low === "ctrl" || low === "cmd") return "Ctrl";
      if (low === "option") return "Alt";
      if (low === "escape") return "Esc";
      return p.charAt(0).toUpperCase() + p.slice(1);
    })
    .join("+");
}

/** Arrow keys, Delete and the copy keys of the layout editor's canvas. */
export function canvasShortcuts(extra: boolean): ShortcutGroup[] {
  const rows: ShortcutRow[] = [
    { label: "KS_MOVE_WIDGET", keys: ["↑", "↓", "←", "→"], join: "space" },
    { label: "KS_MOVE_WIDGET_FAR", keys: ["Shift+↑ ↓ ← →"] },
    { label: "KS_DELETE_WIDGET", keys: ["Delete", "Backspace"] },
  ];
  if (extra) {
    rows.push(
      { label: "KS_DUPLICATE_WIDGET", keys: ["Ctrl+D"] },
      { label: "KS_COPY_STYLE", keys: ["Ctrl+Alt+C"] },
      { label: "KS_PASTE_STYLE", keys: ["Ctrl+Alt+V"] },
      { label: "KS_KEEP_MAIN", keys: ["Esc"] },
    );
  }
  return [{ id: "canvas", icon: "open_with", title: "KS_GROUP_CANVAS", rows }];
}

/** Race Day while racing: race control, track power, practice, buttons. */
export function racedayShortcuts(host: any): ShortcutGroup[] {
  if (host.isUIEditorMode?.()) return [];
  const groups: ShortcutGroup[] = [
    {
      id: "race-control",
      icon: "flag",
      title: "KS_GROUP_RACE_CONTROL",
      rows: [
        { label: "KS_SPACE_ACTION", keys: ["Space"] },
        { label: "RD_MENU_START_RESUME", keys: ["Ctrl+S"] },
        { label: "RD_MENU_PAUSE", keys: ["Ctrl+P"] },
        { label: "RD_MENU_NEXT_HEAT", keys: ["Ctrl+N"] },
        { label: "RD_MENU_RESTART", keys: ["Ctrl+R"] },
        { label: "RD_MENU_SKIP_HEAT", keys: ["Ctrl+F5", "Alt+F5"] },
        { label: "RD_MENU_DEFER", keys: ["Ctrl+F6", "Alt+F6"] },
      ],
    },
  ];

  const state = host.dataService?.getSystemStateValue?.();
  const viewer = host.authService?.currentRole === Role.VIEWER;
  if (!viewer && (state?.hasMainRelay || state?.hasPerLaneRelays)) {
    const rows: ShortcutRow[] = [
      { label: "RD_MENU_MAIN_POWER_ON", keys: ["Alt+0"] },
      { label: "RD_MENU_MAIN_POWER_OFF", keys: ["Alt+Shift+0"] },
    ];
    const lanes = Math.min(host.track?.lanes?.length ?? 0, 9);
    if (state?.hasPerLaneRelays && lanes > 0) {
      const range = lanes > 1 ? `1–${lanes}` : "1";
      rows.push(
        { label: "KS_LANE_POWER_ON", keys: [`Alt+${range}`] },
        { label: "KS_LANE_POWER_OFF", keys: [`Alt+Shift+${range}`] },
      );
    }
    groups.push({
      id: "track-power",
      icon: "bolt",
      title: "RD_MENU_TRACK_POWER",
      rows,
    });
  }

  if (host.race?.practice) {
    groups.push({
      id: "practice",
      icon: "restart_alt",
      title: "KS_GROUP_PRACTICE",
      rows: [
        { label: "KS_RESET_LANE", keys: ["Ctrl+Alt+F1–F4"] },
        { label: "KS_RESET_ALL_LANES", keys: ["Ctrl+Alt+F12"] },
      ],
    });
  }

  const buttons: ShortcutRow[] = [];
  for (const widget of host.layout?.widgets ?? []) {
    const key = widget?.customSettings?.["shortcut"];
    if (!widget?.widgetType?.startsWith("action-") || !key) continue;
    buttons.push({
      label:
        "UE_WIDGET_TYPE_" + widget.widgetType.toUpperCase().replace(/-/g, "_"),
      keys: [tidyShortcut(String(key))],
    });
  }
  if (buttons.length) {
    groups.push({
      id: "layout-buttons",
      icon: "smart_button",
      title: "KS_GROUP_LAYOUT_BUTTONS",
      rows: buttons,
    });
  }
  return groups;
}

/** The Race Day setup page (home): the driver search box, the lanes. */
export function racedaySetupShortcuts(_host?: any): ShortcutGroup[] {
  return [
    {
      id: "setup-search",
      icon: "search",
      title: "KS_GROUP_SETUP_SEARCH",
      rows: [
        {
          label: "KS_SETUP_MOVE",
          keys: ["↑", "↓", "←", "→"],
          join: "space",
        },
        { label: "KS_SETUP_ENTER", keys: ["Enter"] },
        { label: "KS_SETUP_ADD_ALL", keys: ["Shift+Enter"] },
        { label: "KS_SETUP_CLEAR", keys: ["Esc"] },
        { label: "KS_SETUP_EDIT", keys: ["Ctrl+E"] },
      ],
    },
    {
      id: "setup-lanes",
      icon: "format_list_numbered",
      title: "KS_GROUP_SETUP_LANES",
      rows: [
        { label: "KS_SETUP_LANE_MOVE", keys: ["↑", "↓"], join: "space" },
        { label: "KS_SETUP_LANE_SWAP", keys: ["Alt+↑", "Alt+↓"] },
        { label: "KS_SETUP_LANE_REMOVE", keys: ["Delete", "Backspace"] },
      ],
    },
    {
      id: "setup",
      icon: "home",
      title: "KS_GROUP_THIS_PAGE",
      rows: [{ label: "RDS_MENU_QUIT", keys: ["Ctrl+Q"] }],
    },
  ];
}

/** What every editor page offers (the editor title bar's keys). */
export function editorShortcuts(): ShortcutGroup[] {
  return [
    {
      id: "editor",
      icon: "edit_note",
      title: "KS_GROUP_THIS_PAGE",
      rows: [
        { label: "KS_PREV_ITEM", keys: ["←", "[", "Q"] },
        { label: "KS_NEXT_ITEM", keys: ["→", "]", "E"] },
        { label: "KS_EDIT", keys: ["Ctrl+E"] },
        { label: "KS_UNDO", keys: ["Ctrl+Z"] },
        { label: "KS_REDO", keys: ["Ctrl+Y", "Ctrl+Shift+Z"] },
        { label: "KS_EXPAND_ALL", keys: ["X"] },
      ],
    },
  ];
}

/** One tab of the shortcuts sheet: a page and all of its keys. */
export interface ShortcutTab {
  id: "setup" | "raceday" | "editors" | "layout" | "everywhere";
  icon: string;
  title: string;
  /** The ids pages register with; the tab of the page on screen opens first. */
  pages: string[];
  /** Every key of the page, for when it is not the page on screen. */
  all: () => ShortcutGroup[];
}

/** All pages with keys, in menu order. Everywhere comes last. */
export const SHORTCUT_TABS: ShortcutTab[] = [
  {
    id: "setup",
    icon: "home",
    title: "KS_TAB_SETUP",
    pages: ["raceday-setup"],
    all: () => racedaySetupShortcuts(),
  },
  {
    id: "raceday",
    icon: "sports_score",
    title: "KS_TAB_RACEDAY",
    pages: ["raceday"],
    all: () =>
      racedayShortcuts({
        dataService: {
          getSystemStateValue: () => ({
            hasMainRelay: true,
            hasPerLaneRelays: true,
          }),
        },
        track: { lanes: [{}, {}, {}, {}] },
        race: { practice: true },
      }),
  },
  {
    id: "editors",
    icon: "edit_note",
    title: "KS_TAB_EDITORS",
    pages: ["editor-title"],
    all: () => editorShortcuts(),
  },
  {
    id: "layout",
    icon: "dashboard_customize",
    title: "KS_TAB_LAYOUT",
    pages: ["layout-editor"],
    all: () => canvasShortcuts(true),
  },
  {
    id: "everywhere",
    icon: "public",
    title: "KS_GROUP_EVERYWHERE",
    pages: [],
    all: () => [],
  },
];
