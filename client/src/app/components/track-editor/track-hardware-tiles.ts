import { HwArtKind } from "@app/components/track-editor/hw-art/hw-art.component";

import { TrackInterfaceLists } from "./track-editor-cards.helper";

/** One tile of the Add hardware card. */
export interface HardwareTile {
  kind: Exclude<HwArtKind, "bart">;
  /** Element id kept from the old add buttons (help tour, tests). */
  buttonId: string;
  nameKey: string;
  descKey: string;
}

export const HARDWARE_TILES: HardwareTile[] = [
  {
    kind: "arduino",
    buttonId: "add-interface-btn",
    nameKey: "TE_HW_ARDUINO",
    descKey: "TE_HW_ARDUINO_DESC",
  },
  {
    kind: "trackmate",
    buttonId: "add-trakmate-btn",
    nameKey: "TE_HW_TRACKMATE",
    descKey: "TE_HW_TRACKMATE_DESC",
  },
  {
    kind: "phidget",
    buttonId: "add-phidget-btn",
    nameKey: "TE_HW_PHIDGET",
    descKey: "TE_HW_PHIDGET_DESC",
  },
  {
    kind: "ds",
    buttonId: "add-ds-btn",
    nameKey: "TE_HW_DS",
    descKey: "TE_HW_DS_DESC",
  },
];

/** How many of this kind are on the track. */
export function hardwareCountOf(
  lists: TrackInterfaceLists,
  kind: HardwareTile["kind"],
): number {
  switch (kind) {
    case "arduino":
      return lists.arduinoConfigs.length;
    case "trackmate":
      return lists.trackmateConfigs.length;
    case "phidget":
      return lists.phidgetConfigs.length;
    case "ds":
      return lists.dsConfigs.length;
  }
}
