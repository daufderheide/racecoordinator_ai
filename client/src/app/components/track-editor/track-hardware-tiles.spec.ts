import { TrackInterfaceLists } from "./track-editor-cards.helper";
import { HARDWARE_TILES, hardwareCountOf } from "./track-hardware-tiles";

describe("track-hardware-tiles", () => {
  const lists = (): TrackInterfaceLists => ({
    arduinoConfigs: [{}, {}] as any,
    trackmateConfigs: [{}] as any,
    phidgetConfigs: [{}, {}, {}] as any,
    bartConfigs: [{}, {}, {}, {}] as any,
    dsConfigs: [] as any,
  });

  it("offers Arduino, Trackmate, Phidget and DS tiles, in that order", () => {
    expect(HARDWARE_TILES.map((t) => t.kind)).toEqual([
      "arduino",
      "trackmate",
      "phidget",
      "ds",
    ]);
  });

  it("keeps the old add-button ids", () => {
    expect(HARDWARE_TILES.map((t) => t.buttonId)).toEqual([
      "add-interface-btn",
      "add-trakmate-btn",
      "add-phidget-btn",
      "add-ds-btn",
    ]);
  });

  it("has a name and description key per tile", () => {
    for (const t of HARDWARE_TILES) {
      expect(t.nameKey).toMatch(/^TE_HW_/);
      expect(t.descKey).toBe(`${t.nameKey}_DESC`);
    }
  });

  it("counts the interfaces of each kind", () => {
    const l = lists();
    expect(hardwareCountOf(l, "arduino")).toBe(2);
    expect(hardwareCountOf(l, "trackmate")).toBe(1);
    expect(hardwareCountOf(l, "phidget")).toBe(3);
    expect(hardwareCountOf(l, "ds")).toBe(0);
  });
});
