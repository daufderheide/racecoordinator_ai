import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Role } from "@app/models/role";

import { KeyboardShortcutsService } from "./keyboard-shortcuts.service";
import {
  canvasShortcuts,
  editorShortcuts,
  racedaySetupShortcuts,
  racedayShortcuts,
  registerPageShortcuts,
  SHORTCUT_TABS,
  tidyShortcut,
} from "./page-shortcuts";

@Component({ standalone: true, selector: "app-ks-host", template: "" })
class HostComponent {
  constructor() {
    registerPageShortcuts("host", () => [
      {
        id: "host-group",
        icon: "home",
        title: "HOST",
        rows: [{ label: "HOST_ROW", keys: ["Ctrl+H"] }],
      },
    ]);
  }
}

describe("page-shortcuts", () => {
  describe("registerPageShortcuts", () => {
    it("lists the page's shortcuts while it is open", () => {
      TestBed.configureTestingModule({ imports: [HostComponent] });
      const service = TestBed.inject(KeyboardShortcutsService);
      const fixture = TestBed.createComponent(HostComponent);
      expect(service.groups().map((g) => g.id)).toEqual([
        "host-group",
        "everywhere",
      ]);
      fixture.destroy();
      expect(service.groups().map((g) => g.id)).toEqual(["everywhere"]);
    });
  });

  describe("tidyShortcut", () => {
    it("capitalises and names the modifier keys the same way", () => {
      expect(tidyShortcut("ctrl + shift+f4")).toBe("Ctrl+Shift+F4");
      expect(tidyShortcut("control+a")).toBe("Ctrl+A");
      expect(tidyShortcut("cmd+b")).toBe("Ctrl+B");
      expect(tidyShortcut("option+x")).toBe("Alt+X");
      expect(tidyShortcut("escape")).toBe("Esc");
      expect(tidyShortcut("F9")).toBe("F9");
    });

    it("drops empty parts", () => {
      expect(tidyShortcut("alt++1")).toBe("Alt+1");
      expect(tidyShortcut("")).toBe("");
    });
  });

  describe("canvasShortcuts", () => {
    it("lists move and delete keys", () => {
      const groups = canvasShortcuts(false);
      expect(groups.length).toBe(1);
      expect(groups[0].id).toBe("canvas");
      expect(groups[0].rows.map((r) => r.label)).toEqual([
        "KS_MOVE_WIDGET",
        "KS_MOVE_WIDGET_FAR",
        "KS_DELETE_WIDGET",
      ]);
    });

    it("adds duplicate, copy/paste style and Esc when asked", () => {
      const labels = canvasShortcuts(true)[0].rows.map((r) => r.label);
      expect(labels).toEqual([
        "KS_MOVE_WIDGET",
        "KS_MOVE_WIDGET_FAR",
        "KS_DELETE_WIDGET",
        "KS_DUPLICATE_WIDGET",
        "KS_COPY_STYLE",
        "KS_PASTE_STYLE",
        "KS_KEEP_MAIN",
      ]);
    });
  });

  describe("racedayShortcuts", () => {
    const host = (over: any = {}) => ({
      isUIEditorMode: () => false,
      dataService: { getSystemStateValue: () => ({}) },
      authService: { currentRole: Role.DIRECTOR },
      track: { lanes: [{}, {}, {}, {}] },
      race: { practice: false },
      layout: { widgets: [] },
      ...over,
    });
    const ids = (h: any) => racedayShortcuts(h).map((g) => g.id);

    it("shows nothing while the layout editor is open", () => {
      expect(racedayShortcuts(host({ isUIEditorMode: () => true }))).toEqual(
        [],
      );
    });

    it("always lists race control", () => {
      const groups = racedayShortcuts(host());
      expect(groups.map((g) => g.id)).toEqual(["race-control"]);
      expect(groups[0].rows[0]).toEqual({
        label: "KS_SPACE_ACTION",
        keys: ["Space"],
      });
    });

    it("copes with a bare host", () => {
      expect(racedayShortcuts({}).map((g) => g.id)).toEqual(["race-control"]);
    });

    it("lists main power keys when there is a main relay", () => {
      const groups = racedayShortcuts(
        host({
          dataService: {
            getSystemStateValue: () => ({ hasMainRelay: true }),
          },
        }),
      );
      const power = groups.find((g) => g.id === "track-power")!;
      expect(power.rows.map((r) => r.label)).toEqual([
        "RD_MENU_MAIN_POWER_ON",
        "RD_MENU_MAIN_POWER_OFF",
      ]);
    });

    it("adds lane power keys for the track's lanes", () => {
      const h = host({
        dataService: {
          getSystemStateValue: () => ({ hasPerLaneRelays: true }),
        },
      });
      const power = racedayShortcuts(h).find((g) => g.id === "track-power")!;
      expect(power.rows[2]).toEqual({
        label: "KS_LANE_POWER_ON",
        keys: ["Alt+1–4"],
      });
      expect(power.rows[3].keys).toEqual(["Alt+Shift+1–4"]);
    });

    it("shows a single lane as 1 and caps lanes at 9", () => {
      const relays = {
        getSystemStateValue: () => ({ hasPerLaneRelays: true }),
      };
      const one = racedayShortcuts(
        host({ dataService: relays, track: { lanes: [{}] } }),
      ).find((g) => g.id === "track-power")!;
      expect(one.rows[2].keys).toEqual(["Alt+1"]);
      const many = racedayShortcuts(
        host({
          dataService: relays,
          track: { lanes: Array.from({ length: 12 }, () => ({})) },
        }),
      ).find((g) => g.id === "track-power")!;
      expect(many.rows[2].keys).toEqual(["Alt+1–9"]);
    });

    it("leaves out lane power when the track has no lanes", () => {
      const power = racedayShortcuts(
        host({
          dataService: {
            getSystemStateValue: () => ({ hasPerLaneRelays: true }),
          },
          track: { lanes: [] },
        }),
      ).find((g) => g.id === "track-power")!;
      expect(power.rows.length).toBe(2);
    });

    it("hides track power from viewers", () => {
      expect(
        ids(
          host({
            authService: { currentRole: Role.VIEWER },
            dataService: {
              getSystemStateValue: () => ({ hasMainRelay: true }),
            },
          }),
        ),
      ).toEqual(["race-control"]);
    });

    it("lists the practice keys in a practice session", () => {
      expect(ids(host({ race: { practice: true } }))).toEqual([
        "race-control",
        "practice",
      ]);
    });

    it("lists layout action buttons that have a shortcut", () => {
      const groups = racedayShortcuts(
        host({
          layout: {
            widgets: [
              {
                widgetType: "action-next-heat",
                customSettings: { shortcut: "ctrl + shift+n" },
              },
              { widgetType: "action-pause", customSettings: {} },
              { widgetType: "leaderboard", customSettings: { shortcut: "x" } },
              null,
            ],
          },
        }),
      );
      const buttons = groups.find((g) => g.id === "layout-buttons")!;
      expect(buttons.rows).toEqual([
        { label: "UE_WIDGET_TYPE_ACTION_NEXT_HEAT", keys: ["Ctrl+Shift+N"] },
      ]);
    });

    it("leaves out the buttons group when no button has a shortcut", () => {
      expect(
        ids(
          host({
            layout: { widgets: [{ widgetType: "action-pause" }] },
          }),
        ),
      ).toEqual(["race-control"]);
    });
  });

  describe("racedaySetupShortcuts", () => {
    it("lists the search box keys, the lane keys and Quit", () => {
      const groups = racedaySetupShortcuts();
      expect(groups.map((g) => g.id)).toEqual([
        "setup-search",
        "setup-lanes",
        "setup",
      ]);
      expect(groups[0].rows.map((r) => r.label)).toEqual([
        "KS_SETUP_MOVE",
        "KS_SETUP_ENTER",
        "KS_SETUP_ADD_ALL",
        "KS_SETUP_CLEAR",
        "KS_SETUP_EDIT",
      ]);
      expect(groups[1].rows.map((r) => r.label)).toEqual([
        "KS_SETUP_LANE_MOVE",
        "KS_SETUP_LANE_SWAP",
        "KS_SETUP_LANE_REMOVE",
      ]);
      expect(groups[2].rows).toEqual([
        { label: "RDS_MENU_QUIT", keys: ["Ctrl+Q"] },
      ]);
    });
  });

  describe("editorShortcuts", () => {
    it("lists every key the editor title bar offers", () => {
      const rows = editorShortcuts()[0].rows.map((r) => r.label);
      expect(rows).toEqual([
        "KS_PREV_ITEM",
        "KS_NEXT_ITEM",
        "KS_EDIT",
        "KS_UNDO",
        "KS_REDO",
        "KS_EXPAND_ALL",
      ]);
    });
  });

  describe("SHORTCUT_TABS", () => {
    it("has one tab per page, Everywhere last, each with keys", () => {
      expect(SHORTCUT_TABS.map((t) => t.id)).toEqual([
        "setup",
        "raceday",
        "editors",
        "layout",
        "everywhere",
      ]);
      for (const tab of SHORTCUT_TABS.slice(0, 4)) {
        const rows = tab.all().flatMap((g) => g.rows);
        expect(rows.length).withContext(tab.id).toBeGreaterThan(0);
      }
    });

    it("shows all Race Day keys, power and practice included", () => {
      const raceday = SHORTCUT_TABS.find((t) => t.id === "raceday")!;
      expect(raceday.all().map((g) => g.id)).toEqual([
        "race-control",
        "track-power",
        "practice",
      ]);
    });
  });
});
