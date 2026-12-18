import { Lane } from "@app/models/lane";
import { ArduinoConfig } from "@app/models/track";
import { PinBehavior } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";

import { PinGroup } from "./arduino-pin.helper";
import {
  allPins,
  ArduinoWiringHost,
  ledStringPin,
  maxLedStrings,
  parsePinValue,
  pinLabel,
  pinsDoing,
  pinValue,
  retargetLedString,
  WireGroup,
  WiringBuilder,
} from "./arduino-wiring.helper";

const LED = (PinBehavior as any).BEHAVIOR_LED_RGB_STRING as number;

/** Every job a pin can do, as the Arduino editor offers them for two lanes. */
function jobsFor(isDigital: boolean): string[] {
  const lane = (p: string) => [`${p}_0`, `${p}_1`];
  return [
    "",
    "reserved",
    "master_call",
    "master_relay",
    ...lane("lap"),
    ...lane("segment"),
    ...lane("call"),
    ...lane("relay"),
    ...lane("pitin"),
    ...lane("pitout"),
    ...lane("pitinout"),
    ...(isDigital ? [] : lane("voltage")),
    "analogled_green",
    "analogled_yellow",
    ...[1, 2, 3, 4, 5].map((n) => `analogled_countdown_${n}`),
    ...lane("analogled_heat_leader"),
    "led_string",
  ];
}

interface FakeHost extends ArduinoWiringHost {
  behaviors: Record<string, number>;
  hardwareType: number;
  ledDisabled: boolean;
}

function makeHost(): FakeHost {
  const host: FakeHost = {
    behaviors: {},
    hardwareType: 0,
    ledDisabled: false,
    availablePins: [2, 3, 4],
    availableAnalogPins: [0, 1],
    config: () =>
      ({ hardwareType: host.hardwareType }) as unknown as ArduinoConfig,
    lanes: () => [
      { background_color: "#ff0000", foreground_color: "#fff" } as Lane,
      { background_color: "#0000ff", foreground_color: "#000" } as Lane,
    ],
    isEditMode: () => true,
    index: () => 1,
    getPinBehavior: (isDigital: boolean, pin: number) =>
      host.behaviors[`${isDigital ? "d" : "a"}${pin}`] ??
      PinBehavior.BEHAVIOR_UNUSED,
    setPinAction: () => undefined,
    isPinActive: () => false,
    getFilteredActions: (isDigital: boolean): PinGroup[] => [
      {
        key: "all",
        label: "All",
        actions: jobsFor(isDigital).map((value) => ({
          value,
          label: value,
          disabled: value === "led_string" && host.ledDisabled,
        })),
      },
    ],
  };
  return host;
}

const t = {
  translate: (key: string, params?: Record<string, unknown>) =>
    params ? `${key}${JSON.stringify(params)}` : key,
} as unknown as TranslationService;

describe("arduino-wiring.helper", () => {
  let host: FakeHost;
  const build = (): WireGroup[] => new WiringBuilder(host, t).build();
  const group = (key: string) => build().find((g) => g.key === key)!;

  beforeEach(() => {
    host = makeHost();
  });

  describe("pin values", () => {
    it("writes and reads pin values and labels", () => {
      expect(pinValue({ isDigital: true, pin: 7 })).toBe("d7");
      expect(pinValue({ isDigital: false, pin: 3 })).toBe("a3");
      expect(pinLabel({ isDigital: false, pin: 3 })).toBe("A3");
      expect(parsePinValue("a3")).toEqual({ isDigital: false, pin: 3 });
      expect(parsePinValue("d12")).toEqual({ isDigital: true, pin: 12 });
      expect(parsePinValue("")).toBeNull();
      expect(parsePinValue("x1")).toBeNull();
    });

    it("stores LED string pins with analog pins from 1000", () => {
      expect(ledStringPin({ isDigital: true, pin: 6 })).toBe(6);
      expect(ledStringPin({ isDigital: false, pin: 2 })).toBe(1002);
    });

    it("lists digital then analog pins", () => {
      expect(allPins(host).map(pinLabel)).toEqual([
        "D2",
        "D3",
        "D4",
        "A0",
        "A1",
      ]);
    });

    it("finds the pins doing a job", () => {
      host.behaviors = {
        d3: PinBehavior.BEHAVIOR_RESERVED,
        a1: PinBehavior.BEHAVIOR_RESERVED,
      };
      expect(pinsDoing(host, "reserved").map(pinLabel)).toEqual(["D3", "A1"]);
    });

    it("allows 5 LED strings on an Uno and 8 on a Mega", () => {
      expect(maxLedStrings(0)).toBe(5);
      expect(maxLedStrings(undefined)).toBe(5);
      expect(maxLedStrings(1)).toBe(8);
    });
  });

  describe("retargetLedString", () => {
    it("re-points the string on the old pin", () => {
      const config = { ledStrings: [{ pin: 3 }, { pin: 1000 }] } as any;
      retargetLedString(
        config,
        { isDigital: false, pin: 0 },
        { isDigital: true, pin: 4 },
      );
      expect(config.ledStrings.map((s: any) => s.pin)).toEqual([3, 4]);
    });

    it("ignores a pin without a string and a missing config", () => {
      const config = { ledStrings: [{ pin: 3 }] } as any;
      retargetLedString(
        config,
        { isDigital: true, pin: 9 },
        { isDigital: true, pin: 4 },
      );
      expect(config.ledStrings[0].pin).toBe(3);
      expect(() =>
        retargetLedString(
          null,
          { isDigital: true, pin: 9 },
          { isDigital: true, pin: 4 },
        ),
      ).not.toThrow();
    });
  });

  describe("WiringBuilder", () => {
    it("offers every job of the pin-by-pin grid, in groups", () => {
      expect(build().map((g) => g.key)).toEqual([
        "lap",
        "segment",
        "pit",
        "relay",
        "call",
        "voltage",
        "lights",
        "rgb",
        "reserved",
      ]);
      const jobs = build()
        .flatMap((g) => g.rows)
        .map((r) => r.job);
      for (const job of [...jobsFor(true), ...jobsFor(false)]) {
        if (!job) continue;
        expect(jobs).withContext(job).toContain(job);
      }
    });

    it("marks the rarely used groups optional", () => {
      expect(
        build()
          .filter((g) => g.optional)
          .map((g) => g.key),
      ).toEqual(["segment", "pit", "voltage", "rgb", "reserved"]);
    });

    it("has pit in, out and in-and-out rows per lane", () => {
      const rows = group("pit").rows;
      expect(rows.map((r) => r.job)).toEqual([
        "pitin_0",
        "pitout_0",
        "pitinout_0",
        "pitin_1",
        "pitout_1",
        "pitinout_1",
      ]);
      expect(rows[1].badge).toBe("L1");
      expect(rows[1].name).toBe("AE_WIRING_PIT_OUT");
      expect(rows[3].color).toBe("#0000ff");
    });

    it("offers voltage dividers on analog pins only", () => {
      const row = group("voltage").rows[0];
      expect(row.job).toBe("voltage_0");
      expect(row.options.map((o) => o.value)).toEqual(["", "a0", "a1"]);
    });

    it("adds a heat leader light per lane", () => {
      const rows = group("lights").rows;
      expect(rows.length).toBe(9);
      expect(rows[7].job).toBe("analogled_heat_leader_0");
      expect(rows[7].name).toBe("AE_WIRING_HEAT_LEADER");
      expect(rows[2].name).toBe('AE_PIN_ANALOG_LED_COUNTDOWN{"num":1}');
    });

    it("counts the jobs with a pin", () => {
      host.behaviors = {
        d2: PinBehavior.BEHAVIOR_SEGMENT_BASE + 1,
        d3: PinBehavior.BEHAVIOR_PIT_IN_BASE,
      };
      expect(group("segment").used).toBe(1);
      expect(group("pit").used).toBe(1);
      expect(group("lap").used).toBe(0);
    });

    it("leaves busy pins out of the choices but keeps the row's own pin", () => {
      host.behaviors = {
        d2: PinBehavior.BEHAVIOR_LAP_BASE,
        d3: PinBehavior.BEHAVIOR_RESERVED,
      };
      const lap0 = group("lap").rows[0];
      expect(lap0.current).toBe("d2");
      expect(lap0.options.map((o) => o.value)).toEqual([
        "",
        "d2",
        "d4",
        "a0",
        "a1",
      ]);
    });

    describe("jobs for many pins", () => {
      it("gives every reserved pin a row, and a row to add one more", () => {
        host.behaviors = {
          d3: PinBehavior.BEHAVIOR_RESERVED,
          a1: PinBehavior.BEHAVIOR_RESERVED,
        };
        const rows = group("reserved").rows;
        expect(rows.map((r) => r.key)).toEqual([
          "reserved:d3",
          "reserved:a1",
          "reserved:new",
        ]);
        expect(rows.map((r) => r.current)).toEqual(["d3", "a1", ""]);
        expect(rows[0].name).toBe("AE_WIRING_RESERVED_ROW");
        expect(rows[0].badge).toBe("1");
        expect(rows[2].badge).toBe("+");
        expect(rows[2].name).toBe("AE_WIRING_ADD_PIN");
        expect(rows[2].options.map((o) => o.value)).toEqual([
          "",
          "d2",
          "d4",
          "a0",
        ]);
        expect(group("reserved").used).toBe(2);
      });

      it("lists the RGB LED strings by pin", () => {
        host.behaviors = { d2: LED };
        const rows = group("rgb").rows;
        expect(rows.map((r) => r.key)).toEqual([
          "led_string:d2",
          "led_string:new",
        ]);
        expect(rows[0].name).toBe("AE_LED_STRING");
      });

      it("offers no new LED string once the board has its maximum", () => {
        host.availablePins = [2, 3, 4, 5, 6, 7];
        host.behaviors = { d2: LED, d3: LED, d4: LED, d5: LED, d6: LED };
        expect(group("rgb").rows.map((r) => r.key)).not.toContain(
          "led_string:new",
        );
        host.hardwareType = 1;
        expect(group("rgb").rows.map((r) => r.key)).toContain("led_string:new");
      });

      it("hides LED strings when the sketch cannot drive them", () => {
        host.ledDisabled = true;
        expect(build().map((g) => g.key)).not.toContain("rgb");
      });
    });

    it("drops jobs no pin of this board can do", () => {
      host.availableAnalogPins = [];
      expect(build().map((g) => g.key)).not.toContain("voltage");
    });
  });
});
