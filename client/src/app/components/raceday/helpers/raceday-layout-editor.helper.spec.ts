import { RacedayLayoutEditorHelper } from "./raceday-layout-editor.helper";
import { WindowRole } from "./raceday-window-context.helper";

describe("RacedayLayoutEditorHelper", () => {
  describe("getDefaultLayout", () => {
    it("should return the unscaled factory layout for race-results window role", () => {
      const layout = RacedayLayoutEditorHelper.getDefaultLayout({
        activeWindowRole: "race-results",
      });
      const widgetIds = layout.widgets?.map((w) => w.id) ?? [];

      expect(layout.baseWidth).toBe(1920);
      expect(layout.scaleMode).toBe("fit-width");
      expect(widgetIds).toContain("w-rr-track-records");
      expect(widgetIds).toContain("w-rr-graph");
      expect(widgetIds).toContain("w-rr-graph-laps");
    });

    it("should return fresh factory layouts for all results window roles", () => {
      const roles: WindowRole[] = [
        "heat-results",
        "race-results",
        "season-results",
        "prediction-results",
        "elo-rankings",
        "driver-results",
      ];

      for (const role of roles) {
        const first = RacedayLayoutEditorHelper.getDefaultLayout({
          activeWindowRole: role,
        });
        const second = RacedayLayoutEditorHelper.getDefaultLayout({
          activeWindowRole: role,
        });
        expect(first.baseWidth).toBe(1920);
        expect(first.widgets?.length).toBeGreaterThan(0);
        expect(first).not.toBe(second);
      }
    });

    it("should fall back to default layout when no window role is set", () => {
      const layout = RacedayLayoutEditorHelper.getDefaultLayout({});
      expect(layout.widgets?.length).toBeGreaterThan(0);
    });
  });
});
