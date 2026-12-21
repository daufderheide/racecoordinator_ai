import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { Lane } from "@app/models/lane";
import { DsType } from "@app/models/track";
import { TranslationService } from "@app/services/translation.service";

import {
  arduinoSummary,
  bartSummary,
  createTrackEditorNav,
  dsSummary,
  expandInterfaceEditor,
  navBackedSections,
  phidgetSummary,
  TRACK_CARD_ADD_INTERFACE,
  TRACK_CARD_GENERAL,
  TRACK_SEARCH_HIGHLIGHT,
  trackGeneralSummary,
  trackInterfaceCards,
  TrackInterfaceLists,
  trackInterfaceParts,
  trackInterfaceSignature,
  trackInterfacesSummary,
  trackLanesSummary,
  trackmateSummary,
  trackNavGroups,
} from "./track-editor-cards.helper";

/** Translates to "KEY" or "KEY{json params}". */
const t = {
  translate: (key: string, params?: Record<string, unknown>) =>
    params ? `${key}${JSON.stringify(params)}` : key,
} as unknown as TranslationService;

const lists = (n: Partial<Record<keyof TrackInterfaceLists, number>> = {}) =>
  ({
    arduinoConfigs: Array(n.arduinoConfigs ?? 0).fill({}),
    trackmateConfigs: Array(n.trackmateConfigs ?? 0).fill({}),
    phidgetConfigs: Array(n.phidgetConfigs ?? 0).fill({}),
    bartConfigs: Array(n.bartConfigs ?? 0).fill({}),
    dsConfigs: Array(n.dsConfigs ?? 0).fill({}),
  }) as TrackInterfaceLists;

describe("track-editor-cards.helper", () => {
  describe("trackInterfaceCards", () => {
    it("lists one card per interface in page order", () => {
      expect(
        trackInterfaceCards(
          lists({ arduinoConfigs: 2, bartConfigs: 1, dsConfigs: 1 }),
        ),
      ).toEqual([
        { id: "interface-arduino-0", title: "Arduino 1" },
        { id: "interface-arduino-1", title: "Arduino 2" },
        { id: "interface-bart-0", title: "BART 1" },
        { id: "interface-ds-0", title: "DS 1" },
      ]);
    });

    it("is empty with no interfaces", () => {
      expect(trackInterfaceCards(lists())).toEqual([]);
    });
  });

  describe("trackNavGroups", () => {
    it("has the Track band and a Hardware band with one entry per interface", () => {
      const groups = trackNavGroups(lists({ trackmateConfigs: 1 }));
      expect(groups.map((g) => g.id)).toEqual(["track", "hardware"]);
      expect(groups[0].sections).toEqual([
        { id: TRACK_CARD_GENERAL, titleKey: "TE_CARD_TRACK_LANES" },
      ]);
      expect(groups[1].sections).toEqual([
        { id: TRACK_CARD_ADD_INTERFACE, titleKey: "TE_CARD_ADD_INTERFACE" },
        {
          id: "interface-trackmate-0",
          titleKey: "Trackmate 1",
          title: "Trackmate 1",
          children: [
            { id: "trakmate-main-section-0", titleKey: "TME_MAIN_HEADER" },
            { id: "trakmate-pins-0", titleKey: "TME_READ_WRITE_CONFIG" },
          ],
        },
      ]);
    });

    it("lists the parts of each interface under its card", () => {
      const groups = trackNavGroups(lists({ arduinoConfigs: 1, dsConfigs: 1 }));
      const arduino = groups[1].sections[1];
      expect(arduino.id).toBe("interface-arduino-0");
      expect(arduino.children?.map((c) => c.titleKey)).toEqual([
        "AE_MAIN_HEADER",
        "AE_WIRING",
        "AE_PIN_LAYOUT",
        "AE_VOLTAGE_CONFIG_HEADER",
        "AE_RGB_LED_CONFIG",
      ]);
      expect(groups[1].sections[2].children?.map((c) => c.id)).toEqual([
        "ds-main-section-1",
        "ds-lanes-1",
      ]);
    });
  });

  describe("trackInterfaceParts", () => {
    it("numbers Arduino parts by Arduino and the others by their place among all interfaces", () => {
      const parts = trackInterfaceParts(
        lists({
          arduinoConfigs: 2,
          trackmateConfigs: 1,
          phidgetConfigs: 1,
          bartConfigs: 1,
          dsConfigs: 1,
        }),
      );
      expect(Object.keys(parts)).toEqual([
        "interface-arduino-0",
        "interface-arduino-1",
        "interface-trackmate-0",
        "interface-phidget-0",
        "interface-bart-0",
        "interface-ds-0",
      ]);
      expect(parts["interface-arduino-1"].map((p) => p.id)).toEqual([
        "arduino-main-section-1",
        "arduino-wiring-section-1",
        "arduino-pin-layout-1",
        "arduino-voltage-section-1",
        "arduino-led-section-1",
      ]);
      expect(
        parts["interface-arduino-1"][2].children?.map((c) => c.id),
      ).toEqual(["arduino-digital-1", "arduino-analog-1"]);
      expect(parts["interface-trackmate-0"].map((p) => p.id)).toEqual([
        "trakmate-main-section-2",
        "trakmate-pins-2",
      ]);
      expect(parts["interface-phidget-0"].map((p) => p.id)).toEqual([
        "phidget-main-section-3",
        "phidget-wiring-section-3",
        "phidget-pin-layout-3",
      ]);
      expect(
        parts["interface-phidget-0"][2].children?.map((c) => c.id),
      ).toEqual(["phidget-inputs-3", "phidget-outputs-3", "phidget-analog-3"]);
      expect(parts["interface-bart-0"].map((p) => p.id)).toEqual([
        "bart-main-section-4",
        "bart-sensors-4",
      ]);
      expect(parts["interface-ds-0"].map((p) => p.id)).toEqual([
        "ds-main-section-5",
        "ds-lanes-5",
      ]);
    });

    it("is empty without interfaces", () => {
      expect(trackInterfaceParts(lists())).toEqual({});
    });
  });

  describe("trackInterfaceSignature", () => {
    it("changes when an interface is added", () => {
      const a = trackInterfaceSignature(lists({ phidgetConfigs: 1 }));
      expect(a).toBe("0,0,1,0,0");
      expect(trackInterfaceSignature(lists({ phidgetConfigs: 2 }))).not.toBe(a);
    });
  });

  describe("nav", () => {
    beforeEach(() => localStorage.removeItem("track_editor_cards"));
    afterEach(() => localStorage.removeItem("track_editor_cards"));

    it("creates the nav with the fixed cards", () => {
      const nav = createTrackEditorNav(t);
      expect(nav.sectionIds()).toEqual([
        TRACK_CARD_GENERAL,
        TRACK_CARD_ADD_INTERFACE,
      ]);
    });

    it("searches the given options and lights up the field found", () => {
      const options = [
        { id: "track-scale-select", sectionId: TRACK_CARD_GENERAL, label: "x" },
      ];
      const nav = createTrackEditorNav(t, () => options);
      expect(nav.options).toBe(options);
      expect(TRACK_SEARCH_HIGHLIGHT).toContain(".control-group");
      expect(TRACK_SEARCH_HIGHLIGHT).toContain(".wire-group");
    });

    it("backs the old sections object with the cards", () => {
      const nav = createTrackEditorNav(t);
      const sections = navBackedSections(nav);
      expect(Object.keys(sections)).toEqual(["general", "lanes", "interfaces"]);
      sections.lanes = false;
      expect(nav.isOpen(TRACK_CARD_GENERAL)).toBeFalse();
      expect(sections.general).toBeFalse();
      sections.interfaces = false;
      expect(nav.isOpen(TRACK_CARD_ADD_INTERFACE)).toBeFalse();
      nav.setOpen(TRACK_CARD_GENERAL, true);
      expect(sections.lanes).toBeTrue();
    });

    it("works with any EditorCardNav", () => {
      const nav = jasmine.createSpyObj<EditorCardNav>("nav", [
        "isOpen",
        "setOpen",
      ]);
      nav.isOpen.and.returnValue(true);
      const sections = navBackedSections(nav);
      expect(sections.interfaces).toBeTrue();
      expect(nav.isOpen).toHaveBeenCalledWith(TRACK_CARD_ADD_INTERFACE);
      (sections as any).general = 1;
      expect(nav.setOpen).toHaveBeenCalledWith(TRACK_CARD_GENERAL, true);
    });
  });

  describe("expandInterfaceEditor", () => {
    const editor = () =>
      jasmine.createSpyObj("editor", ["ensureSectionsExpanded"]);

    it("opens the matching editor's sections", () => {
      const ds = [editor(), editor()];
      const arduino = [editor()];
      const editors: any = {
        dsEditors: { get: (i: number) => ds[i] },
        arduinoEditors: { get: (i: number) => arduino[i] },
      };
      expandInterfaceEditor("interface-ds-1", editors);
      expect(ds[1].ensureSectionsExpanded).toHaveBeenCalled();
      expect(ds[0].ensureSectionsExpanded).not.toHaveBeenCalled();
      expect(arduino[0].ensureSectionsExpanded).not.toHaveBeenCalled();
    });

    it("lets an Arduino editor open the part holding a found setting", () => {
      const arduino = jasmine.createSpyObj("arduino", [
        "ensureSectionsExpanded",
        "revealOption",
      ]);
      const editors: any = { arduinoEditors: { get: () => arduino } };
      expandInterfaceEditor(
        "interface-arduino-0",
        editors,
        "arduino-wiring-pit-0",
      );
      expect(arduino.revealOption).toHaveBeenCalledWith("arduino-wiring-pit-0");
      expect(arduino.ensureSectionsExpanded).not.toHaveBeenCalled();
    });

    it("opens the sections of editors that cannot reveal a setting", () => {
      const ds = editor();
      expandInterfaceEditor(
        "interface-ds-0",
        { dsEditors: { get: () => ds } } as any,
        "dsType-0",
      );
      expect(ds.ensureSectionsExpanded).toHaveBeenCalled();
    });

    it("maps trackmate cards to the trakmate editors", () => {
      const tm = editor();
      expandInterfaceEditor("interface-trackmate-0", {
        trakmateEditors: { get: () => tm },
      } as any);
      expect(tm.ensureSectionsExpanded).toHaveBeenCalled();
    });

    it("ignores other ids, missing lists and missing editors", () => {
      expect(() => {
        expandInterfaceEditor(TRACK_CARD_GENERAL, {});
        expandInterfaceEditor("interface-bart-0", {});
        expandInterfaceEditor("interface-phidget-3", {
          phidgetEditors: { get: () => undefined },
        } as any);
      }).not.toThrow();
    });
  });

  describe("trackGeneralSummary", () => {
    it("shows sections and the scale", () => {
      expect(trackGeneralSummary(6, 1 / 32, t)).toBe(
        'TE_SUMMARY_SECTIONS{"count":6} · 1/32',
      );
    });

    it("uses the singular and leaves out an unknown scale", () => {
      expect(trackGeneralSummary(1, 0.5, t)).toBe("TE_SUMMARY_ONE_SECTION");
    });
  });

  describe("trackLanesSummary", () => {
    const lane = (length: unknown) => ({ length }) as unknown as Lane;

    it("says no lanes", () => {
      expect(trackLanesSummary([], t)).toBe("TE_SUMMARY_NO_LANES");
    });

    it("shows one length when all lanes match", () => {
      expect(trackLanesSummary([lane(61.6), lane(61.64)], t)).toBe(
        'TE_SUMMARY_LANES{"count":2} · TE_SUMMARY_LENGTH{"length":"61.6"}',
      );
    });

    it("shows a range when lanes differ", () => {
      expect(trackLanesSummary([lane(61.6), lane(62.5), lane(0)], t)).toBe(
        'TE_SUMMARY_LANES{"count":3} · TE_SUMMARY_LENGTH_RANGE{"min":"61.6","max":"62.5"}',
      );
    });

    it("leaves out the length when none is set", () => {
      expect(trackLanesSummary([lane(undefined)], t)).toBe(
        "TE_SUMMARY_ONE_LANE",
      );
    });
  });

  describe("trackInterfacesSummary", () => {
    it("counts the interfaces", () => {
      expect(trackInterfacesSummary(lists(), t)).toBe(
        "TE_SUMMARY_NO_INTERFACES",
      );
      expect(trackInterfacesSummary(lists({ dsConfigs: 1 }), t)).toBe(
        "TE_SUMMARY_ONE_INTERFACE",
      );
      expect(
        trackInterfacesSummary(lists({ dsConfigs: 1, bartConfigs: 1 }), t),
      ).toBe('TE_SUMMARY_INTERFACES{"count":2}');
    });
  });

  describe("interface summaries", () => {
    it("names the Arduino board and port", () => {
      expect(
        arduinoSummary({ hardwareType: 1, commPort: "COM3" } as any, t),
      ).toBe('TE_SUMMARY_ON_PORT{"device":"MEGA","port":"COM3"}');
      expect(arduinoSummary({ hardwareType: 0 } as any, t)).toBe(
        "UNO · TE_SUMMARY_NO_PORT",
      );
    });

    it("names the DS model", () => {
      expect(
        dsSummary({ type: DsType.DS_300RC, commPort: "COM4" } as any, t),
      ).toBe('TE_SUMMARY_ON_PORT{"device":"DS-300 RC","port":"COM4"}');
      expect(dsSummary({ type: 99, commPort: "COM4" } as any, t)).toBe("COM4");
      expect(dsSummary({ type: 99 } as any, t)).toBe("TE_SUMMARY_NO_PORT");
    });

    it("shows the Trackmate port", () => {
      expect(trackmateSummary({ commPort: "COM5" } as any, t)).toBe("COM5");
      expect(trackmateSummary({} as any, t)).toBe("TE_SUMMARY_NO_PORT");
    });

    it("shows the Phidget serial and hub port", () => {
      expect(phidgetSummary({ serialNumber: -1 } as any, t)).toBe(
        "TE_SUMMARY_NO_DEVICE",
      );
      expect(phidgetSummary({} as any, t)).toBe("TE_SUMMARY_NO_DEVICE");
      expect(phidgetSummary({ serialNumber: 123 } as any, t)).toBe(
        'TE_SUMMARY_PHIDGET{"serial":123}',
      );
      expect(
        phidgetSummary(
          { serialNumber: 123, isHubPort: true, hubPort: 2 } as any,
          t,
        ),
      ).toBe('TE_SUMMARY_PHIDGET_HUB{"serial":123,"port":2}');
    });

    it("shows the BART device name", () => {
      expect(bartSummary({ deviceName: "BART-1" } as any, t)).toBe("BART-1");
      expect(bartSummary({} as any, t)).toBe("TE_SUMMARY_NO_DEVICE");
    });
  });
});
