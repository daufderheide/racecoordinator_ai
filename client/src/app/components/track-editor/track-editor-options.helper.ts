import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  EditorOptionDef,
  toEditorNavOption,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

import {
  expandInterfaceEditor,
  TRACK_CARD_ADD_INTERFACE,
  TRACK_CARD_GENERAL,
  trackEditorNavConfig,
  TrackInterfaceLists,
} from "./track-editor-cards.helper";
import { TrackEditorHelpEditors } from "./track-editor-help.helper";
import { HARDWARE_TILES } from "./track-hardware-tiles";

/** One searchable setting; `id` is the element the search scrolls to and lights up. */
type TrackOptionDef = Omit<EditorOptionDef, "sectionId">;

/**
 * The settings of one kind of interface card. `n` is the number in the element ids: the
 * Arduino's own index for Arduino cards, the index among all interfaces for the others.
 */
type InterfaceDefs = (n: number) => TrackOptionDef[];

const TRACK_DEFS: TrackOptionDef[] = [
  {
    id: "track-scale-select",
    labelKey: "TE_TRACK_SCALE",
  },
  {
    id: "num-track-sections-input",
    labelKey: "TE_NUM_TRACK_SECTIONS",
  },
  {
    id: "lane-editor-section",
    labelKey: "TE_CARD_LANES",
    keywordKeys: [
      "TE_ADD_LANE",
      "TE_BACKGROUND_COLOR",
      "TE_FOREGROUND_COLOR",
      "TE_FEET_UNIT",
    ],
  },
];

const MAIN = "AE_MAIN_HEADER";
const WIRING = "AE_WIRING";

const ARDUINO_DEFS: InterfaceDefs = (n) => [
  {
    id: `arduino-board-type-${n}`,
    labelKey: "AE_BOARD_TYPE",
    hintKey: MAIN,
    keywordKeys: ["AE_BOARD_UNO", "AE_BOARD_MEGA"],
  },
  { id: `arduino-com-port-${n}`, labelKey: "AE_COM_PORT", hintKey: MAIN },
  { id: `arduino-debounce-${n}`, labelKey: "AE_DEBOUNCE_TIME", hintKey: MAIN },
  {
    id: `arduino-pit-behavior-${n}`,
    labelKey: "AE_LAP_PIN_PIT_BEHAVIOR",
    hintKey: MAIN,
  },
  {
    id: `arduino-nc-sensors-${n}`,
    labelKey: "AE_NORMALLY_CLOSED_SENSORS",
    hintKey: MAIN,
  },
  {
    id: `arduino-nc-relays-${n}`,
    labelKey: "AE_NORMALLY_CLOSED_RELAYS",
    hintKey: MAIN,
  },
  {
    id: `arduino-active-low-analog-leds-${n}`,
    labelKey: "AE_ACTIVE_LOW_ANALOG_LEDS",
    hintKey: MAIN,
  },
  ...wiringDefs("arduino-wiring", n),
  wiring("arduino-wiring", n, "rgb", "AE_WIRING_RGB", [
    "AE_PIN_LED_RGB_STRING",
  ]),
  wiring("arduino-wiring", n, "reserved", "AE_WIRING_RESERVED", [
    "AE_PIN_RESERVED",
    "AE_WIRING_RESERVED_ROW",
  ]),
  {
    id: `arduino-voltage-section-${n}`,
    labelKey: "AE_VOLTAGE_CONFIG_HEADER",
    keywordKeys: ["AE_VOLTAGE_MAX_VAL", "AE_RESET_MAX_SEEN"],
  },
  {
    id: `arduino-led-section-${n}`,
    labelKey: "AE_RGB_LED_CONFIG",
    keywordKeys: [
      "AE_NUM_LEDS",
      "AE_BRIGHTNESS",
      "AE_FLASH_RATE",
      "AE_LED_TYPE",
      "AE_COLOR_ORDER",
      "AE_LANE_COLOR_OVERRIDES",
    ],
  },
  {
    id: `arduino-pin-layout-${n}`,
    labelKey: "AE_PIN_LAYOUT",
    hintKey: WIRING,
    keywordKeys: ["AE_DIGITAL_PINS", "AE_ANALOG_PINS"],
  },
];

function wiringDefs(prefix: string, n: number): TrackOptionDef[] {
  return [
    wiring(prefix, n, "lap", "AE_WIRING_LAP", ["AE_BEHAVIOR_GROUP_LAP"]),
    wiring(prefix, n, "segment", "AE_WIRING_SECTIONS", [
      "AE_BEHAVIOR_GROUP_SEGMENT",
    ]),
    wiring(prefix, n, "pit", "AE_WIRING_PITS", [
      "AE_BEHAVIOR_GROUP_PIT",
      "AE_WIRING_PIT_IN",
      "AE_WIRING_PIT_OUT",
    ]),
    wiring(prefix, n, "relay", "AE_WIRING_RELAYS", ["AE_BEHAVIOR_GROUP_RELAY"]),
    wiring(prefix, n, "call", "AE_WIRING_CALL", [
      "AE_BEHAVIOR_GROUP_CALLBUTTON",
    ]),
    wiring(prefix, n, "voltage", "AE_WIRING_VOLTAGE", [
      "AE_BEHAVIOR_GROUP_VOLTAGE",
    ]),
    wiring(prefix, n, "lights", "AE_WIRING_LIGHTS", [
      "AE_BEHAVIOR_GROUP_ANALOG_LED",
      "AE_PIN_ANALOG_LED_GREEN_FLAG",
      "AE_PIN_ANALOG_LED_YELLOW_FLAG",
      "AE_WIRING_HEAT_LEADER",
    ]),
  ];
}

function wiring(
  prefix: string,
  n: number,
  key: string,
  labelKey: string,
  keywordKeys: string[],
): TrackOptionDef {
  return {
    id: `${prefix}-${key}-${n}`,
    labelKey,
    hintKey: WIRING,
    keywordKeys,
  };
}

const TRACKMATE_DEFS: InterfaceDefs = (n) => [
  {
    id: `commPort-${n}`,
    labelKey: "TME_COMM_PORT",
    hintKey: "TME_MAIN_HEADER",
  },
  { id: `debounce-${n}`, labelKey: "TME_DEBOUNCE", hintKey: "TME_MAIN_HEADER" },
  {
    id: `lapPinPitBehavior-${n}`,
    labelKey: "TME_LAP_PIN_PIT_BEHAVIOR",
    hintKey: "TME_MAIN_HEADER",
  },
  {
    id: `trakmate-nc-sensors-${n}`,
    labelKey: "TME_NORMALLY_CLOSED_SENSORS",
    hintKey: "TME_MAIN_HEADER",
  },
  {
    id: `trakmate-nc-relays-${n}`,
    labelKey: "TME_NORMALLY_CLOSED_RELAYS",
    hintKey: "TME_MAIN_HEADER",
  },
  {
    id: `trakmate-per-lane-relays-${n}`,
    labelKey: "TME_HAS_PER_LANE_RELAYS",
    hintKey: "TME_MAIN_HEADER",
  },
  {
    id: `trakmate-pins-${n}`,
    labelKey: "TME_READ_WRITE_CONFIG",
    keywordKeys: ["TME_RELAY", "TME_CALL_BUTTON", "TME_MASTER_RELAY"],
  },
];

const PHIDGET_DEFS: InterfaceDefs = (n) => [
  {
    id: `device-${n}`,
    labelKey: "PHIDGET_DEVICE",
    hintKey: "PHIDGET_MAIN_HEADER",
  },
  {
    id: `phidget-pit-behavior-${n}`,
    labelKey: "PHIDGET_LAP_PIN_PIT_BEHAVIOR",
    hintKey: "PHIDGET_MAIN_HEADER",
  },
  {
    id: `phidget-nc-sensors-${n}`,
    labelKey: "PHIDGET_NORMALLY_CLOSED_SENSORS",
    hintKey: "PHIDGET_MAIN_HEADER",
  },
  {
    id: `phidget-nc-relays-${n}`,
    labelKey: "PHIDGET_NORMALLY_CLOSED_RELAYS",
    hintKey: "PHIDGET_MAIN_HEADER",
  },
  {
    id: `phidget-active-low-analog-leds-${n}`,
    labelKey: "PHIDGET_ACTIVE_LOW_ANALOG_LEDS",
    hintKey: "PHIDGET_MAIN_HEADER",
  },
  ...wiringDefs("phidget-wiring", n),
  {
    id: `phidget-pin-layout-${n}`,
    labelKey: "AE_PIN_LAYOUT",
    hintKey: WIRING,
    keywordKeys: [
      "PHIDGET_DIGITAL_INPUTS",
      "PHIDGET_DIGITAL_OUTPUTS",
      "PHIDGET_ANALOG_INPUTS",
    ],
  },
];

const BART_DEFS: InterfaceDefs = (n) => [
  {
    id: `deviceName-${n}`,
    labelKey: "BART_DEVICE_NAME",
    hintKey: "BART_MAIN_HEADER",
  },
  {
    id: `minLapMs-${n}`,
    labelKey: "BART_MIN_LAP_MS",
    hintKey: "BART_MAIN_HEADER",
  },
  {
    id: `lapPinPitBehavior-${n}`,
    labelKey: "BART_LAP_PIN_PIT_BEHAVIOR",
    hintKey: "BART_MAIN_HEADER",
  },
  { id: `bart-sensors-${n}`, labelKey: "BART_SENSOR_HEADER" },
];

const DS_DEFS: InterfaceDefs = (n) => [
  {
    id: `commPort-${n}`,
    labelKey: "DSE_COMM_PORT",
    hintKey: "DSE_MAIN_HEADER",
  },
  { id: `dsType-${n}`, labelKey: "DSE_TYPE", hintKey: "DSE_MAIN_HEADER" },
  { id: `ds-lanes-${n}`, labelKey: "DSE_LANE_STATUS_HEADER" },
];

function toOption(
  def: TrackOptionDef,
  sectionId: string,
  t: TranslationService,
  extraKeywords = "",
): EditorNavOption {
  return toEditorNavOption(
    { ...def, sectionId, extraKeywords: extraKeywords || undefined },
    t,
  );
}

/**
 * The Track Editor's searchable settings, in page order: the track and lanes, the add-hardware
 * tiles, and the settings of every configured interface (so "relay" finds the relay settings of
 * each Arduino, Trackmate and Phidget on the track).
 */
export function trackNavOptions(
  lists: TrackInterfaceLists,
  t: TranslationService,
): EditorNavOption[] {
  const options: EditorNavOption[] = TRACK_DEFS.map((d) =>
    toOption(d, TRACK_CARD_GENERAL, t),
  );
  for (const tile of HARDWARE_TILES) {
    options.push(
      toOption(
        {
          id: tile.buttonId,
          labelKey: tile.nameKey,
          keywordKeys: [tile.descKey],
        },
        TRACK_CARD_ADD_INTERFACE,
        t,
      ),
    );
  }
  let offset = 0;
  const add = (
    prefix: string,
    title: string,
    count: number,
    defs: InterfaceDefs,
    ownIndex = false,
  ) => {
    for (let i = 0; i < count; i++) {
      const sectionId = `interface-${prefix}-${i}`;
      const name = `${title} ${i + 1}`;
      for (const def of defs(ownIndex ? i : offset + i)) {
        options.push(toOption(def, sectionId, t, name));
      }
    }
    offset += count;
  };
  add("arduino", "Arduino", lists.arduinoConfigs.length, ARDUINO_DEFS, true);
  add("trackmate", "Trackmate", lists.trackmateConfigs.length, TRACKMATE_DEFS);
  add("phidget", "Phidget", lists.phidgetConfigs.length, PHIDGET_DEFS);
  add("bart", "BART", lists.bartConfigs.length, BART_DEFS);
  add("ds", "DS", lists.dsConfigs.length, DS_DEFS);
  return options;
}

/** What the Track Editor's menu needs from the page: the interfaces and their editors. */
export interface TrackNavHost extends TrackEditorHelpEditors {
  readonly interfaceLists: TrackInterfaceLists;
}

/**
 * The Track Editor's section menu with its settings search. Opening an interface's card from the
 * menu also opens its editor's sub-sections, and a setting found by the search also opens the
 * folded part of the editor that holds it, before scrolling there and lighting it up.
 */
export class TrackEditorNav extends EditorCardNav {
  constructor(
    translation: TranslationService,
    private readonly host: TrackNavHost,
  ) {
    super(
      trackEditorNavConfig(translation, () =>
        trackNavOptions(host.interfaceLists, translation),
      ),
    );
  }

  override openSection(id: string): void {
    expandInterfaceEditor(id, this.host);
    super.openSection(id);
  }

  override openOption(option: EditorNavOption): void {
    expandInterfaceEditor(option.sectionId, this.host, option.id);
    super.openOption(option);
  }
}
