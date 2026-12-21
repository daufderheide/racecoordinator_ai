import { EditorNavScroll } from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import { ArduinoConfig } from "@app/models/track";
import { TranslationService } from "@app/services/translation.service";

import {
  TRACK_CARD_ADD_INTERFACE,
  TRACK_CARD_GENERAL,
  TrackInterfaceLists,
} from "./track-editor-cards.helper";
import { TrackEditorNav, trackNavOptions } from "./track-editor-options.helper";
import { HARDWARE_TILES } from "./track-hardware-tiles";

const t = {
  translate: (key: string) => `t_${key}`,
} as unknown as TranslationService;

const lists = (
  counts: Partial<Record<keyof TrackInterfaceLists, number>> = {},
): TrackInterfaceLists => {
  const n = (k: keyof TrackInterfaceLists) =>
    Array.from({ length: counts[k] ?? 0 }, () => ({}) as ArduinoConfig);
  return {
    arduinoConfigs: n("arduinoConfigs"),
    trackmateConfigs: n("trackmateConfigs") as any,
    phidgetConfigs: n("phidgetConfigs") as any,
    bartConfigs: n("bartConfigs") as any,
    dsConfigs: n("dsConfigs") as any,
  };
};

describe("trackNavOptions", () => {
  it("lists the track settings and the hardware tiles without interfaces", () => {
    const options = trackNavOptions(lists(), t);
    expect(
      options
        .filter((o) => o.sectionId === TRACK_CARD_GENERAL)
        .map((o) => o.id),
    ).toEqual([
      "track-scale-select",
      "num-track-sections-input",
      "lane-editor-section",
    ]);
    expect(
      options
        .filter((o) => o.sectionId === TRACK_CARD_ADD_INTERFACE)
        .map((o) => o.id),
    ).toEqual(HARDWARE_TILES.map((tile) => tile.buttonId));
    expect(options.find((o) => o.id === "add-interface-btn")).toEqual({
      id: "add-interface-btn",
      sectionId: TRACK_CARD_ADD_INTERFACE,
      label: "t_TE_HW_ARDUINO",
      hint: undefined,
      keywords: "t_TE_HW_ARDUINO_DESC",
    });
  });

  it("translates labels, hints and keywords", () => {
    const lanes = trackNavOptions(lists(), t).find(
      (o) => o.id === "lane-editor-section",
    )!;
    expect(lanes.label).toBe("t_TE_CARD_LANES");
    expect(lanes.keywords).toContain("t_TE_BACKGROUND_COLOR");
  });

  it("adds every Arduino's settings and wiring groups under its card", () => {
    const options = trackNavOptions(lists({ arduinoConfigs: 2 }), t);
    const second = options.filter((o) => o.sectionId === "interface-arduino-1");
    const ids = second.map((o) => o.id);
    expect(ids).toContain("arduino-board-type-1");
    expect(ids).toContain("arduino-com-port-1");
    for (const key of [
      "lap",
      "segment",
      "pit",
      "relay",
      "call",
      "voltage",
      "lights",
      "rgb",
      "reserved",
    ]) {
      expect(ids).toContain(`arduino-wiring-${key}-1`);
    }
    expect(ids).toContain("arduino-voltage-section-1");
    expect(ids).toContain("arduino-led-section-1");
    expect(ids).toContain("arduino-pin-layout-1");
    const relays = second.find((o) => o.id === "arduino-wiring-relay-1")!;
    expect(relays.hint).toBe("t_AE_WIRING");
    expect(relays.keywords).toContain("Arduino 2");
  });

  it("numbers the other interfaces after the ones before them", () => {
    const options = trackNavOptions(
      lists({
        arduinoConfigs: 1,
        trackmateConfigs: 1,
        phidgetConfigs: 1,
        bartConfigs: 1,
        dsConfigs: 1,
      }),
      t,
    );
    const idsOf = (section: string) =>
      options.filter((o) => o.sectionId === section).map((o) => o.id);
    expect(idsOf("interface-trackmate-0")).toContain("commPort-1");
    expect(idsOf("interface-trackmate-0")).toContain("trakmate-pins-1");
    expect(idsOf("interface-phidget-0")).toContain("device-2");
    expect(idsOf("interface-phidget-0")).toContain("phidget-wiring-lap-2");
    expect(idsOf("interface-phidget-0")).toContain("phidget-wiring-relay-2");
    expect(idsOf("interface-phidget-0")).toContain("phidget-pin-layout-2");
    expect(idsOf("interface-bart-0")).toContain("deviceName-3");
    expect(idsOf("interface-bart-0")).toContain("bart-sensors-3");
    expect(idsOf("interface-ds-0")).toEqual([
      "commPort-4",
      "dsType-4",
      "ds-lanes-4",
    ]);
  });

  it("gives every option a label and a unique id", () => {
    const options = trackNavOptions(
      lists({
        arduinoConfigs: 2,
        trackmateConfigs: 1,
        phidgetConfigs: 1,
        bartConfigs: 1,
        dsConfigs: 1,
      }),
      t,
    );
    const ids = options.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const o of options) expect(o.label.length).toBeGreaterThan(2);
  });
});

describe("TrackEditorNav", () => {
  const host = () => {
    const arduino = jasmine.createSpyObj("arduino", [
      "ensureSectionsExpanded",
      "revealOption",
    ]);
    return {
      arduino,
      interfaceLists: lists({ arduinoConfigs: 1 }),
      arduinoEditors: { get: () => arduino } as any,
    };
  };

  beforeEach(() => jasmine.clock().install());
  afterEach(() => {
    jasmine.clock().uninstall();
    localStorage.removeItem("track_editor_cards");
  });

  it("searches the settings of the interfaces on the track", () => {
    const nav = new TrackEditorNav(t, host());
    expect(nav.options.map((o) => o.id)).toContain("arduino-com-port-0");
  });

  it("opens an interface editor's sub-sections with its card", () => {
    const h = host();
    const nav = new TrackEditorNav(t, h);
    nav.openSection("interface-arduino-0");
    expect(h.arduino.ensureSectionsExpanded).toHaveBeenCalled();
    expect(nav.activeSectionId).toBe("interface-arduino-0");
    jasmine.clock().tick(1);
  });

  it("reveals a found setting inside its editor and lights it up", () => {
    const h = host();
    const nav = new TrackEditorNav(t, h);
    const flash = spyOn(EditorNavScroll, "flashHighlight");
    const box = document.createElement("div");
    box.className = "wire-group";
    box.id = "arduino-wiring-reserved-0";
    document.body.append(box);
    nav.openOption({
      id: "arduino-wiring-reserved-0",
      sectionId: "interface-arduino-0",
      label: "Reserved",
    });
    expect(h.arduino.revealOption).toHaveBeenCalledWith(
      "arduino-wiring-reserved-0",
    );
    expect(nav.isOpen("interface-arduino-0")).toBeTrue();
    jasmine.clock().tick(1);
    expect(flash).toHaveBeenCalledWith(box);
    box.remove();
  });
});
