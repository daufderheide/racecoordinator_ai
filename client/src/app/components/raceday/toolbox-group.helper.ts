import { BASE_AVAILABLE_COLUMNS } from "@app/components/ui-editor/ui-editor-constants";
import {
  LANE_VIEW_COLUMN_GROUPS,
  LaneViewColumnGroupHelper,
} from "@app/components/ui-editor/widget-inspector-fields/lane-view-inspector/lane-view-column-group.helper";
import { CustomWidgetDefinition } from "@app/models/custom-widget.model";
import { WidgetType } from "@app/models/settings";
import {
  resolveCustomWidgetName,
  WidgetNameTranslations,
} from "@app/utils/custom-widget-name.utils";
import { naturalSortCompare } from "@app/utils/sorting.utils";

export interface ToolboxWidgetItem {
  type: string;
  labelKey: string;
  icon: string;
  customDef?: CustomWidgetDefinition;
}

export interface ToolboxSubgroup {
  id: string;
  nameKey: string;
  icon?: string;
  widgets: ToolboxWidgetItem[];
  subgroups?: ToolboxSubgroup[];
  expanded?: boolean;
  totalCount?: number;
}

export interface ToolboxGroup {
  id: string;
  nameKey: string;
  isBuiltIn: boolean;
  icon: string;
  rootWidgets: ToolboxWidgetItem[];
  subgroups: ToolboxSubgroup[];
  expanded?: boolean;
  totalCount: number;
}

export class ToolboxGroupHelper {
  public static readonly RC_AI_GROUP_ID = "race-coordinator-ai";
  public static readonly HEAT_DATA_GROUP_ID = "heat-data";
  public static readonly OVERALL_DATA_GROUP_ID = "overall-data";
  public static readonly LANE_COLUMNS_GROUP_ID = "heat-data";
  public static readonly CUSTOM_ROOT_GROUP_ID = "custom-root";

  public static readonly HEAT_DATA_GROUP_IDS = [
    "driver-team",
    "laps-standings",
    "lap-times",
    "analysis",
    "gaps",
    "telemetry",
    "pacing",
    "media-custom",
  ];

  public static readonly OVERALL_DATA_GROUP_IDS = [
    "driver-team",
    "overall-standings",
    "overall-lap-times",
    "overall-analysis",
    "overall-gaps",
    "overall-pacing",
    "predictions",
    "media-custom",
  ];

  /**
   * Set of widget types that are restricted to a single instance on the canvas.
   * Currently empty so all widgets can be placed multiple times.
   */
  public static readonly SINGLETON_WIDGET_TYPES: Set<string> =
    new Set<string>();

  public static isSingletonWidget(widgetType: string): boolean {
    return ToolboxGroupHelper.SINGLETON_WIDGET_TYPES.has(widgetType);
  }

  public static readonly RC_AI_ROOT_WIDGETS: {
    type: WidgetType;
    icon: string;
    labelKey: string;
  }[] = [];

  public static readonly RC_AI_SUBGROUPS: {
    id: string;
    nameKey: string;
    icon: string;
    widgets: { type: WidgetType; icon: string; labelKey: string }[];
  }[] = [
    {
      id: "actions",
      nameKey: "UE_TOOLBOX_SUBGROUP_ACTIONS",
      icon: "folder",
      widgets: [
        {
          type: "action-add-lap",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_ADD_LAP",
        },
        {
          type: "action-back",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_BACK",
        },
        {
          type: "action-close",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_CLOSE",
        },
        {
          type: "action-defer-heat",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_DEFER_HEAT",
        },
        {
          type: "action-export-csv",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_EXPORT_CSV",
        },
        {
          type: "action-export-pdf",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_EXPORT_PDF",
        },
        {
          type: "action-export-xls",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_EXPORT_XLS",
        },
        {
          type: "action-forward",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_FORWARD",
        },
        {
          type: "action-master-power-off",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_MASTER_POWER_OFF",
        },
        {
          type: "action-master-power-on",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_MASTER_POWER_ON",
        },
        {
          type: "action-modify-heats",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_MODIFY_HEATS",
        },
        {
          type: "action-next-heat",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_NEXT_HEAT",
        },
        {
          type: "action-open-heat-results",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_HEAT_RESULTS",
        },
        {
          type: "action-open-prediction-results",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_PREDICTION_RESULTS",
        },
        {
          type: "action-open-elo-rankings",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_ELO_RANKINGS",
        },
        {
          type: "action-race-again",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_RACE_AGAIN",
        },
        {
          type: "action-open-race-results",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_RACE_RESULTS",
        },
        {
          type: "action-open-season-results",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_OPEN_SEASON_RESULTS",
        },
        {
          type: "action-pause",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_PAUSE",
        },
        {
          type: "action-restart-heat",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_RESTART_HEAT",
        },
        {
          type: "action-skip-heat",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_SKIP_HEAT",
        },
        {
          type: "action-skip-race",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_SKIP_RACE",
        },
        {
          type: "action-start-resume",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ACTION_START_RESUME",
        },
      ],
    },
    {
      id: "standings-heats",
      nameKey: "UE_TOOLBOX_SUBGROUP_STANDINGS_HEATS",
      icon: "folder",
      widgets: [
        {
          type: "countdown",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_COUNTDOWN",
        },
        {
          type: "grid",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_GRID",
        },
        {
          type: "group-leaderboard",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_GROUP_LEADERBOARD",
        },
        {
          type: "heat-list",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_HEAT_LIST",
        },
        {
          type: "leaderboard",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_LEADERBOARD",
        },
        {
          type: "next-heat",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_NEXT_HEAT",
        },
        {
          type: "on-deck",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_ON_DECK",
        },
        {
          type: "records",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_RECORDS",
        },
        {
          type: "season-leaderboard",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_SEASON_LEADERBOARD",
        },
        {
          type: "season-race-leaderboard",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_SEASON_RACE_LEADERBOARD",
        },
        {
          type: "step-up-status",
          icon: "trending_up",
          labelKey: "UE_WIDGET_TYPE_STEP_UP_STATUS",
        },
      ],
    },
    {
      id: "titles-info",
      nameKey: "UE_TOOLBOX_SUBGROUP_TITLES_INFO",
      icon: "folder",
      widgets: [
        {
          type: "event-name",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_EVENT_NAME",
        },
        {
          type: "flag",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_FLAG",
        },
        {
          type: "heat-info",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_HEAT_INFO",
        },
        {
          type: "race-name",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_RACE_NAME",
        },
        {
          type: "season-name",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_SEASON_NAME",
        },
        {
          type: "timer",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_TIMER",
        },
        {
          type: "clock",
          icon: "schedule",
          labelKey: "UE_WIDGET_TYPE_CLOCK",
        },
        {
          type: "track-name",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_TRACK_NAME",
        },
        {
          type: "label",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_LABEL",
        },
      ],
    },
    {
      id: "media-chrome",
      nameKey: "UE_TOOLBOX_SUBGROUP_MEDIA_CHROME",
      icon: "folder",
      widgets: [
        {
          type: "branding",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_BRANDING",
        },
        {
          type: "image",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_IMAGE",
        },
        {
          type: "menu-bar",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_MENU_BAR",
        },
        {
          type: "qr",
          icon: "",
          labelKey: "UE_WIDGET_TYPE_QR",
        },
      ],
    },
  ];

  static buildToolboxGroups(
    usedWidgetTypes: Set<string>,
    customWidgets: CustomWidgetDefinition[],
    searchTerm: string = "",
    groupExpandedStates: Map<string, boolean> = new Map(),
    subgroupExpandedStates: Map<string, boolean> = new Map(),
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
    widgetNameTranslations?: WidgetNameTranslations,
  ): ToolboxGroup[] {
    const term = (searchTerm || "").trim().toLowerCase();
    const groups: ToolboxGroup[] = [];

    const rcGroup = ToolboxGroupHelper.buildRcAiGroup(
      usedWidgetTypes,
      term,
      groupExpandedStates,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
    if (rcGroup) {
      groups.push(rcGroup);
    }

    const customGroups = ToolboxGroupHelper.buildCustomGroups(
      usedWidgetTypes,
      customWidgets,
      term,
      groupExpandedStates,
      subgroupExpandedStates,
      widgetNameTranslations,
    );
    groups.push(...customGroups);

    return groups;
  }

  private static getWidgetsForColumnGroup(
    grp: (typeof LANE_VIEW_COLUMN_GROUPS)[number],
    cols: readonly { key: string; label: string }[],
    colMap: Map<string, { key: string; label: string }>,
    term: string,
    translateFn?: (key: string) => string,
  ): ToolboxWidgetItem[] {
    const items: ToolboxWidgetItem[] = [];
    for (const colKey of grp.columnKeys) {
      const col = colMap.get(colKey);
      if (!col) continue;
      if (items.some((item) => item.type === `lane-col:${col.key}`)) continue;

      const widgetItem: ToolboxWidgetItem = {
        type: `lane-col:${col.key}`,
        labelKey: col.label,
        icon: "",
      };

      if (ToolboxGroupHelper.matchesSearch(widgetItem, term, translateFn)) {
        items.push(widgetItem);
      }
    }

    if (grp.id === "telemetry") {
      for (const col of cols) {
        if (
          LaneViewColumnGroupHelper.isFuelGaugeColumn(col.key) &&
          !items.some((item) => item.type === `lane-col:${col.key}`)
        ) {
          const widgetItem: ToolboxWidgetItem = {
            type: `lane-col:${col.key}`,
            labelKey: col.label,
            icon: "",
          };
          if (ToolboxGroupHelper.matchesSearch(widgetItem, term, translateFn)) {
            items.push(widgetItem);
          }
        }
      }
    }

    if (grp.id === "media-custom") {
      for (const col of cols) {
        if (
          col.key.startsWith("imageset_") &&
          !grp.columnKeys.includes(col.key) &&
          !LaneViewColumnGroupHelper.isFuelGaugeColumn(col.key)
        ) {
          const widgetItem: ToolboxWidgetItem = {
            type: `lane-col:${col.key}`,
            labelKey: col.label,
            icon: "",
          };
          if (ToolboxGroupHelper.matchesSearch(widgetItem, term, translateFn)) {
            items.push(widgetItem);
          }
        }
      }
    }

    items.sort((a, b) => ToolboxGroupHelper.compareWidgets(a, b, translateFn));

    return items;
  }

  public static buildScopedDataSubgroup(
    groupId: string,
    nameKey: string,
    allowedGroupIds: string[],
    term: string,
    subgroupExpandedStates: Map<string, boolean>,
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
  ): ToolboxSubgroup | null {
    const cols =
      availableColumnsList && availableColumnsList.length > 0
        ? availableColumnsList
        : BASE_AVAILABLE_COLUMNS;

    const colMap = new Map<string, { key: string; label: string }>();
    for (const c of cols) {
      colMap.set(c.key, c);
    }

    const subgroups: ToolboxSubgroup[] = [];

    for (const grp of LANE_VIEW_COLUMN_GROUPS) {
      if (!allowedGroupIds.includes(grp.id)) continue;

      const items = ToolboxGroupHelper.getWidgetsForColumnGroup(
        grp,
        cols,
        colMap,
        term,
        translateFn,
      );

      if (items.length > 0) {
        const sgId = `${groupId}-sg-${grp.id}`;
        const isSgExpanded = term
          ? true
          : subgroupExpandedStates.has(sgId)
            ? subgroupExpandedStates.get(sgId)!
            : false;

        subgroups.push({
          id: sgId,
          nameKey: grp.nameKey,
          icon: "folder",
          widgets: items,
          expanded: isSgExpanded,
        });
      }
    }

    subgroups.sort((a, b) =>
      ToolboxGroupHelper.compareSubgroups(a, b, translateFn),
    );

    const totalCount = subgroups.reduce(
      (sum, sg) => sum + sg.widgets.length,
      0,
    );
    if (totalCount === 0 && term) {
      return null;
    }

    const isGroupExpanded = term
      ? true
      : subgroupExpandedStates.has(groupId)
        ? subgroupExpandedStates.get(groupId)!
        : subgroupExpandedStates.has("lane-columns")
          ? subgroupExpandedStates.get("lane-columns")!
          : false;

    return {
      id: groupId,
      nameKey: nameKey,
      icon: "folder",
      widgets: [],
      subgroups: subgroups,
      expanded: isGroupExpanded,
      totalCount: totalCount,
    };
  }

  public static buildHeatDataSubgroup(
    term: string,
    subgroupExpandedStates: Map<string, boolean>,
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
  ): ToolboxSubgroup | null {
    return ToolboxGroupHelper.buildScopedDataSubgroup(
      ToolboxGroupHelper.HEAT_DATA_GROUP_ID,
      "UE_TOOLBOX_GROUP_HEAT_DATA",
      ToolboxGroupHelper.HEAT_DATA_GROUP_IDS,
      term,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
  }

  public static buildOverallDataSubgroup(
    term: string,
    subgroupExpandedStates: Map<string, boolean>,
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
  ): ToolboxSubgroup | null {
    return ToolboxGroupHelper.buildScopedDataSubgroup(
      ToolboxGroupHelper.OVERALL_DATA_GROUP_ID,
      "UE_TOOLBOX_GROUP_OVERALL_DATA",
      ToolboxGroupHelper.OVERALL_DATA_GROUP_IDS,
      term,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
  }

  public static buildHeatDataGroup(
    term: string,
    groupExpandedStates: Map<string, boolean>,
    subgroupExpandedStates: Map<string, boolean>,
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
  ): ToolboxGroup | null {
    const sg = ToolboxGroupHelper.buildHeatDataSubgroup(
      term,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
    if (!sg) return null;
    const isGroupExpanded = term
      ? true
      : groupExpandedStates.has(ToolboxGroupHelper.HEAT_DATA_GROUP_ID)
        ? groupExpandedStates.get(ToolboxGroupHelper.HEAT_DATA_GROUP_ID)!
        : groupExpandedStates.has("lane-columns")
          ? groupExpandedStates.get("lane-columns")!
          : (sg.expanded ?? false);

    return {
      id: ToolboxGroupHelper.HEAT_DATA_GROUP_ID,
      nameKey: "UE_TOOLBOX_GROUP_HEAT_DATA",
      isBuiltIn: true,
      icon: "folder",
      rootWidgets: [],
      subgroups: sg.subgroups || [],
      expanded: isGroupExpanded,
      totalCount: sg.totalCount || 0,
    };
  }

  public static buildOverallDataGroup(
    term: string,
    groupExpandedStates: Map<string, boolean>,
    subgroupExpandedStates: Map<string, boolean>,
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
  ): ToolboxGroup | null {
    const sg = ToolboxGroupHelper.buildOverallDataSubgroup(
      term,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
    if (!sg) return null;
    const isGroupExpanded = term
      ? true
      : groupExpandedStates.has(ToolboxGroupHelper.OVERALL_DATA_GROUP_ID)
        ? groupExpandedStates.get(ToolboxGroupHelper.OVERALL_DATA_GROUP_ID)!
        : (sg.expanded ?? false);

    return {
      id: ToolboxGroupHelper.OVERALL_DATA_GROUP_ID,
      nameKey: "UE_TOOLBOX_GROUP_OVERALL_DATA",
      isBuiltIn: true,
      icon: "folder",
      rootWidgets: [],
      subgroups: sg.subgroups || [],
      expanded: isGroupExpanded,
      totalCount: sg.totalCount || 0,
    };
  }

  /**
   * @deprecated Use buildHeatDataGroup instead.
   */
  public static buildLaneColumnsGroup(
    term: string,
    groupExpandedStates: Map<string, boolean>,
    subgroupExpandedStates: Map<string, boolean>,
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
  ): ToolboxGroup | null {
    return ToolboxGroupHelper.buildHeatDataGroup(
      term,
      groupExpandedStates,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
  }

  private static filterAvailableWidgets(
    widgets: { type: WidgetType; icon: string; labelKey: string }[],
    usedWidgetTypes: Set<string>,
    term: string,
    translateFn?: (key: string) => string,
  ): ToolboxWidgetItem[] {
    return widgets
      .filter(
        (w) =>
          !ToolboxGroupHelper.isSingletonWidget(w.type) ||
          !usedWidgetTypes.has(w.type),
      )
      .filter((w) => ToolboxGroupHelper.matchesSearch(w, term, translateFn))
      .map((w) => ({
        type: w.type,
        labelKey: w.labelKey,
        icon: w.icon,
      }))
      .sort((a, b) => ToolboxGroupHelper.compareWidgets(a, b, translateFn));
  }

  private static buildRcAiGroup(
    usedWidgetTypes: Set<string>,
    term: string,
    groupExpandedStates: Map<string, boolean>,
    subgroupExpandedStates: Map<string, boolean>,
    translateFn?: (key: string) => string,
    availableColumnsList?: { key: string; label: string }[],
  ): ToolboxGroup | null {
    const rcRootWidgets: ToolboxWidgetItem[] =
      ToolboxGroupHelper.filterAvailableWidgets(
        ToolboxGroupHelper.RC_AI_ROOT_WIDGETS,
        usedWidgetTypes,
        term,
        translateFn,
      );

    const rcSubgroups: ToolboxSubgroup[] = [];
    for (const sg of ToolboxGroupHelper.RC_AI_SUBGROUPS) {
      const availableWidgets = ToolboxGroupHelper.filterAvailableWidgets(
        sg.widgets,
        usedWidgetTypes,
        term,
        translateFn,
      );

      if (availableWidgets.length > 0) {
        const isSgExpanded = term
          ? true
          : subgroupExpandedStates.has(sg.id)
            ? subgroupExpandedStates.get(sg.id)!
            : false;

        rcSubgroups.push({
          id: sg.id,
          nameKey: sg.nameKey,
          icon: sg.icon,
          widgets: availableWidgets,
          expanded: isSgExpanded,
        });
      }
    }

    const heatDataSubgroup = ToolboxGroupHelper.buildHeatDataSubgroup(
      term,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
    if (heatDataSubgroup) {
      rcSubgroups.push(heatDataSubgroup);
    }

    const overallDataSubgroup = ToolboxGroupHelper.buildOverallDataSubgroup(
      term,
      subgroupExpandedStates,
      translateFn,
      availableColumnsList,
    );
    if (overallDataSubgroup) {
      rcSubgroups.push(overallDataSubgroup);
    }

    // Alphabetize the subgroups within Race Coordinator AI
    rcSubgroups.sort((a, b) =>
      ToolboxGroupHelper.compareSubgroups(a, b, translateFn),
    );

    const rcTotalCount =
      rcRootWidgets.length +
      rcSubgroups.reduce(
        (sum, sg) =>
          sum +
          (sg.totalCount !== undefined ? sg.totalCount : sg.widgets.length),
        0,
      );

    if (rcTotalCount === 0 && term) {
      return null;
    }

    const isRcExpanded = term
      ? true
      : groupExpandedStates.has(ToolboxGroupHelper.RC_AI_GROUP_ID)
        ? groupExpandedStates.get(ToolboxGroupHelper.RC_AI_GROUP_ID)!
        : true;

    return {
      id: ToolboxGroupHelper.RC_AI_GROUP_ID,
      nameKey: "UE_TOOLBOX_GROUP_RC_AI",
      isBuiltIn: true,
      icon: "folder",
      rootWidgets: rcRootWidgets,
      subgroups: rcSubgroups,
      expanded: isRcExpanded,
      totalCount: rcTotalCount,
    };
  }

  private static buildCustomGroups(
    usedWidgetTypes: Set<string>,
    customWidgets: CustomWidgetDefinition[],
    term: string,
    groupExpandedStates: Map<string, boolean>,
    subgroupExpandedStates: Map<string, boolean>,
    widgetNameTranslations?: WidgetNameTranslations,
  ): ToolboxGroup[] {
    const customByGroup = new Map<string, CustomWidgetDefinition[]>();
    for (const cw of customWidgets) {
      const fullType = `custom:${cw.manifest.id}`;
      if (
        ToolboxGroupHelper.isSingletonWidget(fullType) &&
        usedWidgetTypes.has(fullType)
      ) {
        continue;
      }

      const groupName = cw.group || ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID;
      if (!customByGroup.has(groupName)) {
        customByGroup.set(groupName, []);
      }
      customByGroup.get(groupName)!.push(cw);
    }

    const sortedGroupNames = Array.from(customByGroup.keys()).sort((a, b) => {
      if (a === ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID) return -1;
      if (b === ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID) return 1;
      return a.localeCompare(b);
    });

    const groups: ToolboxGroup[] = [];
    for (const groupName of sortedGroupNames) {
      const defs = customByGroup.get(groupName)!;
      const group = ToolboxGroupHelper.buildSingleCustomGroup(
        groupName,
        defs,
        term,
        groupExpandedStates,
        subgroupExpandedStates,
        widgetNameTranslations,
      );
      if (group) {
        groups.push(group);
      }
    }
    return groups;
  }

  private static buildSingleCustomGroup(
    groupName: string,
    defs: CustomWidgetDefinition[],
    term: string,
    groupExpandedStates: Map<string, boolean>,
    subgroupExpandedStates: Map<string, boolean>,
    widgetNameTranslations?: WidgetNameTranslations,
  ): ToolboxGroup | null {
    const rootWidgets: ToolboxWidgetItem[] = [];
    const subgroupsMap = new Map<string, ToolboxWidgetItem[]>();

    for (const cw of defs) {
      const type = `custom:${cw.manifest.id}`;
      const item: ToolboxWidgetItem = {
        type,
        labelKey: resolveCustomWidgetName(
          type,
          cw.manifest,
          widgetNameTranslations,
        ),
        icon: "",
        customDef: cw,
      };

      if (
        !ToolboxGroupHelper.matchesSearch(item, term) &&
        !cw.manifest.name?.toLowerCase().includes(term)
      ) {
        continue;
      }

      if (cw.subgroup) {
        if (!subgroupsMap.has(cw.subgroup)) {
          subgroupsMap.set(cw.subgroup, []);
        }
        subgroupsMap.get(cw.subgroup)!.push(item);
      } else {
        rootWidgets.push(item);
      }
    }

    rootWidgets.sort((a, b) => ToolboxGroupHelper.compareWidgets(a, b));

    const subgroups: ToolboxSubgroup[] = [];
    const sortedSubNames = Array.from(subgroupsMap.keys()).sort((a, b) =>
      naturalSortCompare(a, b),
    );
    for (const subName of sortedSubNames) {
      const sWidgets = subgroupsMap.get(subName)!;
      if (sWidgets.length > 0) {
        sWidgets.sort((a, b) => ToolboxGroupHelper.compareWidgets(a, b));
        const sgId = `${groupName}:${subName}`;
        const isSgExpanded = term
          ? true
          : subgroupExpandedStates.has(sgId)
            ? subgroupExpandedStates.get(sgId)!
            : true;

        subgroups.push({
          id: sgId,
          nameKey: subName,
          icon: "folder",
          widgets: sWidgets,
          expanded: isSgExpanded,
        });
      }
    }

    const groupTotal =
      rootWidgets.length +
      subgroups.reduce((sum, sg) => sum + sg.widgets.length, 0);

    if (groupTotal === 0 && term) {
      return null;
    }

    const isGroupExpanded = term
      ? true
      : groupExpandedStates.has(groupName)
        ? groupExpandedStates.get(groupName)!
        : true;

    const isCustomRoot = groupName === ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID;

    return {
      id: groupName,
      nameKey: isCustomRoot ? "UE_TOOLBOX_GROUP_CUSTOM_ROOT" : groupName,
      isBuiltIn: false,
      icon: "folder",
      rootWidgets,
      subgroups,
      expanded: isGroupExpanded,
      totalCount: groupTotal,
    };
  }

  private static readonly SUBGROUP_FALLBACK_LABELS: Record<string, string> = {
    UE_TOOLBOX_SUBGROUP_ACTIONS: "Actions",
    UE_TOOLBOX_GROUP_HEAT_DATA: "Heat Data",
    UE_TOOLBOX_GROUP_LANE_COLUMNS: "Heat Data",
    UE_TOOLBOX_GROUP_OVERALL_DATA: "Overall Race Data",
    UE_TOOLBOX_SUBGROUP_MEDIA_CHROME: "Media & Graphics",
    UE_TOOLBOX_SUBGROUP_STANDINGS_HEATS: "Standings & Heats",
    UE_TOOLBOX_SUBGROUP_TITLES_INFO: "Titles & Info",
    UE_COL_GROUP_ANALYSIS: "Driver Analysis & Consistency",
    UE_COL_GROUP_DRIVER_TEAM: "Driver & Team",
    UE_COL_GROUP_GAPS: "Gaps & Intervals",
    UE_COL_GROUP_LAP_TIMES: "Lap Times & Records",
    UE_COL_GROUP_LAPS_STANDINGS: "Laps & Standings",
    UE_COL_GROUP_MEDIA_CUSTOM: "QR Codes & Media",
    UE_COL_GROUP_OVERALL_ANALYSIS: "Overall Analysis & Consistency",
    UE_COL_GROUP_OVERALL_GAPS: "Overall Gaps & Intervals",
    UE_COL_GROUP_OVERALL_LAP_TIMES: "Overall Lap Times & Records",
    UE_COL_GROUP_OVERALL_PACING: "Overall Pacing",
    UE_COL_GROUP_OVERALL_STANDINGS: "Overall Standings & Laps",
    UE_COL_GROUP_PACING: "Pacing",
    UE_COL_GROUP_PREDICTIONS: "Predictions",
    UE_COL_GROUP_TELEMETRY: "Telemetry, Fuel & Speed",
  };

  private static compareSubgroups(
    a: ToolboxSubgroup,
    b: ToolboxSubgroup,
    translateFn?: (key: string) => string,
  ): number {
    const labelA = ToolboxGroupHelper.getSubgroupDisplayLabel(a, translateFn);
    const labelB = ToolboxGroupHelper.getSubgroupDisplayLabel(b, translateFn);
    const cmp = naturalSortCompare(labelA, labelB);
    if (cmp !== 0) return cmp;
    return naturalSortCompare(a.id, b.id);
  }

  private static getSubgroupDisplayLabel(
    sg: ToolboxSubgroup,
    translateFn?: (key: string) => string,
  ): string {
    if (translateFn) {
      const translated = translateFn(sg.nameKey);
      if (translated && translated !== sg.nameKey) return translated;
    }
    return (
      ToolboxGroupHelper.SUBGROUP_FALLBACK_LABELS[sg.nameKey] ||
      sg.nameKey ||
      sg.id
    );
  }

  private static compareWidgets(
    a: ToolboxWidgetItem,
    b: ToolboxWidgetItem,
    translateFn?: (key: string) => string,
  ): number {
    const labelA = ToolboxGroupHelper.getWidgetDisplayLabel(a, translateFn);
    const labelB = ToolboxGroupHelper.getWidgetDisplayLabel(b, translateFn);
    const cmp = naturalSortCompare(labelA, labelB);
    if (cmp !== 0) return cmp;
    return naturalSortCompare(a.type, b.type);
  }

  private static getWidgetDisplayLabel(
    item: ToolboxWidgetItem,
    translateFn?: (key: string) => string,
  ): string {
    if (item.type.startsWith("custom:")) {
      return item.labelKey || item.type;
    }
    if (translateFn) {
      const translated = translateFn(item.labelKey);
      if (translated) return translated;
    }
    return item.labelKey || item.type;
  }

  private static matchesSearch(
    item: ToolboxWidgetItem,
    term: string,
    translateFn?: (key: string) => string,
  ): boolean {
    if (!term) return true;
    if (item.type.toLowerCase().includes(term)) return true;
    if (item.labelKey.toLowerCase().includes(term)) return true;
    if (translateFn) {
      const translated = translateFn(item.labelKey);
      if (translated && translated.toLowerCase().includes(term)) {
        return true;
      }
    }
    return false;
  }
}
