import { CustomWidgetDefinition } from "@app/models/custom-widget.model";

import { ToolboxGroupHelper } from "./toolbox-group.helper";

describe("ToolboxGroupHelper", () => {
  it("should build default Race Coordinator AI group when no widgets are used", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [];

    const groups = ToolboxGroupHelper.buildToolboxGroups(used, customWidgets);

    expect(groups.length).toBe(1);
    const rcAiGroup = groups[0];
    expect(rcAiGroup.id).toBe(ToolboxGroupHelper.RC_AI_GROUP_ID);
    expect(rcAiGroup.isBuiltIn).toBeTrue();
    expect(rcAiGroup.rootWidgets.length).toBe(0);
    expect(rcAiGroup.rootWidgets).toEqual([]);

    expect(rcAiGroup.subgroups.length).toBe(7);
    expect(rcAiGroup.subgroups.map((sg) => sg.id)).toEqual([
      "actions",
      "graphs-analytics",
      "heat-data",
      "media-chrome",
      "overall-data",
      "standings-heats",
      "titles-info",
    ]);

    const actionsSg = rcAiGroup.subgroups.find((sg) => sg.id === "actions");
    expect(actionsSg?.widgets.length).toBe(28);

    const standingsSg = rcAiGroup.subgroups.find(
      (sg) => sg.id === "standings-heats",
    );
    expect(standingsSg?.widgets.length).toBe(16);
    expect(standingsSg?.widgets.map((w) => w.type)).toContain("countdown");
    expect(standingsSg?.widgets.map((w) => w.type)).toContain("grid");
    expect(standingsSg?.widgets.map((w) => w.type)).not.toContain("lane-view");
    expect(standingsSg?.widgets.map((w) => w.type)).toContain("leaderboard");
    expect(standingsSg?.widgets.map((w) => w.type)).toContain("step-up-status");

    const titlesSg = rcAiGroup.subgroups.find((sg) => sg.id === "titles-info");
    expect(titlesSg?.widgets.length).toBe(10);
    expect(titlesSg?.widgets.map((w) => w.type)).toContain("timer");
    expect(titlesSg?.widgets.map((w) => w.type)).toContain("clock");
    expect(titlesSg?.widgets.map((w) => w.type)).toContain("flag");
    expect(titlesSg?.widgets.map((w) => w.type)).toContain("heat-info");
    expect(titlesSg?.widgets.map((w) => w.type)).toContain("label");

    const mediaSg = rcAiGroup.subgroups.find((sg) => sg.id === "media-chrome");
    expect(mediaSg?.widgets.length).toBe(4);

    const heatDataSg = rcAiGroup.subgroups.find((sg) => sg.id === "heat-data");
    const lapsStandingsSg = heatDataSg?.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-laps-standings",
    );
    expect(
      lapsStandingsSg?.widgets.find((w) => w.type === "lane-col:points"),
    ).toBeDefined();

    const lapTimesSg = heatDataSg?.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-lap-times",
    );
    expect(
      lapTimesSg?.widgets.find((w) => w.type === "lane-col:driftIndicator"),
    ).toBeDefined();
    expect(
      lapTimesSg?.widgets.find(
        (w) => w.type === "lane-col:minLapTimeIndicator",
      ),
    ).toBeDefined();
    expect(
      lapTimesSg?.widgets.find(
        (w) => w.type === "lane-col:falseStartIndicator",
      ),
    ).toBeDefined();
    expect(
      lapTimesSg?.widgets.find(
        (w) => w.type === "lane-col:lastLapTimeIndicator",
      ),
    ).toBeDefined();

    const overallDataSg = rcAiGroup.subgroups.find(
      (sg) => sg.id === "overall-data",
    );
    const overallLapTimesSg = overallDataSg?.subgroups?.find(
      (sg) => sg.id === "overall-data-sg-overall-lap-times",
    );
    expect(
      overallLapTimesSg?.widgets.find(
        (w) => w.type === "lane-col:overallLastLapTimeIndicator",
      ),
    ).toBeDefined();

    expect(rcAiGroup.totalCount).toBe(167);
  });

  it("should keep used widgets in root and subgroups so they can be placed multiple times", () => {
    const used = new Set<string>([
      "leaderboard",
      "action-start-resume",
      "branding",
      "event-name",
    ]);
    const customWidgets: CustomWidgetDefinition[] = [];

    const groups = ToolboxGroupHelper.buildToolboxGroups(used, customWidgets);
    const rcAiGroup = groups[0];

    const standingsSg = rcAiGroup.subgroups.find(
      (sg) => sg.id === "standings-heats",
    );
    expect(
      standingsSg?.widgets.find((w) => w.type === "leaderboard"),
    ).toBeDefined();
    expect(standingsSg?.widgets.length).toBe(16);

    const actionsSg = rcAiGroup.subgroups.find((sg) => sg.id === "actions");
    expect(
      actionsSg?.widgets.find((w) => w.type === "action-start-resume"),
    ).toBeDefined();
    expect(actionsSg?.widgets.length).toBe(28);

    const titlesSg = rcAiGroup.subgroups.find((sg) => sg.id === "titles-info");
    expect(
      titlesSg?.widgets.find((w) => w.type === "event-name"),
    ).toBeDefined();
    expect(titlesSg?.widgets.length).toBe(10);

    const mediaSg = rcAiGroup.subgroups.find((sg) => sg.id === "media-chrome");
    expect(mediaSg?.widgets.find((w) => w.type === "branding")).toBeDefined();
    expect(mediaSg?.widgets.length).toBe(4);

    expect(rcAiGroup.totalCount).toBe(167);
  });

  it("should exclude used widgets if explicitly configured as singleton in SINGLETON_WIDGET_TYPES", () => {
    try {
      ToolboxGroupHelper.SINGLETON_WIDGET_TYPES.add("leaderboard");
      ToolboxGroupHelper.SINGLETON_WIDGET_TYPES.add("action-start-resume");
      ToolboxGroupHelper.SINGLETON_WIDGET_TYPES.add("custom:single-widget");

      const used = new Set<string>([
        "leaderboard",
        "action-start-resume",
        "custom:single-widget",
        "timer",
      ]);
      const customWidgets: CustomWidgetDefinition[] = [
        {
          folderName: "single-widget",
          group: "custom-root",
          manifest: { id: "single-widget", name: "Single Widget" },
        },
      ];

      const groups = ToolboxGroupHelper.buildToolboxGroups(used, customWidgets);
      const rcAiGroup = groups.find(
        (g) => g.id === ToolboxGroupHelper.RC_AI_GROUP_ID,
      )!;
      const standingsSg = rcAiGroup.subgroups.find(
        (sg) => sg.id === "standings-heats",
      )!;
      expect(
        standingsSg.widgets.find((w) => w.type === "leaderboard"),
      ).toBeUndefined();

      const actionsSg = rcAiGroup.subgroups.find((sg) => sg.id === "actions")!;
      expect(
        actionsSg.widgets.find((w) => w.type === "action-start-resume"),
      ).toBeUndefined();

      const titlesSg = rcAiGroup.subgroups.find(
        (sg) => sg.id === "titles-info",
      )!;
      expect(titlesSg.widgets.find((w) => w.type === "timer")).toBeDefined();

      const customRoot = groups.find(
        (g) => g.id === ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID,
      );
      expect(customRoot).toBeUndefined();
    } finally {
      ToolboxGroupHelper.SINGLETON_WIDGET_TYPES.clear();
    }
  });

  it("should organize custom widgets into groups, subgroups, and custom-root", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [
      {
        folderName: "sample-gauge",
        group: "sample",
        manifest: { id: "sample-gauge", name: "Telemetry Gauge" },
      },
      {
        folderName: "sample-delta",
        group: "sample",
        subgroup: "timing",
        manifest: { id: "sample-delta", name: "Lap Delta" },
      },
      {
        folderName: "root-widget",
        group: "custom-root",
        manifest: { id: "root-widget", name: "Legacy Root Widget" },
      },
      {
        folderName: "my-custom",
        group: "community-pack",
        manifest: { id: "my-custom", name: "Community Widget" },
      },
    ];

    const groups = ToolboxGroupHelper.buildToolboxGroups(used, customWidgets);

    // Group order: RC AI, custom-root, then alphabetically: community-pack, sample
    expect(groups.length).toBe(4);
    expect(groups[0].id).toBe(ToolboxGroupHelper.RC_AI_GROUP_ID);
    expect(groups[1].id).toBe(ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID);
    expect(groups[1].nameKey).toBe("UE_TOOLBOX_GROUP_CUSTOM_ROOT");
    expect(groups[1].rootWidgets.length).toBe(1);
    expect(groups[1].rootWidgets[0].type).toBe("custom:root-widget");

    expect(groups[2].id).toBe("community-pack");
    expect(groups[2].rootWidgets.length).toBe(1);

    expect(groups[3].id).toBe("sample");
    expect(groups[3].rootWidgets.length).toBe(1);
    expect(groups[3].rootWidgets[0].type).toBe("custom:sample-gauge");
    expect(groups[3].subgroups.length).toBe(1);
    expect(groups[3].subgroups[0].id).toBe("sample:timing");
    expect(groups[3].subgroups[0].nameKey).toBe("timing");
    expect(groups[3].subgroups[0].widgets[0].type).toBe("custom:sample-delta");
  });

  it("should find a localized sample and preserve literal custom names without required translations", () => {
    const widgets: CustomWidgetDefinition[] = [
      {
        folderName: "sample-lap-delta",
        manifest: {
          id: "sample-lap-delta",
          name: "Lap Time Delta",
          nameKey: "UE_WIDGET_SAMPLE_LAP_DELTA",
        },
      },
      {
        folderName: "club",
        manifest: { id: "club", name: "Club Split Times" },
      },
    ];
    const translate = jasmine
      .createSpy("translate")
      .and.callFake((key: string) => key);
    const optional = {
      findTranslation: (key: string) =>
        key === "UE_WIDGET_SAMPLE_LAP_DELTA" ? "Rondetijdverschil" : undefined,
    };
    const customLabels = (term: string) =>
      ToolboxGroupHelper.buildToolboxGroups(
        new Set(),
        widgets,
        term,
        new Map(),
        new Map(),
        translate,
        undefined,
        optional,
      )
        .find((group) => group.id === ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID)
        ?.rootWidgets.map((widget) => widget.labelKey);

    expect(customLabels("rondetijdverschil")).toEqual(["Rondetijdverschil"]);
    expect(customLabels("lap time delta")).toEqual(["Rondetijdverschil"]);
    expect(customLabels("club split times")).toEqual(["Club Split Times"]);
    expect(customLabels("unknown")).toBeUndefined();
    expect(translate).not.toHaveBeenCalledWith("Lap Time Delta");
    expect(translate).not.toHaveBeenCalledWith("Club Split Times");
  });

  it("should keep custom widgets in toolbox even when used so they can be placed multiple times", () => {
    const used = new Set<string>([
      "custom:single-widget",
      "custom:multi-widget",
    ]);
    const customWidgets: CustomWidgetDefinition[] = [
      {
        folderName: "single-widget",
        group: "custom-root",
        manifest: {
          id: "single-widget",
          name: "Single Widget",
        },
      },
      {
        folderName: "multi-widget",
        group: "custom-root",
        manifest: {
          id: "multi-widget",
          name: "Multi Widget",
        },
      },
    ];

    const groups = ToolboxGroupHelper.buildToolboxGroups(used, customWidgets);
    const customRoot = groups.find(
      (g) => g.id === ToolboxGroupHelper.CUSTOM_ROOT_GROUP_ID,
    );

    expect(customRoot).toBeDefined();
    expect(customRoot?.rootWidgets.length).toBe(2);
    expect(customRoot?.rootWidgets.map((w) => w.type)).toEqual([
      "custom:multi-widget",
      "custom:single-widget",
    ]);
  });

  it("should filter widgets across groups and subgroups by search term", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [
      {
        folderName: "sample-telemetry",
        group: "sample",
        manifest: { id: "sample-telemetry", name: "Speed Telemetry" },
      },
    ];

    const translate = (key: string) => {
      if (key === "UE_WIDGET_TYPE_TIMER") return "Race Timer";
      if (key === "UE_WIDGET_TYPE_ACTION_PAUSE") return "Pause Heat";
      return key;
    };

    // Searching "timer" should match timer in titles-info subgroup of RC AI
    const groups = ToolboxGroupHelper.buildToolboxGroups(
      used,
      customWidgets,
      "timer",
      new Map(),
      new Map(),
      translate,
    );

    expect(groups.length).toBe(1);
    const rc = groups[0];
    expect(rc.rootWidgets.length).toBe(0);
    expect(rc.subgroups.length).toBe(1);
    expect(rc.subgroups[0].id).toBe("titles-info");
    expect(rc.subgroups[0].widgets[0].type).toBe("timer");
    expect(rc.subgroups[0].expanded).toBeTrue();
    expect(rc.expanded).toBeTrue();

    // Searching "race state" should match flag widget translated to "Race State"
    const translateRaceState = (key: string) => {
      if (key === "UE_WIDGET_TYPE_FLAG") return "Race State";
      return key;
    };
    const stateGroups = ToolboxGroupHelper.buildToolboxGroups(
      used,
      customWidgets,
      "race state",
      new Map(),
      new Map(),
      translateRaceState,
    );
    expect(stateGroups.length).toBe(1);
    expect(stateGroups[0].subgroups.length).toBe(1);
    expect(stateGroups[0].subgroups[0].id).toBe("titles-info");
    expect(stateGroups[0].subgroups[0].widgets[0].type).toBe("flag");
  });

  it("should auto-expand matching subgroups when searching", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [];

    const groups = ToolboxGroupHelper.buildToolboxGroups(
      used,
      customWidgets,
      "pause",
      new Map(),
      new Map(),
    );

    expect(groups.length).toBe(1);
    const rc = groups[0];
    expect(rc.subgroups.length).toBe(1);
    expect(rc.subgroups[0].id).toBe("actions");
    expect(rc.subgroups[0].expanded).toBeTrue();
    expect(rc.subgroups[0].widgets.length).toBe(1);
    expect(rc.subgroups[0].widgets[0].type).toBe("action-pause");
  });

  it("should respect manual expansion states when not searching", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [];

    const groupStates = new Map<string, boolean>([
      [ToolboxGroupHelper.RC_AI_GROUP_ID, false],
    ]);
    const subgroupStates = new Map<string, boolean>([["actions", true]]);

    const groups = ToolboxGroupHelper.buildToolboxGroups(
      used,
      customWidgets,
      "",
      groupStates,
      subgroupStates,
    );

    const rc = groups[0];
    expect(rc.expanded).toBeFalse();
    const actions = rc.subgroups.find((s) => s.id === "actions");
    expect(actions?.expanded).toBeTrue();
    const standings = rc.subgroups.find((s) => s.id === "standings-heats");
    expect(standings?.expanded).toBeFalse();
  });

  it("should sort widgets alphabetically in each folder when translated", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [];

    const mockTranslations: Record<string, string> = {
      UE_WIDGET_TYPE_ACTION_START_RESUME: "Start/Resume Heat",
      UE_WIDGET_TYPE_ACTION_PAUSE: "Pause Heat",
      UE_WIDGET_TYPE_ACTION_BACK: "Browser Back",
      UE_WIDGET_TYPE_ACTION_FORWARD: "Browser Forward",
      UE_WIDGET_TYPE_ACTION_CLOSE: "Close",
      UE_WIDGET_TYPE_ACTION_ADD_LAP: "Add Laps/Sections",
      UE_WIDGET_TYPE_TIMER: "Timer",
      UE_WIDGET_TYPE_CLOCK: "Clock",
      UE_WIDGET_TYPE_FLAG: "Race State",
      UE_WIDGET_TYPE_EVENT_NAME: "Event Name",
      UE_WIDGET_TYPE_DRIVER_PROFILE: "Driver Profile Header",
      UE_WIDGET_TYPE_HEAT_INFO: "Heat Info",
      UE_WIDGET_TYPE_RACE_NAME: "Race Name",
      UE_WIDGET_TYPE_SEASON_NAME: "Season Name",
      UE_WIDGET_TYPE_TRACK_NAME: "Track Name",
      UE_WIDGET_TYPE_LABEL: "Title / Label",
    };

    const translate = (key: string) => mockTranslations[key] || key;

    const groups = ToolboxGroupHelper.buildToolboxGroups(
      used,
      customWidgets,
      "",
      new Map(),
      new Map(),
      translate,
    );

    const rc = groups[0];
    for (const sg of rc.subgroups) {
      const labels = sg.widgets.map((w) => translate(w.labelKey));
      const sortedLabels = [...labels].sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      );
      expect(labels).toEqual(sortedLabels);
    }

    const titlesSg = rc.subgroups.find((s) => s.id === "titles-info");
    const titleLabels = titlesSg?.widgets.map((w) => translate(w.labelKey));
    expect(titleLabels).toEqual([
      "Clock",
      "Driver Profile Header",
      "Event Name",
      "Heat Info",
      "Race Name",
      "Race State",
      "Season Name",
      "Timer",
      "Title / Label",
      "Track Name",
    ]);
  });

  it("should sort custom widgets alphabetically in folders and root", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [
      {
        folderName: "cw-z",
        group: "custom-pack",
        subgroup: "telemetry",
        manifest: { id: "cw-z", name: "Zebra Meter" },
      },
      {
        folderName: "cw-a",
        group: "custom-pack",
        subgroup: "telemetry",
        manifest: { id: "cw-a", name: "Alpha Meter" },
      },
      {
        folderName: "cw-m",
        group: "custom-pack",
        subgroup: "telemetry",
        manifest: { id: "cw-m", name: "Middle Gauge" },
      },
      {
        folderName: "root-b",
        group: "custom-pack",
        manifest: { id: "root-b", name: "Beta Root" },
      },
      {
        folderName: "root-a",
        group: "custom-pack",
        manifest: { id: "root-a", name: "Alpha Root" },
      },
    ];

    const groups = ToolboxGroupHelper.buildToolboxGroups(used, customWidgets);
    const customPack = groups.find((g) => g.id === "custom-pack");
    expect(customPack).toBeDefined();

    expect(customPack?.rootWidgets.map((w) => w.labelKey)).toEqual([
      "Alpha Root",
      "Beta Root",
    ]);

    const telemetrySg = customPack?.subgroups.find(
      (s) => s.id === "custom-pack:telemetry",
    );
    expect(telemetrySg?.widgets.map((w) => w.labelKey)).toEqual([
      "Alpha Meter",
      "Middle Gauge",
      "Zebra Meter",
    ]);
  });

  it("should nest Heat Data inside Race Coordinator AI with 8 alphabetized subgroups", () => {
    const used = new Set<string>([
      "lane-col:lastLapTime",
      "lane-column",
      "timer",
    ]);
    const customWidgets: CustomWidgetDefinition[] = [];

    const groups = ToolboxGroupHelper.buildToolboxGroups(used, customWidgets);
    const rcGroup = groups.find(
      (g) => g.id === ToolboxGroupHelper.RC_AI_GROUP_ID,
    );
    expect(rcGroup).toBeDefined();

    const heatDataSubgroup = rcGroup!.subgroups.find(
      (sg) => sg.id === ToolboxGroupHelper.HEAT_DATA_GROUP_ID,
    );
    expect(heatDataSubgroup).toBeDefined();
    expect(heatDataSubgroup!.nameKey).toBe("UE_TOOLBOX_GROUP_HEAT_DATA");
    expect(heatDataSubgroup!.subgroups?.length).toBe(8);

    // Verify alphabetized order of the 8 category subfolders inside Heat Data
    const expectedSubgroups = [
      "heat-data-sg-driver-team",
      "heat-data-sg-analysis",
      "heat-data-sg-gaps",
      "heat-data-sg-lap-times",
      "heat-data-sg-laps-standings",
      "heat-data-sg-pacing",
      "heat-data-sg-media-custom",
      "heat-data-sg-telemetry",
    ];
    expect(heatDataSubgroup!.subgroups?.map((sg) => sg.id)).toEqual(
      expectedSubgroups,
    );

    // Verify lastLapTime is still present despite being in used
    const lapTimesSg = heatDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-lap-times",
    );
    expect(lapTimesSg).toBeDefined();
    const lastLapWidget = lapTimesSg!.widgets.find(
      (w) => w.type === "lane-col:lastLapTime",
    );
    expect(lastLapWidget).toBeDefined();

    // Verify averageScore is present in analysis subgroup of Heat Data
    const analysisSg = heatDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-analysis",
    );
    expect(analysisSg).toBeDefined();
    expect(
      analysisSg!.widgets.find((w) => w.type === "lane-col:averageScore"),
    ).toBeDefined();

    // Verify crashes and crashPenalty are present in laps-standings subgroup of Heat Data
    const standingsSg = heatDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-laps-standings",
    );
    expect(standingsSg).toBeDefined();
    expect(
      standingsSg!.widgets.find((w) => w.type === "lane-col:crashes"),
    ).toBeDefined();
    expect(
      standingsSg!.widgets.find((w) => w.type === "lane-col:crashPenalty"),
    ).toBeDefined();
    expect(
      standingsSg!.widgets.find((w) => w.type === "lane-col:trackCalls"),
    ).toBeDefined();
  });

  it("should nest Overall Race Data inside Race Coordinator AI with 7 alphabetized subgroups", () => {
    const groups = ToolboxGroupHelper.buildToolboxGroups(new Set(), []);
    const rcGroup = groups.find(
      (g) => g.id === ToolboxGroupHelper.RC_AI_GROUP_ID,
    );
    expect(rcGroup).toBeDefined();

    const overallDataSubgroup = rcGroup!.subgroups.find(
      (sg) => sg.id === ToolboxGroupHelper.OVERALL_DATA_GROUP_ID,
    );
    expect(overallDataSubgroup).toBeDefined();
    expect(overallDataSubgroup!.nameKey).toBe("UE_TOOLBOX_GROUP_OVERALL_DATA");
    expect(overallDataSubgroup!.subgroups?.length).toBe(8);

    const expectedSubgroups = [
      "overall-data-sg-driver-team",
      "overall-data-sg-overall-analysis",
      "overall-data-sg-overall-gaps",
      "overall-data-sg-overall-lap-times",
      "overall-data-sg-overall-pacing",
      "overall-data-sg-overall-standings",
      "overall-data-sg-predictions",
      "overall-data-sg-media-custom",
    ];
    expect(overallDataSubgroup!.subgroups?.map((sg) => sg.id)).toEqual(
      expectedSubgroups,
    );

    const pacingSg = overallDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "overall-data-sg-overall-pacing",
    );
    expect(pacingSg).toBeDefined();
    const pacingTypes = pacingSg!.widgets.map((w) => w.type);
    expect(pacingTypes).toContain("lane-col:overallGhostPacing");
    expect(pacingTypes).toContain("lane-col:overallGhostPacingPB");
    expect(pacingTypes).toContain("lane-col:overallGhostPacingPersonalAvg");
    expect(pacingTypes).toContain("lane-col:overallGhostPacingPersonalMedian");
    expect(pacingTypes).toContain("lane-col:overallGhostPacingLeaderBest");
    expect(pacingTypes).toContain("lane-col:overallGhostPacingLeaderAvg");
    expect(pacingTypes).toContain("lane-col:overallGhostPacingLeaderMedian");

    const analysisSg = overallDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "overall-data-sg-overall-analysis",
    );
    expect(analysisSg).toBeDefined();
    const widgetTypes = analysisSg!.widgets.map((w) => w.type);
    expect(widgetTypes).toContain("lane-col:overallAverageTop5");
    expect(widgetTypes).toContain("lane-col:overallAverageTop10");
    expect(widgetTypes).toContain("lane-col:overallAverageTop15");
    expect(widgetTypes).toContain("lane-col:overallTop2Consecutive");
    expect(widgetTypes).toContain("lane-col:overallTop3Consecutive");
    expect(widgetTypes).not.toContain("lane-col:averageScore");

    const overallStandingsSg = overallDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "overall-data-sg-overall-standings",
    );
    expect(overallStandingsSg).toBeDefined();
    expect(
      overallStandingsSg!.widgets.find(
        (w) => w.type === "lane-col:overallTrackCalls",
      ),
    ).toBeDefined();
  });

  it("should include custom image sets in media-custom subgroup of Heat Data", () => {
    const used = new Set<string>();
    const customWidgets: CustomWidgetDefinition[] = [];
    const availableColumns = [
      { key: "driver.nickname", label: "RD_COL_NICKNAME" },
      { key: "imageset_custom_gauge", label: "Custom Gauge Asset" },
    ];

    const groups = ToolboxGroupHelper.buildToolboxGroups(
      used,
      customWidgets,
      "",
      new Map(),
      new Map(),
      undefined,
      availableColumns,
    );

    const rcGroup = groups.find(
      (g) => g.id === ToolboxGroupHelper.RC_AI_GROUP_ID,
    );
    const heatDataSubgroup = rcGroup!.subgroups.find(
      (sg) => sg.id === ToolboxGroupHelper.HEAT_DATA_GROUP_ID,
    );
    expect(heatDataSubgroup).toBeDefined();

    const mediaCustomSg = heatDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-media-custom",
    );
    expect(mediaCustomSg).toBeDefined();
    expect(
      mediaCustomSg!.widgets.some(
        (w) => w.type === "lane-col:imageset_custom_gauge",
      ),
    ).toBeTrue();
  });

  it("should place fuel gauge only in telemetry subgroup and exclude from media-custom in Heat Data", () => {
    const groups = ToolboxGroupHelper.buildToolboxGroups(new Set(), []);
    const rcGroup = groups.find(
      (g) => g.id === ToolboxGroupHelper.RC_AI_GROUP_ID,
    );
    const heatDataSubgroup = rcGroup!.subgroups.find(
      (sg) => sg.id === ToolboxGroupHelper.HEAT_DATA_GROUP_ID,
    );
    expect(heatDataSubgroup).toBeDefined();

    const telemetrySg = heatDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-telemetry",
    );
    expect(telemetrySg).toBeDefined();
    expect(
      telemetrySg!.widgets.some(
        (w) => w.type === "lane-col:imageset_fuel-gauge-builtin",
      ),
    ).toBeTrue();

    const mediaCustomSg = heatDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "heat-data-sg-media-custom",
    );
    expect(mediaCustomSg).toBeDefined();
    expect(
      mediaCustomSg!.widgets.some(
        (w) => w.type === "lane-col:imageset_fuel-gauge-builtin",
      ),
    ).toBeFalse();
  });

  it("should exclude fuel gauge from media-custom subgroup of Overall Race Data", () => {
    const groups = ToolboxGroupHelper.buildToolboxGroups(new Set(), []);
    const rcGroup = groups.find(
      (g) => g.id === ToolboxGroupHelper.RC_AI_GROUP_ID,
    );
    const overallDataSubgroup = rcGroup!.subgroups.find(
      (sg) => sg.id === ToolboxGroupHelper.OVERALL_DATA_GROUP_ID,
    );
    expect(overallDataSubgroup).toBeDefined();

    const mediaCustomSg = overallDataSubgroup!.subgroups?.find(
      (sg) => sg.id === "overall-data-sg-media-custom",
    );
    expect(mediaCustomSg).toBeDefined();
    expect(
      mediaCustomSg!.widgets.some(
        (w) => w.type === "lane-col:imageset_fuel-gauge-builtin",
      ),
    ).toBeFalse();
  });

  it("should expand Heat Data subgroup when legacy lane-columns id is saved in expanded states", () => {
    const subgroupStates = new Map<string, boolean>([["lane-columns", true]]);
    const groups = ToolboxGroupHelper.buildToolboxGroups(
      new Set(),
      [],
      "",
      new Map(),
      subgroupStates,
    );
    const rcGroup = groups.find(
      (g) => g.id === ToolboxGroupHelper.RC_AI_GROUP_ID,
    );
    const heatDataSubgroup = rcGroup!.subgroups.find(
      (sg) => sg.id === ToolboxGroupHelper.HEAT_DATA_GROUP_ID,
    );
    expect(heatDataSubgroup?.expanded).toBeTrue();
  });

  it("should maintain LANE_COLUMNS_GROUP_ID and buildLaneColumnsGroup backwards compatibility", () => {
    expect(ToolboxGroupHelper.LANE_COLUMNS_GROUP_ID).toBe(
      ToolboxGroupHelper.HEAT_DATA_GROUP_ID,
    );
    const legacyGroup = ToolboxGroupHelper.buildLaneColumnsGroup(
      "",
      new Map(),
      new Map(),
    );
    expect(legacyGroup).toBeDefined();
    expect(legacyGroup!.id).toBe(ToolboxGroupHelper.HEAT_DATA_GROUP_ID);
    expect(legacyGroup!.nameKey).toBe("UE_TOOLBOX_GROUP_HEAT_DATA");
  });
});
