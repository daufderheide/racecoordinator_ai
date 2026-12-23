import defaultLayoutJson from "@app/models/defaults/default_ui_layout.json";
import driverResultsLayoutJson from "@app/models/defaults/driver_results_ui_layout.json";
import eloRankingsLayoutJson from "@app/models/defaults/elo_rankings_ui_layout.json";
import fuelLayoutJson from "@app/models/defaults/fuel_ui_layout.json";
import heatResultsLayoutJson from "@app/models/defaults/heat_results_ui_layout.json";
import legacyDefaultLayoutJson from "@app/models/defaults/legacy_default_ui_layout.json";
import legacyPracticeLayoutJson from "@app/models/defaults/legacy_practice_ui_layout.json";
import practiceLayoutJson from "@app/models/defaults/practice_ui_layout.json";
import predictionResultsLayoutJson from "@app/models/defaults/prediction_results_ui_layout.json";
import raceResultsLayoutJson from "@app/models/defaults/race_results_ui_layout.json";
import seasonResultsLayoutJson from "@app/models/defaults/season_results_ui_layout.json";

import type { CustomUI } from "./custom-ui";
import type { LayoutConfig } from "./settings";

export const DEFAULT_LAYOUT: LayoutConfig =
  defaultLayoutJson as unknown as LayoutConfig;

export const DEFAULT_PRACTICE_LAYOUT: LayoutConfig =
  practiceLayoutJson as unknown as LayoutConfig;

export const DEFAULT_FUEL_LAYOUT: LayoutConfig =
  fuelLayoutJson as unknown as LayoutConfig;

export const LEGACY_DEFAULT_LAYOUT: LayoutConfig =
  legacyDefaultLayoutJson as unknown as LayoutConfig;

export const LEGACY_DEFAULT_PRACTICE_LAYOUT: LayoutConfig =
  legacyPracticeLayoutJson as unknown as LayoutConfig;

export interface ResultsFactoryLayoutEntry {
  entityId: string;
  name: string;
  layout: LayoutConfig;
}

export const RESULTS_FACTORY_LAYOUTS: readonly ResultsFactoryLayoutEntry[] = [
  {
    entityId: "heat_results_ui_layout_rc_ai",
    name: "RC AI (Heat Results)",
    layout: heatResultsLayoutJson as unknown as LayoutConfig,
  },
  {
    entityId: "race_results_ui_layout_rc_ai",
    name: "RC AI (Race Results)",
    layout: raceResultsLayoutJson as unknown as LayoutConfig,
  },
  {
    entityId: "season_results_ui_layout_rc_ai",
    name: "RC AI (Season Results)",
    layout: seasonResultsLayoutJson as unknown as LayoutConfig,
  },
  {
    entityId: "prediction_results_ui_layout_rc_ai",
    name: "RC AI (Prediction Results)",
    layout: predictionResultsLayoutJson as unknown as LayoutConfig,
  },
  {
    entityId: "elo_rankings_ui_layout_rc_ai",
    name: "RC AI (ELO Rankings)",
    layout: eloRankingsLayoutJson as unknown as LayoutConfig,
  },
  {
    entityId: "driver_results_ui_layout_rc_ai",
    name: "RC AI (Driver Results)",
    layout: driverResultsLayoutJson as unknown as LayoutConfig,
  },
];

const RESULTS_FACTORY_BY_ID = new Map<string, ResultsFactoryLayoutEntry>(
  RESULTS_FACTORY_LAYOUTS.map((entry) => [entry.entityId, entry]),
);

/** Returns true if entityId corresponds to one of the 6 built-in RC AI results layouts. */
export function isResultsFactoryUiId(
  entityId: string | undefined | null,
): boolean {
  return !!entityId && RESULTS_FACTORY_BY_ID.has(entityId);
}

/** Returns a deep copy of the factory LayoutConfig for a built-in results layout, or null. */
export function getResultsFactoryLayout(
  entityId: string | undefined | null,
): LayoutConfig | null {
  if (!entityId) {
    return null;
  }
  const entry = RESULTS_FACTORY_BY_ID.get(entityId);
  if (!entry) {
    return null;
  }
  return JSON.parse(JSON.stringify(entry.layout)) as LayoutConfig;
}

/** Returns a factory CustomUI instance for a built-in results layout, or null. */
export function getResultsFactoryCustomUi(
  entityId: string | undefined | null,
): CustomUI | null {
  if (!entityId) {
    return null;
  }
  const entry = RESULTS_FACTORY_BY_ID.get(entityId);
  if (!entry) {
    return null;
  }
  return {
    entity_id: entry.entityId,
    name: entry.name,
    is_default: true,
    layoutJson: JSON.stringify(entry.layout),
    columnsJson: "[]",
    columnLayoutsJson: "{}",
    columnVisibilityJson: "{}",
    columnWidthsJson: "{}",
    columnAnchorsJson: "{}",
  };
}

/** Returns freshly constructed factory CustomUI instances for all 6 built-in results layouts. */
export function getAllResultsFactoryCustomUis(): CustomUI[] {
  return RESULTS_FACTORY_LAYOUTS.map(
    (entry) => getResultsFactoryCustomUi(entry.entityId) as CustomUI,
  );
}
