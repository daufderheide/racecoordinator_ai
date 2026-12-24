import { PinBehavior } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import {
  buildPhidgetActionGroups,
  buildPhidgetWiringPins,
  computePhidgetCapabilities,
  phidgetSupportsAnalogLeds,
} from "./phidget-pin.helper";

describe("phidget-pin.helper", () => {
  const t = new TranslationServiceMock() as unknown as TranslationService;

  it("computes capabilities from device info and highest assigned indices", () => {
    const caps = computePhidgetCapabilities(
      {
        name: "Phidget 0/0/4",
        serialNumber: 1,
        digitalInIds: [
          PinBehavior.BEHAVIOR_UNUSED,
          PinBehavior.BEHAVIOR_UNUSED,
          PinBehavior.BEHAVIOR_LAP_BASE,
        ],
        digitalOutIds: [],
        analogIds: [],
      } as any,
      {
        serialNumber: 1,
        name: "PhidgetInterfaceKit 0/0/4",
        digitalInputCount: 0,
        digitalOutputCount: 4,
        analogInputCount: 0,
      } as any,
      true,
    );
    expect(caps).toEqual({
      digitalInputs: 3,
      digitalOutputs: 4,
      analogInputs: 0,
    });
  });

  it("disables analog LEDs on 0/0/4 relay boards and enables them on 8/8/8 boards", () => {
    expect(
      phidgetSupportsAnalogLeds(
        { digitalInputs: 0, digitalOutputs: 4, analogInputs: 0 },
        { name: "Phidget 0/0/4" } as any,
        undefined,
      ),
    ).toBeFalse();
    expect(
      phidgetSupportsAnalogLeds(
        { digitalInputs: 8, digitalOutputs: 8, analogInputs: 8 },
        { name: "Phidget 8/8/8" } as any,
        undefined,
      ),
    ).toBeTrue();
  });

  it("builds analog voltage groups for analog inputs", () => {
    const groups = buildPhidgetActionGroups("analog", 2, true, t);
    expect(groups.map((g) => g.key)).toEqual([
      "none",
      "AE_BEHAVIOR_GROUP_VOLTAGE",
    ]);
    expect(groups[1].actions.map((a) => a.value)).toEqual([
      "voltage_0",
      "voltage_1",
    ]);
  });

  it("produces flat wiring descriptors for inputs, outputs, and analog channels", () => {
    const setSpy = jasmine.createSpy("setAction");
    const pins = buildPhidgetWiringPins(
      { digitalInputs: 2, digitalOutputs: 1, analogInputs: 1 },
      true,
      2,
      (type, ch) =>
        type === "in" && ch === 0
          ? PinBehavior.BEHAVIOR_LAP_BASE
          : PinBehavior.BEHAVIOR_UNUSED,
      (type, ch) => type === "in" && ch === 0,
      setSpy,
      t,
    );

    expect(pins.map((p) => [p.value, p.label, p.artLabel])).toEqual([
      ["in0", "In 0", "I0"],
      ["in1", "In 1", "I1"],
      ["out0", "Out 0", "O0"],
      ["an0", "A0", "A0"],
    ]);
    expect(pins[0].active).toBeTrue();
    pins[2].setAction("master_relay");
    expect(setSpy).toHaveBeenCalledWith("out", 0, "master_relay");
  });
});
