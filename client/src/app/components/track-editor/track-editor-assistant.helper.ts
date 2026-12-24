import {
  DiffFieldDescriptor,
  DiffReviewController,
  DiffReviewItem,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import { Lane } from "@app/models/lane";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  AssistantMessage,
  AssistantUiTarget,
  createToolbarEditHelpStep,
  createToolbarEditUiTarget,
  extractAssistantStepExcerpt,
  ProposedChange,
} from "@app/services/assistant.service";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import { TrackEditorCrudHelper } from "./track-editor-crud.helper";
import { TRACK_SCALE_OPTIONS } from "./track-lane.helper";

export const TRACK_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Track Name" },
  {
    path: "num_track_sections",
    type: "number",
    label: "Number of Track Sections",
    min: 1,
  },
  {
    path: "track_scale",
    type: "number",
    label: "Track Scale",
    min: 0.001,
    max: 1,
  },
  { path: "lanes", type: "array", label: "Lanes" },
];

export const TRACK_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Track Name", sectionId: "track-name-section" },
  num_track_sections: {
    label: "Track Sections",
    sectionId: "num-track-sections-section",
  },
  track_scale: {
    label: "Track Scale",
    sectionId: "track-scale-section",
    formatValue: (val: any) => formatTrackScale(val),
  },
  lanes: {
    label: "Lanes",
    sectionId: "lane-editor-section",
    formatValue: (val: any) =>
      Array.isArray(val) ? `${val.length} lanes` : String(val ?? "—"),
  },
};

/** Shows a scale as its usual name (1/32) instead of a long decimal. */
export function formatTrackScale(val: any): string {
  const num = Number(val);
  const match = TRACK_SCALE_OPTIONS.find(
    (opt) => Math.abs(opt.value - num) < 0.0001,
  );
  return match ? match.label : String(val ?? "—");
}

export function readTrackEditorField(host: any, path: string): any {
  switch (path) {
    case "name":
      return host.trackName;
    case "num_track_sections":
      return host.numTrackSections;
    case "track_scale":
      return host.trackScale;
    case "lanes":
      return host.lanes;
    default:
      return undefined;
  }
}

interface TrackInterfaceParentDef {
  id: string;
  shortLabel: string;
  labelKey: string;
  keywords: string;
  configListKey:
    | "arduinoConfigs"
    | "trackmateConfigs"
    | "phidgetConfigs"
    | "bartConfigs"
    | "dsConfigs";
  editorListKey:
    | "arduinoEditors"
    | "trakmateEditors"
    | "phidgetEditors"
    | "bartEditors"
    | "dsEditors";
  rootSectionKey: "arduino" | "trakmate" | "phidget" | "bart" | "ds";
}

interface TrackInterfaceSubSectionDef {
  id: string;
  parentId: string;
  shortPrefix: string;
  subLabelKey: string;
  keywords: string;
  subSectionKey: string;
}

interface TrackInterfaceFieldDef {
  id: string;
  sectionId: string;
  parentId: string;
  shortPrefix: string;
  labelKey: string;
  keywords: string;
  subSectionKey: string;
}

const TRACK_INTERFACE_PARENT_DEFS: TrackInterfaceParentDef[] = [
  {
    id: "interface-arduino-0",
    shortLabel: "Arduino",
    labelKey: "AE_HEADER",
    keywords: "arduino hardware interface configuration",
    configListKey: "arduinoConfigs",
    editorListKey: "arduinoEditors",
    rootSectionKey: "arduino",
  },
  {
    id: "interface-trackmate-0",
    shortLabel: "Trackmate",
    labelKey: "TME_HEADER",
    keywords: "trakmate trackmate hardware interface configuration",
    configListKey: "trackmateConfigs",
    editorListKey: "trakmateEditors",
    rootSectionKey: "trakmate",
  },
  {
    id: "interface-phidget-0",
    shortLabel: "Phidget",
    labelKey: "PHIDGET_HEADER",
    keywords: "phidget phidgets hardware interface configuration",
    configListKey: "phidgetConfigs",
    editorListKey: "phidgetEditors",
    rootSectionKey: "phidget",
  },
  {
    id: "interface-bart-0",
    shortLabel: "BART",
    labelKey: "BART_HEADER",
    keywords: "bart policar bluetooth ble hardware interface configuration",
    configListKey: "bartConfigs",
    editorListKey: "bartEditors",
    rootSectionKey: "bart",
  },
  {
    id: "interface-ds-0",
    shortLabel: "DS",
    labelKey: "DSE_HEADER",
    keywords: "ds timing hardware interface configuration",
    configListKey: "dsConfigs",
    editorListKey: "dsEditors",
    rootSectionKey: "ds",
  },
];

const TRACK_INTERFACE_SUBSECTION_DEFS: TrackInterfaceSubSectionDef[] = [
  {
    id: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    subLabelKey: "AE_MAIN_HEADER",
    keywords: "main settings overview options",
    subSectionKey: "main",
  },
  {
    id: "arduino-digital-section-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    subLabelKey: "AE_DIGITAL_PINS",
    keywords:
      "digital pins pin lap sensor call button relay master track pit sector split",
    subSectionKey: "digital",
  },
  {
    id: "arduino-analog-section-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    subLabelKey: "AE_ANALOG_PINS",
    keywords: "analog pins pin sensor voltage throttle",
    subSectionKey: "analog",
  },
  {
    id: "arduino-voltage-section-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    subLabelKey: "AE_VOLTAGE_CONFIG_HEADER",
    keywords: "voltage divider throttle calibration max reset linked",
    subSectionKey: "voltage",
  },
  {
    id: "arduino-led-section-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    subLabelKey: "AE_RGB_LED_CONFIG",
    keywords:
      "rgb led fastled ws2812b brightness flash rate color order string",
    subSectionKey: "leds",
  },
  {
    id: "trakmate-main-config-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    subLabelKey: "TME_MAIN_HEADER",
    keywords: "trakmate trackmate main settings overview options",
    subSectionKey: "main",
  },
  {
    id: "trakmate-rw-section-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    subLabelKey: "TME_READ_WRITE_CONFIG",
    keywords:
      "trakmate trackmate read write sensor channels master relay lane relay call button",
    subSectionKey: "rw",
  },
  {
    id: "phidget-main-config-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    subLabelKey: "PHIDGET_MAIN_HEADER",
    keywords: "main settings overview options",
    subSectionKey: "main",
  },
  {
    id: "phidget-digital-in-section-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    subLabelKey: "PHIDGET_DIGITAL_INPUTS",
    keywords: "digital inputs input channel lap sensor call button pit split",
    subSectionKey: "digitalIn",
  },
  {
    id: "phidget-digital-out-section-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    subLabelKey: "PHIDGET_DIGITAL_OUTPUTS",
    keywords: "digital outputs output channel relay relays siren",
    subSectionKey: "digitalOut",
  },
  {
    id: "bart-main-config-0",
    parentId: "interface-bart-0",
    shortPrefix: "BART",
    subLabelKey: "BART_MAIN_HEADER",
    keywords: "policar bluetooth ble main settings overview options",
    subSectionKey: "main",
  },
  {
    id: "bart-rw-section-0",
    parentId: "interface-bart-0",
    shortPrefix: "BART",
    subLabelKey: "BART_SENSOR_HEADER",
    keywords: "policar channel channels read write sensor gantry",
    subSectionKey: "rw",
  },
  {
    id: "ds-main-config-0",
    parentId: "interface-ds-0",
    shortPrefix: "DS",
    subLabelKey: "DSE_MAIN_HEADER",
    keywords: "main settings overview options",
    subSectionKey: "main",
  },
  {
    id: "ds-lanes-0",
    parentId: "interface-ds-0",
    shortPrefix: "DS",
    subLabelKey: "DSE_LANE_STATUS_HEADER",
    keywords: "lane status indicators sensor",
    subSectionKey: "lanes",
  },
];

const TRACK_INTERFACE_FIELD_DEFS: TrackInterfaceFieldDef[] = [
  // Arduino Main Configuration
  {
    id: "arduino-board-type-0",
    sectionId: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    labelKey: "AE_BOARD_TYPE",
    keywords: "uno mega pins",
    subSectionKey: "main",
  },
  {
    id: "arduino-com-port-0",
    sectionId: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    labelKey: "AE_COM_PORT",
    keywords: "serial usb port status",
    subSectionKey: "main",
  },
  {
    id: "arduino-debounce-0",
    sectionId: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    labelKey: "AE_DEBOUNCE_TIME",
    keywords: "microseconds us filter noise",
    subSectionKey: "main",
  },
  {
    id: "arduino-pit-behavior-0",
    sectionId: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    labelKey: "AE_LAP_PIN_PIT_BEHAVIOR",
    keywords: "pit in out refuel fuel",
    subSectionKey: "main",
  },
  {
    id: "arduino-nc-sensors-0",
    sectionId: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    labelKey: "AE_NORMALLY_CLOSED_SENSORS",
    keywords: "nc optical ir dead strip reed",
    subSectionKey: "main",
  },
  {
    id: "arduino-nc-relays-0",
    sectionId: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    labelKey: "AE_NORMALLY_CLOSED_RELAYS",
    keywords: "nc relay fail safe power",
    subSectionKey: "main",
  },
  {
    id: "arduino-active-low-analog-leds-0",
    sectionId: "arduino-main-config-0",
    parentId: "interface-arduino-0",
    shortPrefix: "Arduino",
    labelKey: "AE_ACTIVE_LOW_ANALOG_LEDS",
    keywords: "common anode led lights",
    subSectionKey: "main",
  },
  // Trackmate Main Configuration
  {
    id: "commPort-0",
    sectionId: "trakmate-main-config-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    labelKey: "TME_COMM_PORT",
    keywords: "trakmate trackmate serial usb port",
    subSectionKey: "main",
  },
  {
    id: "debounce-0",
    sectionId: "trakmate-main-config-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    labelKey: "TME_DEBOUNCE",
    keywords: "trakmate trackmate debounce level filter",
    subSectionKey: "main",
  },
  {
    id: "lapPinPitBehavior-0",
    sectionId: "trakmate-main-config-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    labelKey: "TME_LAP_PIN_PIT_BEHAVIOR",
    keywords: "trakmate trackmate pit in out refuel",
    subSectionKey: "main",
  },
  {
    id: "trakmate-nc-sensors-0",
    sectionId: "trakmate-main-config-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    labelKey: "TME_NORMALLY_CLOSED_SENSORS",
    keywords: "trakmate trackmate nc sensors",
    subSectionKey: "main",
  },
  {
    id: "trakmate-nc-relays-0",
    sectionId: "trakmate-main-config-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    labelKey: "TME_NORMALLY_CLOSED_RELAYS",
    keywords: "trakmate trackmate nc relays",
    subSectionKey: "main",
  },
  {
    id: "trakmate-per-lane-relays-0",
    sectionId: "trakmate-main-config-0",
    parentId: "interface-trackmate-0",
    shortPrefix: "Trackmate",
    labelKey: "TME_HAS_PER_LANE_RELAYS",
    keywords: "trakmate trackmate per lane relay board",
    subSectionKey: "main",
  },
  // Phidget Main Configuration
  {
    id: "device-0",
    sectionId: "phidget-main-config-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    labelKey: "PHIDGET_DEVICE",
    keywords: "serial vint hub port",
    subSectionKey: "main",
  },
  {
    id: "phidget-pit-behavior-0",
    sectionId: "phidget-main-config-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    labelKey: "PHIDGET_LAP_PIN_PIT_BEHAVIOR",
    keywords: "pit in out refuel",
    subSectionKey: "main",
  },
  {
    id: "phidget-nc-sensors-0",
    sectionId: "phidget-main-config-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    labelKey: "PHIDGET_NORMALLY_CLOSED_SENSORS",
    keywords: "nc sensors",
    subSectionKey: "main",
  },
  {
    id: "phidget-nc-relays-0",
    sectionId: "phidget-main-config-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    labelKey: "PHIDGET_NORMALLY_CLOSED_RELAYS",
    keywords: "nc relays",
    subSectionKey: "main",
  },
  {
    id: "phidget-active-low-analog-leds-0",
    sectionId: "phidget-main-config-0",
    parentId: "interface-phidget-0",
    shortPrefix: "Phidget",
    labelKey: "PHIDGET_ACTIVE_LOW_ANALOG_LEDS",
    keywords: "common anode led lights",
    subSectionKey: "main",
  },
  // BART Main Configuration
  {
    id: "deviceName-0",
    sectionId: "bart-main-config-0",
    parentId: "interface-bart-0",
    shortPrefix: "BART",
    labelKey: "BART_DEVICE_NAME",
    keywords: "policar bluetooth ble device name",
    subSectionKey: "main",
  },
  {
    id: "minLapMs-0",
    sectionId: "bart-main-config-0",
    parentId: "interface-bart-0",
    shortPrefix: "BART",
    labelKey: "BART_MIN_LAP_MS",
    keywords: "policar minimum lap time ms filter",
    subSectionKey: "main",
  },
  {
    id: "lapPinPitBehavior-0",
    sectionId: "bart-main-config-0",
    parentId: "interface-bart-0",
    shortPrefix: "BART",
    labelKey: "BART_LAP_PIN_PIT_BEHAVIOR",
    keywords: "policar pit in out refuel",
    subSectionKey: "main",
  },
  // DS Main Configuration
  {
    id: "commPort-0",
    sectionId: "ds-main-config-0",
    parentId: "interface-ds-0",
    shortPrefix: "DS",
    labelKey: "DSE_COMM_PORT",
    keywords: "serial usb port",
    subSectionKey: "main",
  },
  {
    id: "dsType-0",
    sectionId: "ds-main-config-0",
    parentId: "interface-ds-0",
    shortPrefix: "DS",
    labelKey: "DSE_TYPE",
    keywords: "model ds-030 ds-200 ds-200b ds-300 ds-300rc baud",
    subSectionKey: "main",
  },
];

function scrollPreviewToElement(targetId: string): void {
  if (typeof document === "undefined") return;
  const element = document.getElementById(targetId);
  const container = document.querySelector(".preview-panel");
  if (element && container) {
    const topPos =
      element.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop;
    container.scrollTo({
      top: Math.max(0, topPos - 12),
      behavior: "auto",
    });
  }
}

export function buildTrackUiTargets(
  translationService?: TranslationService,
  host?: any,
): AssistantUiTarget[] {
  if (!translationService) return [];
  const t = (key: string) => translationService.translate(key);
  const targets: AssistantUiTarget[] = [
    createToolbarEditUiTarget(translationService),
    {
      id: "track-name-input",
      sectionId: "track-general-settings",
      label: t("TE_TRACK_NAME"),
      path: "name",
    },
    {
      id: "num-track-sections-input",
      sectionId: "track-general-settings",
      label: t("TE_NUM_TRACK_SECTIONS"),
      path: "num_track_sections",
    },
    {
      id: "track-scale-select",
      sectionId: "track-general-settings",
      label: t("TE_TRACK_SCALE"),
      path: "track_scale",
    },
    {
      id: "lane-editor-section",
      sectionId: "lane-editor-section",
      label: t("TE_LANE_EDITOR"),
      path: "lanes",
    },
    {
      id: "interface-list-section",
      sectionId: "interface-list-section",
      label: t("TE_HELP_INTERFACE_LIST_TITLE"),
      keywords:
        "arduino phidget trakmate trackmate ds bart sensor debounce hardware pin interface",
    },
  ];

  if (!host) {
    return targets;
  }

  const activeParents = new Set<string>();
  for (const parent of TRACK_INTERFACE_PARENT_DEFS) {
    const configs = host[parent.configListKey];
    if (Array.isArray(configs) && configs.length > 0) {
      activeParents.add(parent.id);
      targets.push({
        id: parent.id,
        sectionId: parent.id,
        label: parent.shortLabel,
        keywords: `${t(parent.labelKey)} ${parent.keywords}`,
      });
    }
  }

  for (const sub of TRACK_INTERFACE_SUBSECTION_DEFS) {
    if (activeParents.has(sub.parentId)) {
      targets.push({
        id: sub.id,
        sectionId: sub.parentId,
        label: `${sub.shortPrefix} — ${t(sub.subLabelKey)}`,
        keywords: sub.keywords,
      });
    }
  }

  for (const field of TRACK_INTERFACE_FIELD_DEFS) {
    if (activeParents.has(field.parentId)) {
      targets.push({
        id: field.id,
        sectionId: field.sectionId,
        label: `${field.shortPrefix} — ${t(field.labelKey)}`,
        keywords: field.keywords,
      });
    }
  }

  return targets;
}

export function resolveTrackHelpSteps(
  host: any,
  targetIds: string[],
  msg?: AssistantMessage,
): GuideStep[] {
  if (!targetIds || targetIds.length === 0) return [];
  const t: TranslationService | undefined = host?.translationService;
  const normalized = targetIds.map((id) => id.replace(/^#/, "").trim());
  const targets = buildTrackUiTargets(t, host);
  const byId = new Map(targets.map((item) => [item.id, item]));
  const parentDefById = new Map(
    TRACK_INTERFACE_PARENT_DEFS.map((p) => [p.id, p]),
  );
  const subDefById = new Map(
    TRACK_INTERFACE_SUBSECTION_DEFS.map((s) => [s.id, s]),
  );
  const activeFieldDefs = TRACK_INTERFACE_FIELD_DEFS.filter((f) => {
    const p = parentDefById.get(f.parentId);
    const configs = p ? host?.[p.configListKey] : null;
    return Array.isArray(configs) && configs.length > 0;
  });
  const fieldDefById = new Map(activeFieldDefs.map((f) => [f.id, f]));
  const directSteps: GuideStep[] = [];

  for (const id of normalized) {
    if (id === "edit-track-btn") {
      directSteps.push(createToolbarEditHelpStep(t, msg));
      continue;
    }
    const item = byId.get(id);
    if (!item) continue;
    const fieldDef = fieldDefById.get(item.id);
    const subDef = fieldDef ? undefined : subDefById.get(item.id);
    const parentDef = fieldDef
      ? parentDefById.get(fieldDef.parentId)
      : subDef
        ? parentDefById.get(subDef.parentId)
        : parentDefById.get(item.id);
    const isPreviewInterface = Boolean(parentDef);

    directSteps.push({
      targetId: item.id,
      selector: `#${item.id}`,
      title: item.label,
      content: extractAssistantStepExcerpt(item.label, msg),
      position: isPreviewInterface ? "left" : "right",
      onEnter: () => {
        if (host?.sectionsExpanded) {
          if (item.sectionId === "lane-editor-section") {
            host.sectionsExpanded.lanes = true;
          } else if (
            item.sectionId === "interface-list-section" ||
            isPreviewInterface
          ) {
            host.sectionsExpanded.interfaces = true;
          }
        }
        if (parentDef) {
          const editor = host?.[parentDef.editorListKey]?.first;
          if (editor?.sectionsExpanded) {
            editor.sectionsExpanded[parentDef.rootSectionKey] = true;
            const subKey = fieldDef?.subSectionKey || subDef?.subSectionKey;
            if (subKey) {
              editor.sectionsExpanded[subKey] = true;
            }
            editor.cdr?.detectChanges?.();
          }
          scrollPreviewToElement(item.id);
        }
        host?.cdr?.detectChanges?.();
      },
    });
  }

  if (directSteps.length > 0) {
    return directSteps;
  }

  const allHelpSteps: GuideStep[] = host?.getHelpSteps?.() || [];
  return allHelpSteps.filter((step) => {
    const sel = (step.selector || step.targetId || "").replace(/^#/, "");
    return Boolean(sel && normalized.includes(sel));
  });
}

function withUniqueTrackName(
  host: any,
  changes: ProposedChange[],
): ProposedChange[] {
  const allTracks: any[] = host.allTracks || [];
  const competing = allTracks.filter(
    (t) => t.entity_id !== host.editingTrack?.entity_id,
  );
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) =>
    TrackEditorCrudHelper.generateUniqueTrackName(name, competing, false),
  );
}

export function buildTrackEditorContext(host: any): AssistantEditorContext {
  return {
    page: "track-editor",
    getEditorState: () => ({
      name: host.trackName,
      num_track_sections: host.numTrackSections,
      track_scale: host.trackScale,
      lanes: host.lanes,
      arduino_configs: host.arduinoConfigs,
      phidget_configs: host.phidgetConfigs,
    }),
    allowedFields: TRACK_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () => buildTrackUiTargets(host.translationService, host),
    resolveHelpSteps: (stepIds: string[], msg?: AssistantMessage) =>
      resolveTrackHelpSteps(host, stepIds, msg),
    filterProposedChanges: (
      changes: ProposedChange[],
      options?: { createNew?: boolean },
    ) => {
      const uniqueChanges = withUniqueTrackName(host, changes);
      return host.editingTrack && !options?.createNew
        ? DiffReviewController.filterEffectiveProposals(
            uniqueChanges,
            (path) => readTrackEditorField(host, path),
            TRACK_DIFF_DESCRIPTORS,
          )
        : uniqueChanges;
    },
    startReview: (
      changes: ProposedChange[],
      options?: { createNew?: boolean },
    ) =>
      options?.createNew
        ? startNewTrackWithReview(host, changes)
        : beginTrackDiffReview(host, changes),
  };
}

/**
 * Keeps the colours (and ids) of lanes the new track already has, so the
 * guided setup only changes the lane count and lengths.
 */
export function withExistingLaneColors(
  host: any,
  changes: ProposedChange[],
): ProposedChange[] {
  const current: any[] = Array.isArray(host.lanes) ? host.lanes : [];
  return changes.map((c) =>
    c.path === "lanes" && Array.isArray(c.value)
      ? {
          ...c,
          value: c.value.map((lane: any, i: number) =>
            current[i]
              ? {
                  ...lane,
                  entity_id: current[i].entity_id,
                  foreground_color: current[i].foreground_color,
                  background_color: current[i].background_color,
                }
              : lane,
          ),
        }
      : c,
  );
}

/**
 * Creates a new track (the same way the Add button does) and opens the change
 * review on it once it exists.
 */
export function startNewTrackWithReview(
  host: any,
  changes: ProposedChange[],
): boolean {
  if (typeof host.startNewTrack !== "function") return false;
  host._afterNewTrackCreated = () =>
    beginTrackDiffReview(host, withExistingLaneColors(host, changes));
  host.startNewTrack();
  return true;
}

export function beginTrackDiffReview(
  host: any,
  changes: ProposedChange[],
): boolean {
  const controller: DiffReviewController = host.diffReview;
  if (!host.editingTrack || !controller) return false;
  const started = controller.beginReview(
    withUniqueTrackName(host, changes),
    (path) => readTrackEditorField(host, path),
    TRACK_DIFF_DESCRIPTORS,
  );
  if (started && host.sectionsExpanded && controller.hasField("lanes")) {
    host.sectionsExpanded.lanes = true;
  }
  host.cdr?.detectChanges?.();
  return started;
}

export function finishTrackDiffReview(host: any): void {
  const controller: DiffReviewController = host.diffReview;
  if (!controller) return;
  const totalCount = controller.items.length;
  const rejectedCount = controller.rejectedCount;
  const accepted: DiffReviewItem[] = controller.finishReview();
  host.assistantService?.trackDiffReviewCompleted?.(
    "track-editor",
    accepted.length > 0 ? "applied" : "applied_none",
    totalCount,
    accepted.length,
    rejectedCount,
  );
  if (accepted.length > 0 && host.editingTrack) {
    if (!host.isEditMode) {
      host.isEditMode = true;
    }
    for (const item of accepted) {
      if (item.path === "name") {
        host.trackName = String(item.proposedValue);
      } else if (item.path === "num_track_sections") {
        host.numTrackSections = Number(item.proposedValue);
      } else if (item.path === "track_scale") {
        host.trackScale = Number(item.proposedValue);
      } else if (item.path === "lanes" && Array.isArray(item.proposedValue)) {
        host.lanes = item.proposedValue.map(
          (l: any, idx: number) =>
            new Lane(
              l.entity_id || `lane-${idx + 1}`,
              l.foreground_color || "#ffffff",
              l.background_color || "#3b82f6",
              Number(l.length ?? host.numTrackSections ?? 100),
            ),
        );
      }
    }
    if (typeof host.captureState === "function") {
      host.captureState();
    }
  }
  host.cdr?.detectChanges?.();
}

export function cancelTrackDiffReview(host: any): void {
  const controller: DiffReviewController = host.diffReview;
  if (!controller) return;
  const totalCount = controller.items.length;
  const acceptedCount = controller.acceptedCount;
  const rejectedCount = controller.rejectedCount;
  controller.cancelReview();
  host.assistantService?.trackDiffReviewCompleted?.(
    "track-editor",
    "cancelled",
    totalCount,
    acceptedCount,
    rejectedCount,
  );
  host.cdr?.detectChanges?.();
}

export function createTrackDiffActions(host: any) {
  return {
    finish: () => finishTrackDiffReview(host),
    cancel: () => cancelTrackDiffReview(host),
  };
}
