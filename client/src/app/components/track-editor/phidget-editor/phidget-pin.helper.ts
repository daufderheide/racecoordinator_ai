import {
  getPinAction as getArduinoPinAction,
  parsePinAction,
  PinAction,
  PinGroup,
} from "@app/components/track-editor/arduino-editor/arduino-pin.helper";
import { WiringPinDescriptor } from "@app/components/track-editor/arduino-editor/arduino-wiring.helper";
import { PhidgetConfig } from "@app/models/track";
import { IPhidgetDeviceInfo, PinBehavior } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";

export type { PinAction, PinGroup };

export type PhidgetPinType = "in" | "out" | "analog";

export interface PhidgetCapabilities {
  digitalInputs: number;
  digitalOutputs: number;
  analogInputs: number;
}

function highestAssignedIndex(ids?: number[]): number {
  if (!ids) return -1;
  let max = -1;
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] !== PinBehavior.BEHAVIOR_UNUSED && ids[i] !== -1) {
      max = i;
    }
  }
  return max;
}

/** Resolves Phidget input/output/analog counts from device info or fallback model hints. */
export function computePhidgetCapabilities(
  config: PhidgetConfig | undefined,
  selected: IPhidgetDeviceInfo | undefined,
  isDeviceSelected: boolean,
): PhidgetCapabilities {
  let inCount = selected?.digitalInputCount ?? 0;
  let outCount = selected?.digitalOutputCount ?? 0;
  let analogCount = selected?.analogInputCount ?? 0;

  if (inCount === 0 && outCount === 0 && analogCount === 0) {
    const name = selected?.name || config?.name || "";
    const match = name.match(/(\d+)\/(\d+)\/(\d+)/);
    if (name.includes("0/0/4") || name.toLowerCase().includes("1014")) {
      outCount = 4;
    } else if (name.includes("8/8/8") || name.toLowerCase().includes("1018")) {
      inCount = 8;
      outCount = 8;
      analogCount = 8;
    } else if (match) {
      inCount = parseInt(match[1], 10);
      outCount = parseInt(match[2], 10);
      analogCount = parseInt(match[3], 10);
    } else if (isDeviceSelected) {
      inCount = 8;
      outCount = 8;
      analogCount = 8;
    }
  }

  return {
    digitalInputs: Math.max(
      inCount,
      highestAssignedIndex(config?.digitalInIds) + 1,
    ),
    digitalOutputs: Math.max(
      outCount,
      highestAssignedIndex(config?.digitalOutIds) + 1,
    ),
    analogInputs: Math.max(
      analogCount,
      highestAssignedIndex(config?.analogIds) + 1,
    ),
  };
}

/** Relay-only boards (such as the 0/0/4 / 1014) do not drive analog status LEDs. */
export function phidgetSupportsAnalogLeds(
  caps: PhidgetCapabilities,
  config: PhidgetConfig | undefined,
  selected: IPhidgetDeviceInfo | undefined,
): boolean {
  const name = (selected?.name || config?.name || "").toLowerCase();
  if (
    name.includes("0/0/4") ||
    name.includes("1014") ||
    name.includes("relay")
  ) {
    return false;
  }
  if (
    caps.digitalInputs === 0 &&
    caps.analogInputs === 0 &&
    caps.digitalOutputs > 0
  ) {
    return false;
  }
  return true;
}

/** Converts a PinBehavior enum value to a Phidget action string (ignoring Arduino-only behaviors). */
export function phidgetPinAction(behavior: number): string {
  const action = getArduinoPinAction(behavior);
  return action === "reserved" || action === "led_string" ? "" : action;
}

/** Converts a Phidget action string to its PinBehavior enum value. */
export function phidgetActionToBehavior(action: string): number {
  return parsePinAction(action);
}

function buildDigitalInputGroups(
  numLanes: number,
  t: TranslationService,
): PinGroup[] {
  const callActions: PinAction[] = [
    { label: t.translate("AE_PIN_MASTER_CALL"), value: "master_call" },
    ...Array.from({ length: numLanes }, (_, i) => ({
      label: t.translate("AE_PIN_CALL_BUTTON_LANE", { lane: i + 1 }),
      value: `call_${i}`,
    })),
  ];

  const pitActions: PinAction[] = Array.from({ length: numLanes }, (_, i) => [
    {
      label: t.translate("AE_PIN_PIT_IN_LANE", { lane: i + 1 }),
      value: `pitin_${i}`,
    },
    {
      label: t.translate("AE_PIN_PIT_OUT_LANE", { lane: i + 1 }),
      value: `pitout_${i}`,
    },
    {
      label: t.translate("AE_PIN_PIT_IN_OUT_LANE", { lane: i + 1 }),
      value: `pitinout_${i}`,
    },
  ]).flat();

  const lapActions: PinAction[] = Array.from({ length: numLanes }, (_, i) => ({
    label: t.translate("AE_PIN_LAP_LANE", { lane: i + 1 }),
    value: `lap_${i}`,
  }));

  const segmentActions: PinAction[] = Array.from(
    { length: numLanes },
    (_, i) => ({
      label: t.translate("AE_PIN_SEGMENT_LANE", { lane: i + 1 }),
      value: `segment_${i}`,
    }),
  );

  return [
    {
      key: "AE_BEHAVIOR_GROUP_CALLBUTTON",
      label: t.translate("AE_BEHAVIOR_GROUP_CALLBUTTON"),
      actions: callActions,
    },
    {
      key: "AE_BEHAVIOR_GROUP_PIT",
      label: t.translate("AE_BEHAVIOR_GROUP_PIT"),
      actions: pitActions,
    },
    {
      key: "AE_BEHAVIOR_GROUP_LAP",
      label: t.translate("AE_BEHAVIOR_GROUP_LAP"),
      actions: lapActions,
    },
    {
      key: "AE_BEHAVIOR_GROUP_SEGMENT",
      label: t.translate("AE_BEHAVIOR_GROUP_SEGMENT"),
      actions: segmentActions,
    },
  ];
}

function buildDigitalOutputGroups(
  numLanes: number,
  supportsAnalogLeds: boolean,
  t: TranslationService,
): PinGroup[] {
  const relayActions: PinAction[] = [
    { label: t.translate("AE_PIN_RELAY"), value: "master_relay" },
    ...Array.from({ length: numLanes }, (_, i) => ({
      label: t.translate("AE_PIN_RELAY_LANE", { lane: i + 1 }),
      value: `relay_${i}`,
    })),
  ];

  const groups: PinGroup[] = [
    {
      key: "AE_BEHAVIOR_GROUP_RELAY",
      label: t.translate("AE_BEHAVIOR_GROUP_RELAY"),
      actions: relayActions,
    },
  ];

  if (supportsAnalogLeds) {
    const ledActions: PinAction[] = [
      {
        label: t.translate("AE_PIN_ANALOG_LED_GREEN_FLAG"),
        value: "analogled_green",
      },
      {
        label: t.translate("AE_PIN_ANALOG_LED_YELLOW_FLAG"),
        value: "analogled_yellow",
      },
      ...[1, 2, 3, 4, 5].map((num) => ({
        label: t.translate("AE_PIN_ANALOG_LED_COUNTDOWN", { num }),
        value: `analogled_countdown_${num}`,
      })),
      ...Array.from({ length: numLanes }, (_, i) => ({
        label: t.translate("AE_PIN_ANALOG_LED_HEAT_LEADER_LANE", {
          lane: i + 1,
        }),
        value: `analogled_heat_leader_${i}`,
      })),
    ];
    groups.push({
      key: "AE_BEHAVIOR_GROUP_ANALOG_LED",
      label: t.translate("AE_BEHAVIOR_GROUP_ANALOG_LED"),
      actions: ledActions,
    });
  }

  return groups;
}

function buildAnalogInputGroups(
  numLanes: number,
  t: TranslationService,
): PinGroup[] {
  return [
    {
      key: "AE_BEHAVIOR_GROUP_VOLTAGE",
      label: t.translate("AE_BEHAVIOR_GROUP_VOLTAGE"),
      actions: Array.from({ length: numLanes }, (_, i) => ({
        label: t.translate("AE_PIN_VOLTAGE_LANE", { lane: i + 1 }),
        value: `voltage_${i}`,
      })),
    },
  ];
}

/** Builds the grouped pin actions available for a Phidget input/output/analog channel. */
export function buildPhidgetActionGroups(
  type: PhidgetPinType,
  numLanes: number,
  supportsAnalogLeds: boolean,
  t: TranslationService,
): PinGroup[] {
  const groups: PinGroup[] = [
    {
      key: "none",
      label: "",
      actions: [{ label: t.translate("AE_PIN_UNUSED"), value: "" }],
    },
  ];
  if (type === "in") {
    groups.push(...buildDigitalInputGroups(numLanes, t));
  } else if (type === "out") {
    groups.push(...buildDigitalOutputGroups(numLanes, supportsAnalogLeds, t));
  } else {
    groups.push(...buildAnalogInputGroups(numLanes, t));
  }
  return groups;
}

/** Produces flat wiring descriptors for the shared ArduinoWiringComponent. */
export function buildPhidgetWiringPins(
  caps: PhidgetCapabilities,
  supportsAnalogLeds: boolean,
  numLanes: number,
  getBehavior: (type: PhidgetPinType, channel: number) => number,
  isActive: (type: PhidgetPinType, channel: number) => boolean,
  setAction: (type: PhidgetPinType, channel: number, action: string) => void,
  t: TranslationService,
): WiringPinDescriptor[] {
  const inActions = buildPhidgetActionGroups(
    "in",
    numLanes,
    supportsAnalogLeds,
    t,
  );
  const outActions = buildPhidgetActionGroups(
    "out",
    numLanes,
    supportsAnalogLeds,
    t,
  );
  const analogActions = buildPhidgetActionGroups(
    "analog",
    numLanes,
    supportsAnalogLeds,
    t,
  );

  const bank = (
    type: PhidgetPinType,
    count: number,
    valuePrefix: string,
    labelPrefix: string,
    artPrefix: string,
    actions: PinGroup[],
  ): WiringPinDescriptor[] =>
    Array.from({ length: count }, (_, pin) => ({
      value: `${valuePrefix}${pin}`,
      label: `${labelPrefix}${pin}`,
      artLabel: `${artPrefix}${pin}`,
      behavior: getBehavior(type, pin),
      active: isActive(type, pin),
      actions,
      setAction: (action: string) => setAction(type, pin, action),
    }));

  return [
    ...bank("in", caps.digitalInputs, "in", "In ", "I", inActions),
    ...bank("out", caps.digitalOutputs, "out", "Out ", "O", outActions),
    ...bank("analog", caps.analogInputs, "an", "A", "A", analogActions),
  ];
}
