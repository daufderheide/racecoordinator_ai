import {
  CardNavGroup,
  CardNavSection,
  EditorCardNav,
  EditorCardNavConfig,
} from "@app/components/shared/editor-section-nav/editor-card-nav";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { Lane } from "@app/models/lane";
import {
  ArduinoConfig,
  BartConfig,
  DsConfig,
  DsType,
  PhidgetConfig,
  TrackmateConfig,
} from "@app/models/track";
import { TranslationService } from "@app/services/translation.service";

import { TrackEditorHelpEditors } from "./track-editor-help.helper";
import { TrackEditorSections } from "./track-editor-ui.helper";
import { TRACK_SCALE_OPTIONS } from "./track-lane.helper";

/** Element ids of the fixed cards (kept from the old layout for the help tour). */
export const TRACK_CARD_GENERAL = "track-general-settings";
export const TRACK_CARD_LANES = "lane-editor-section";
export const TRACK_CARD_ADD_INTERFACE = "interface-list-section";

export interface TrackInterfaceLists {
  arduinoConfigs: ArduinoConfig[];
  trackmateConfigs: TrackmateConfig[];
  phidgetConfigs: PhidgetConfig[];
  bartConfigs: BartConfig[];
  dsConfigs: DsConfig[];
}

/** One card per configured interface, in page order: its element id and title. */
export function trackInterfaceCards(
  lists: TrackInterfaceLists,
): { id: string; title: string }[] {
  const cards = (prefix: string, title: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `interface-${prefix}-${i}`,
      title: `${title} ${i + 1}`,
    }));
  return [
    ...cards("arduino", "Arduino", lists.arduinoConfigs.length),
    ...cards("trackmate", "Trackmate", lists.trackmateConfigs.length),
    ...cards("phidget", "Phidget", lists.phidgetConfigs.length),
    ...cards("bart", "BART", lists.bartConfigs.length),
    ...cards("ds", "DS", lists.dsConfigs.length),
  ];
}

type InterfaceKind = "arduino" | "trackmate" | "phidget" | "bart" | "ds";

/**
 * The folding parts inside each kind of interface editor, listed under its card in the menu.
 * `n` is the number in the element ids: the Arduino's own index for Arduino cards, the index
 * among all interfaces for the others.
 */
const INTERFACE_PARTS: Record<InterfaceKind, (n: number) => CardNavSection[]> =
  {
    arduino: (n) => [
      { id: `arduino-main-section-${n}`, titleKey: "AE_MAIN_HEADER" },
      { id: `arduino-wiring-section-${n}`, titleKey: "AE_WIRING" },
      {
        id: `arduino-pin-layout-${n}`,
        titleKey: "AE_PIN_LAYOUT",
        children: [
          { id: `arduino-digital-${n}`, titleKey: "AE_DIGITAL_PINS" },
          { id: `arduino-analog-${n}`, titleKey: "AE_ANALOG_PINS" },
        ],
      },
      {
        id: `arduino-voltage-section-${n}`,
        titleKey: "AE_VOLTAGE_CONFIG_HEADER",
      },
      { id: `arduino-led-section-${n}`, titleKey: "AE_RGB_LED_CONFIG" },
    ],
    trackmate: (n) => [
      { id: `trakmate-main-section-${n}`, titleKey: "TME_MAIN_HEADER" },
      { id: `trakmate-pins-${n}`, titleKey: "TME_READ_WRITE_CONFIG" },
    ],
    phidget: (n) => [
      { id: `phidget-main-section-${n}`, titleKey: "PHIDGET_MAIN_HEADER" },
      { id: `phidget-wiring-section-${n}`, titleKey: "AE_WIRING" },
      {
        id: `phidget-pin-layout-${n}`,
        titleKey: "AE_PIN_LAYOUT",
        children: [
          { id: `phidget-inputs-${n}`, titleKey: "PHIDGET_DIGITAL_INPUTS" },
          { id: `phidget-outputs-${n}`, titleKey: "PHIDGET_DIGITAL_OUTPUTS" },
          { id: `phidget-analog-${n}`, titleKey: "PHIDGET_ANALOG_INPUTS" },
        ],
      },
    ],
    bart: (n) => [
      { id: `bart-main-section-${n}`, titleKey: "BART_MAIN_HEADER" },
      { id: `bart-sensors-${n}`, titleKey: "BART_SENSOR_HEADER" },
    ],
    ds: (n) => [
      { id: `ds-main-section-${n}`, titleKey: "DSE_MAIN_HEADER" },
      { id: `ds-lanes-${n}`, titleKey: "DSE_LANE_STATUS_HEADER" },
    ],
  };

/** The parts of every interface card, by card id ("interface-arduino-0" → Main, Wiring, …). */
export function trackInterfaceParts(
  lists: TrackInterfaceLists,
): Record<string, CardNavSection[]> {
  const parts: Record<string, CardNavSection[]> = {};
  let offset = 0;
  const add = (kind: InterfaceKind, count: number, ownIndex = false) => {
    for (let i = 0; i < count; i++) {
      parts[`interface-${kind}-${i}`] = INTERFACE_PARTS[kind](
        ownIndex ? i : offset + i,
      );
    }
    offset += count;
  };
  add("arduino", lists.arduinoConfigs.length, true);
  add("trackmate", lists.trackmateConfigs.length);
  add("phidget", lists.phidgetConfigs.length);
  add("bart", lists.bartConfigs.length);
  add("ds", lists.dsConfigs.length);
  return parts;
}

/**
 * The section menu's groups: the Track band, and the Hardware band with one entry per interface
 * and, under it, the folding parts of that interface's editor.
 */
export function trackNavGroups(lists: TrackInterfaceLists): CardNavGroup[] {
  const parts = trackInterfaceParts(lists);
  return [
    {
      id: "track",
      labelKey: "TE_GROUP_TRACK",
      sections: [{ id: TRACK_CARD_GENERAL, titleKey: "TE_CARD_TRACK_LANES" }],
    },
    {
      id: "hardware",
      labelKey: "TE_GROUP_HARDWARE",
      sections: [
        { id: TRACK_CARD_ADD_INTERFACE, titleKey: "TE_CARD_ADD_INTERFACE" },
        ...trackInterfaceCards(lists).map((c) => ({
          id: c.id,
          titleKey: c.title,
          title: c.title,
          children: parts[c.id],
        })),
      ],
    },
  ];
}

/** A key that changes whenever an interface is added or removed. */
export function trackInterfaceSignature(lists: TrackInterfaceLists): string {
  return [
    lists.arduinoConfigs.length,
    lists.trackmateConfigs.length,
    lists.phidgetConfigs.length,
    lists.bartConfigs.length,
    lists.dsConfigs.length,
  ].join(",");
}

/** The box lit up around a setting found by the search: the field with its label. */
export const TRACK_SEARCH_HIGHLIGHT =
  ".control-group, .editor-section, .track-lanes, .wire-group, .config-section, .hw-tile";

/** The Track Editor's menu settings: its cards, where they scroll and how a found setting lights up. */
export function trackEditorNavConfig(
  translation: TranslationService,
  options?: () => EditorNavOption[],
): EditorCardNavConfig {
  return {
    groups: trackNavGroups({
      arduinoConfigs: [],
      trackmateConfigs: [],
      phidgetConfigs: [],
      bartConfigs: [],
      dsConfigs: [],
    }),
    container: ".track-sections-wrapper",
    storageKey: "track_editor_cards",
    translation,
    options,
    highlightClosest: TRACK_SEARCH_HIGHLIGHT,
  };
}

export function createTrackEditorNav(
  translation: TranslationService,
  options?: () => EditorNavOption[],
): EditorCardNav {
  return new EditorCardNav(trackEditorNavConfig(translation, options));
}

/**
 * The old expanded-sections object, backed by the cards: reading or setting `lanes` reads or
 * opens the Lanes card, so the help tour and addLane keep working unchanged.
 */
export function navBackedSections(nav: EditorCardNav): TrackEditorSections {
  const ids: Record<keyof TrackEditorSections, string> = {
    general: TRACK_CARD_GENERAL,
    // The lanes live in the Track & lanes card now.
    lanes: TRACK_CARD_GENERAL,
    interfaces: TRACK_CARD_ADD_INTERFACE,
  };
  const sections = {} as TrackEditorSections;
  for (const [key, id] of Object.entries(ids)) {
    Object.defineProperty(sections, key, {
      enumerable: true,
      get: () => nav.isOpen(id),
      set: (open: boolean) => nav.setOpen(id, !!open),
    });
  }
  return sections;
}

/**
 * Opens every inner sub-section of an interface's editor, as the old tab strip did. With the id
 * of a setting found by the search, an Arduino editor also opens the folded part holding it.
 */
export function expandInterfaceEditor(
  id: string,
  editors: TrackEditorHelpEditors,
  optionId?: string,
): void {
  const match = id.match(
    /^interface-(arduino|trackmate|phidget|bart|ds)-(\d+)$/,
  );
  if (!match) return;
  const index = Number(match[2]);
  const list = {
    arduino: editors.arduinoEditors,
    trackmate: editors.trakmateEditors,
    phidget: editors.phidgetEditors,
    bart: editors.bartEditors,
    ds: editors.dsEditors,
  }[match[1] as "arduino" | "trackmate" | "phidget" | "bart" | "ds"];
  const editor = list?.get(index);
  if (!editor) return;
  if (optionId && "revealOption" in editor) {
    editor.revealOption(optionId);
  } else {
    editor.ensureSectionsExpanded();
  }
}

/** "6 sections · 1/32" */
export function trackGeneralSummary(
  sections: number,
  scale: number,
  t: TranslationService,
): string {
  const scaleLabel =
    TRACK_SCALE_OPTIONS.find((o) => Math.abs(o.value - scale) < 1e-9)?.label ??
    "";
  const text =
    sections === 1
      ? t.translate("TE_SUMMARY_ONE_SECTION")
      : t.translate("TE_SUMMARY_SECTIONS", { count: sections ?? 0 });
  return scaleLabel ? `${text} · ${scaleLabel}` : text;
}

const feet = (n: number) => String(Math.round(n * 10) / 10);

/** "4 lanes · 61.6 to 62.5 ft" */
export function trackLanesSummary(
  lanes: Lane[],
  t: TranslationService,
): string {
  if (lanes.length === 0) return t.translate("TE_SUMMARY_NO_LANES");
  const count =
    lanes.length === 1
      ? t.translate("TE_SUMMARY_ONE_LANE")
      : t.translate("TE_SUMMARY_LANES", { count: lanes.length });
  const lengths = lanes
    .map((l) => Number(l.length))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (lengths.length === 0) return count;
  const min = Math.min(...lengths);
  const max = Math.max(...lengths);
  const length =
    feet(min) === feet(max)
      ? t.translate("TE_SUMMARY_LENGTH", { length: feet(min) })
      : t.translate("TE_SUMMARY_LENGTH_RANGE", {
          min: feet(min),
          max: feet(max),
        });
  return `${count} · ${length}`;
}

/** "2 interfaces" */
export function trackInterfacesSummary(
  lists: TrackInterfaceLists,
  t: TranslationService,
): string {
  const n = trackInterfaceCards(lists).length;
  if (n === 0) return t.translate("TE_SUMMARY_NO_INTERFACES");
  return n === 1
    ? t.translate("TE_SUMMARY_ONE_INTERFACE")
    : t.translate("TE_SUMMARY_INTERFACES", { count: n });
}

function onPort(
  device: string,
  port: string | undefined,
  t: TranslationService,
): string {
  if (!port) {
    const none = t.translate("TE_SUMMARY_NO_PORT");
    return device ? `${device} · ${none}` : none;
  }
  return device ? t.translate("TE_SUMMARY_ON_PORT", { device, port }) : port;
}

/** "MEGA on COM3" */
export function arduinoSummary(
  c: ArduinoConfig,
  t: TranslationService,
): string {
  return onPort(c.hardwareType === 1 ? "MEGA" : "UNO", c.commPort, t);
}

const DS_TYPE_LABELS: Record<number, string> = {
  [DsType.DS_030]: "DS-030",
  [DsType.DS_200]: "DS-200",
  [DsType.DS_200B]: "DS-200b",
  [DsType.DS_300]: "DS-300",
  [DsType.DS_300RC]: "DS-300 RC",
};

/** "DS-300 on COM4" */
export function dsSummary(c: DsConfig, t: TranslationService): string {
  return onPort(DS_TYPE_LABELS[c.type] ?? "", c.commPort, t);
}

/** "COM5" */
export function trackmateSummary(
  c: TrackmateConfig,
  t: TranslationService,
): string {
  return onPort("", c.commPort, t);
}

/** "Serial 123456 · hub port 2" */
export function phidgetSummary(
  c: PhidgetConfig,
  t: TranslationService,
): string {
  if (c.serialNumber == null || c.serialNumber < 0) {
    return t.translate("TE_SUMMARY_NO_DEVICE");
  }
  return c.isHubPort
    ? t.translate("TE_SUMMARY_PHIDGET_HUB", {
        serial: c.serialNumber,
        port: c.hubPort,
      })
    : t.translate("TE_SUMMARY_PHIDGET", { serial: c.serialNumber });
}

/** The BLE device name. */
export function bartSummary(c: BartConfig, t: TranslationService): string {
  return c.deviceName || t.translate("TE_SUMMARY_NO_DEVICE");
}
