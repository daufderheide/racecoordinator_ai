import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Lane } from "@app/models/lane";
import { PinBehavior } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import { PinGroup } from "./arduino-pin.helper";
import {
  ArduinoWiringComponent,
  ArduinoWiringHost,
  WireGroup,
  WireRow,
} from "./arduino-wiring.component";

const DIGITAL_JOBS = [
  "lap_0",
  "lap_1",
  "relay_0",
  "relay_1",
  "master_relay",
  "call_0",
  "call_1",
  "master_call",
];
const ANALOG_JOBS = [
  "analogled_green",
  "analogled_yellow",
  ...[1, 2, 3, 4, 5].map((n) => `analogled_countdown_${n}`),
];

interface FakeHost extends ArduinoWiringHost {
  behaviors: Record<string, number>;
  edit: boolean;
  laneList: Lane[];
  setPinAction: jasmine.Spy;
  isPinActive: jasmine.Spy;
}

function makeHost(): FakeHost {
  const host: FakeHost = {
    behaviors: {
      d2: PinBehavior.BEHAVIOR_LAP_BASE + 0,
      d3: PinBehavior.BEHAVIOR_RELAY,
      d5: PinBehavior.BEHAVIOR_RESERVED,
      a0: (PinBehavior as any).BEHAVIOR_ANALOG_LED_GREEN_FLAG,
    },
    edit: true,
    laneList: [
      { background_color: "#ff0000", foreground_color: "#fff" } as Lane,
      { background_color: "#0000ff", foreground_color: "#000" } as Lane,
    ],
    availablePins: [2, 3, 4, 5],
    availableAnalogPins: [0, 1],
    config: () => ({ digitalIds: [1], analogIds: [2], hardwareType: 0 }) as any,
    lanes: () => host.laneList,
    isEditMode: () => host.edit,
    index: () => 0,
    getPinBehavior: (isDigital: boolean, pin: number) =>
      host.behaviors[`${isDigital ? "d" : "a"}${pin}`] ??
      PinBehavior.BEHAVIOR_UNUSED,
    getFilteredActions: (isDigital: boolean): PinGroup[] => [
      {
        key: "all",
        label: "All",
        actions: (isDigital ? DIGITAL_JOBS : ANALOG_JOBS).map((value) => ({
          value,
          label: value,
        })),
      },
    ],
    setPinAction: jasmine.createSpy("setPinAction"),
    isPinActive: jasmine
      .createSpy("isPinActive")
      .and.callFake(
        (isDigital: boolean, pin: number) => isDigital && pin === 2,
      ),
  };
  return host;
}

describe("ArduinoWiringComponent", () => {
  let fixture: ComponentFixture<ArduinoWiringComponent>;
  let component: ArduinoWiringComponent;
  let host: FakeHost;
  let el: HTMLElement;

  const group = (key: string): WireGroup =>
    component.groups().find((g) => g.key === key)!;
  const row = (job: string): WireRow =>
    component
      .groups()
      .flatMap((g) => g.rows)
      .find((r) => r.job === job)!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArduinoWiringComponent],
      providers: [
        { provide: TranslationService, useClass: TranslationServiceMock },
      ],
    }).compileComponents();
    host = makeHost();
    fixture = TestBed.createComponent(ArduinoWiringComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.componentRef.setInput("host", host);
    fixture.detectChanges();
  });

  describe("board lights", () => {
    it("lights every used pin with its job colour, skipping reserved", () => {
      expect(component.lights()).toEqual([
        { label: "D2", color: "#ff0000" },
        { label: "D3", color: "#22c55e" },
        { label: "A0", color: "#38bdf8" },
      ]);
    });

    it("colours call buttons and lane relays", () => {
      host.behaviors = {
        d2: PinBehavior.BEHAVIOR_CALL_BUTTON,
        d3: PinBehavior.BEHAVIOR_CALL_BUTTON_BASE + 1,
        d4: PinBehavior.BEHAVIOR_RELAY_BASE + 0,
      };
      expect(component.lights().map((l) => l.color)).toEqual([
        "#a78bfa",
        "#a78bfa",
        "#22c55e",
      ]);
    });

    it("colours segments, pits, voltage, analog LEDs, and RGB LED strings distinctly", () => {
      host.behaviors = {
        d2: PinBehavior.BEHAVIOR_SEGMENT_BASE,
        d3: PinBehavior.BEHAVIOR_PIT_IN_BASE,
        d4: (PinBehavior as any).BEHAVIOR_LED_RGB_STRING,
        a0: PinBehavior.BEHAVIOR_VOLTAGE_LEVEL_BASE,
        a1: (PinBehavior as any).BEHAVIOR_ANALOG_LED_YELLOW_FLAG,
      };
      expect(component.lights()).toEqual([
        { label: "D2", color: "#f97316" },
        { label: "D3", color: "#facc15" },
        { label: "D4", color: "#2dd4bf" },
        { label: "A0", color: "#ec4899" },
        { label: "A1", color: "#38bdf8" },
      ]);
    });

    it("builds legend items for each configurable behavior group and skips reserved", () => {
      expect(component.legendItems()).toEqual([
        { key: "lap", titleKey: "AE_WIRING_LAP", color: "#ef4444" },
        { key: "relay", titleKey: "AE_WIRING_RELAYS", color: "#22c55e" },
        { key: "call", titleKey: "AE_WIRING_CALL", color: "#a78bfa" },
        { key: "lights", titleKey: "AE_WIRING_LIGHTS", color: "#38bdf8" },
      ]);
    });

    it("falls back to the default colour for a lap sensor without a lane", () => {
      host.behaviors = { d2: PinBehavior.BEHAVIOR_LAP_BASE + 5 };
      expect(component.lights()).toEqual([{ label: "D2", color: "#38bdf8" }]);
    });

    it("counts used and total pins", () => {
      expect(component.usedCount()).toBe(3);
      expect(component.totalPins()).toBe(6);
    });
  });

  describe("groups", () => {
    it("groups the jobs: lap, relays, call buttons, lights, reserved", () => {
      expect(component.groups().map((g) => g.key)).toEqual([
        "lap",
        "relay",
        "call",
        "lights",
        "reserved",
      ]);
      expect(group("lap").rows.map((r) => r.job)).toEqual(["lap_0", "lap_1"]);
      expect(group("relay").rows.map((r) => r.job)).toEqual([
        "master_relay",
        "relay_0",
        "relay_1",
      ]);
      expect(group("call").rows.map((r) => r.job)).toEqual([
        "master_call",
        "call_0",
        "call_1",
      ]);
      expect(group("lights").rows.length).toBe(7);
    });

    it("shows the current pin and the free pins that can do the job", () => {
      const lap0 = row("lap_0");
      expect(lap0.current).toBe("d2");
      expect(lap0.options).toEqual([
        { value: "", label: "AE_WIRING_NONE" },
        { value: "d2", label: "D2" },
        { value: "d4", label: "D4" },
      ]);
      const lap1 = row("lap_1");
      expect(lap1.current).toBe("");
      expect(lap1.options.map((o) => o.value)).toEqual(["", "d4"]);
      expect(row("analogled_yellow").options.map((o) => o.value)).toEqual([
        "",
        "a1",
      ]);
      expect(row("analogled_green").current).toBe("a0");
    });

    it("badges lane rows with the lane number and colours", () => {
      const lap1 = row("lap_1");
      expect(lap1.badge).toBe("L2");
      expect(lap1.color).toBe("#0000ff");
      expect(lap1.fg).toBe("#000");
      expect(row("master_relay").badge).toBe("AE_WIRING_ALL");
      expect(row("master_relay").name).toBe("AE_PIN_RELAY");
      expect(row("analogled_countdown_3").color).toBe("#ef4444");
    });

    it("drops jobs the board cannot do and empty groups", () => {
      host.availableAnalogPins = [];
      host.behaviors = { d2: PinBehavior.BEHAVIOR_LAP_BASE };
      host.edit = false; // new cache key
      expect(component.groups().map((g) => g.key)).toEqual([
        "lap",
        "relay",
        "call",
      ]);
    });

    it("keeps a job whose pin is set even with no other choice", () => {
      host.availablePins = [2];
      host.availableAnalogPins = [];
      host.behaviors = { d2: PinBehavior.BEHAVIOR_LAP_BASE };
      host.edit = false;
      const groups = component.groups();
      expect(groups.map((g) => g.key)).toEqual(["lap"]);
      expect(groups[0].rows.map((r) => r.job)).toEqual(["lap_0"]);
    });

    it("memoises the groups until the config changes", () => {
      const first = component.groups();
      expect(component.groups()).toBe(first);
      host.laneList = [{ background_color: "#00ff00" } as Lane];
      const second = component.groups();
      expect(second).not.toBe(first);
      expect(second[0].rows.length).toBe(1);
    });
  });

  describe("setPin", () => {
    it("moves a job: frees the old pin and sets the new one", () => {
      component.setPin(row("lap_0"), "d4");
      expect(host.setPinAction.calls.allArgs()).toEqual([
        [true, 2, ""],
        [true, 4, "lap_0"],
      ]);
    });

    it("sets a job that had no pin", () => {
      component.setPin(row("lap_1"), "d4");
      expect(host.setPinAction.calls.allArgs()).toEqual([[true, 4, "lap_1"]]);
    });

    it("sets an analog light pin", () => {
      component.setPin(row("analogled_yellow"), "a1");
      expect(host.setPinAction).toHaveBeenCalledOnceWith(
        false,
        1,
        "analogled_yellow",
      );
    });

    it("clears a job when None is picked", () => {
      component.setPin(row("master_relay"), "");
      expect(host.setPinAction).toHaveBeenCalledOnceWith(true, 3, "");
    });

    it("does nothing when the pin is unchanged", () => {
      component.setPin(row("lap_0"), "d2");
      expect(host.setPinAction).not.toHaveBeenCalled();
    });

    it("rebuilds the groups after a change", () => {
      const before = component.groups();
      component.setPin(row("lap_1"), "d4");
      expect(component.groups()).not.toBe(before);
    });
  });

  describe("folding", () => {
    it("opens an optional group that has a pin, and folds it on request", () => {
      const reserved = group("reserved");
      expect(reserved.optional).toBeTrue();
      expect(component.isFolded(reserved)).toBeFalse();
      component.toggleFold(reserved);
      expect(component.isFolded(reserved)).toBeTrue();
      fixture.detectChanges();
      const block = el.querySelector(
        "[data-testid='arduino-wiring-reserved']",
      )!;
      expect(block.querySelectorAll(".wire-row").length).toBe(0);
      expect(
        block
          .querySelector("[data-testid='arduino-wiring-toggle-reserved']")!
          .getAttribute("aria-expanded"),
      ).toBe("false");
    });

    it("folds an optional group without pins until opened", () => {
      const empty = { optional: true, used: 0, key: "pit" } as WireGroup;
      expect(component.isFolded(empty)).toBeTrue();
      component.unfold("pit");
      expect(component.isFolded(empty)).toBeFalse();
    });

    it("never folds the main groups by default", () => {
      expect(component.isFolded(group("lap"))).toBeFalse();
    });

    it("toggles a group from its header button", () => {
      const toggle = el.querySelector<HTMLButtonElement>(
        "[data-testid='arduino-wiring-toggle-reserved']",
      )!;
      toggle.click();
      fixture.detectChanges();
      expect(component.isFolded(group("reserved"))).toBeTrue();
    });

    it("renders toggle expanders for every behavior group including main groups", () => {
      for (const g of component.groups()) {
        const toggle = el.querySelector<HTMLButtonElement>(
          `[data-testid='arduino-wiring-toggle-${g.key}']`,
        );
        expect(toggle).withContext(g.key).not.toBeNull();
      }

      const lapToggle = el.querySelector<HTMLButtonElement>(
        "[data-testid='arduino-wiring-toggle-lap']",
      )!;
      expect(lapToggle.getAttribute("aria-expanded")).toBe("true");
      lapToggle.click();
      fixture.detectChanges();
      expect(component.isFolded(group("lap"))).toBeTrue();
      expect(lapToggle.getAttribute("aria-expanded")).toBe("false");
      lapToggle.click();
      fixture.detectChanges();
      expect(component.isFolded(group("lap"))).toBeFalse();
      expect(lapToggle.getAttribute("aria-expanded")).toBe("true");
    });
  });

  describe("RGB LED strings", () => {
    it("keeps a string's settings when it moves to another pin", () => {
      const ledString = { pin: 2 } as any;
      const config = {
        digitalIds: [],
        analogIds: [],
        ledStrings: [ledString],
      } as any;
      host.config = () => config;
      const rgbRow = {
        key: "led_string:d2",
        job: "led_string",
        current: "d2",
      } as WireRow;
      component.setPin(rgbRow, "a1");
      expect(ledString.pin).toBe(1001);
      expect(host.setPinAction.calls.allArgs()).toEqual([
        [true, 2, ""],
        [false, 1, "led_string"],
      ]);
    });
  });

  describe("live state", () => {
    it("reports a set pin as live when the host says it is active", () => {
      expect(component.isLive(row("lap_0"))).toBeTrue();
      expect(host.isPinActive).toHaveBeenCalledWith(true, 2);
      expect(component.isLive(row("master_relay"))).toBeFalse();
      expect(component.isLive(row("lap_1"))).toBeFalse();
    });
  });

  describe("template", () => {
    it("renders one block per group and one picker per job", () => {
      expect(
        el.querySelector("[data-testid='arduino-wiring-lap']"),
      ).not.toBeNull();
      expect(
        el.querySelector("[data-testid='arduino-wiring-lights']"),
      ).not.toBeNull();
      expect(
        el.querySelector("[data-testid='arduino-wiring-pin-lap_0']"),
      ).not.toBeNull();
      expect(el.querySelectorAll(".wire-row").length).toBe(16);
    });

    it("gives each group an id with the Arduino's number for the search", () => {
      expect(el.querySelector("#arduino-wiring-lap-0")).not.toBeNull();
      expect(el.querySelector("#arduino-wiring-reserved-0")).not.toBeNull();
    });

    it("shows a reserved pin without a live dot", () => {
      const reserved = el.querySelector(
        "[data-testid='arduino-wiring-reserved']",
      )!;
      expect(reserved.querySelectorAll(".wire-row").length).toBe(1);
      expect(reserved.querySelector(".wire-live")).toBeNull();
    });

    it("marks the live pin and pickers without a pin", () => {
      const live = el.querySelectorAll(".wire-live");
      expect(live.length).toBe(3);
      expect(el.querySelectorAll(".wire-live.on").length).toBe(1);
      expect(
        el
          .querySelector("[data-testid='arduino-wiring-pin-lap_1']")!
          .classList.contains("none"),
      ).toBeTrue();
    });

    it("colours the lane badges", () => {
      const badge = el.querySelector<HTMLElement>(
        "[data-testid='arduino-wiring-lap'] .wire-badge",
      )!;
      expect(badge.textContent?.trim()).toBe("L1");
      expect(badge.style.background).toContain("rgb(255, 0, 0)");
    });

    it("lets long job names wrap and shows the full name as a tooltip", () => {
      const rows = Array.from(el.querySelectorAll<HTMLElement>(".wire-row"));
      const named = rows
        .map((r) => r.querySelector<HTMLElement>(".wire-name"))
        .filter((n) => !!n?.querySelector(".wire-name-text"));
      expect(named.length).toBeGreaterThan(0);
      for (const name of named) {
        const text = name!
          .querySelector(".wire-name-text")!
          .textContent!.trim();
        expect(name!.getAttribute("title")).toBe(text);
      }
    });

    it("gives every group title a tooltip with its full text", () => {
      const titles = Array.from(
        el.querySelectorAll<HTMLElement>(".wire-group h5 .wire-title-text"),
      );
      expect(titles.length).toBe(el.querySelectorAll(".wire-group").length);
      for (const t of titles) {
        expect(t.getAttribute("title")).toBe(t.textContent!.trim());
      }
    });
  });

  describe("custom wiring descriptors (Phidget banks)", () => {
    it("supports wiringPins, wiringPrefix, wiringCacheKey, and artLabel", () => {
      const setSpy = jasmine.createSpy("setAction");
      const customHost: ArduinoWiringHost = {
        ...host,
        availablePins: [],
        availableAnalogPins: [],
        wiringPrefix: () => "phidget-wiring",
        wiringCacheKey: () => "phidget-key",
        wiringPins: () => [
          {
            value: "in0",
            label: "In 0",
            artLabel: "I0",
            behavior: PinBehavior.BEHAVIOR_LAP_BASE,
            active: true,
            actions: [
              {
                key: "g",
                label: "G",
                actions: [
                  { value: "", label: "None" },
                  { value: "lap_0", label: "Lane 1 Lap" },
                ],
              },
            ],
            setAction: setSpy,
          },
          {
            value: "out0",
            label: "Out 0",
            artLabel: "O0",
            behavior: PinBehavior.BEHAVIOR_UNUSED,
            active: false,
            actions: [
              {
                key: "g",
                label: "G",
                actions: [
                  { value: "", label: "None" },
                  { value: "master_relay", label: "Main Relay" },
                ],
              },
            ],
            setAction: setSpy,
          },
        ],
      };

      fixture.componentRef.setInput("host", customHost);
      fixture.detectChanges();

      expect(component.lights()).toEqual([{ label: "I0", color: "#ff0000" }]);
      expect(component.totalPins()).toBe(2);
      expect(
        el.querySelector("[data-testid='phidget-wiring-lap']"),
      ).not.toBeNull();
      expect(
        el.querySelector("[data-testid='phidget-wiring-pin-master_relay']"),
      ).not.toBeNull();
      expect(component.isLive(row("lap_0"))).toBeTrue();

      component.setPin(row("master_relay"), "out0");
      expect(setSpy).toHaveBeenCalledWith("master_relay");
    });
  });
});
