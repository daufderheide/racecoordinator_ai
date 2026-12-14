import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
} from "@angular/cdk/drag-drop";
import { CommonModule } from "@angular/common";
import {
  Component,
  effect,
  inject,
  input,
  OnInit,
  output,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  getDefaultLastLapComparison,
  isLastLapTimeIndicatorProperty,
  LAST_LAP_COMPARISON_OPTIONS,
} from "@app/components/raceday/components/raceday-lane-column/raceday-last-lap-indicator.helper";
import { RacedayLayoutUtils } from "@app/components/raceday/utils/raceday-layout.utils";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { WidgetBorderInspectorComponent } from "@app/components/ui-editor/widget-inspector-fields/widget-border-inspector/widget-border-inspector.component";
import { CustomUI } from "@app/models/custom-ui";
import {
  HighlightLapStyle,
  LastLapArrowDirection,
  LastLapComparisonType,
  Settings,
} from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { FontService } from "@app/services/font.service";
import { TranslationService } from "@app/services/translation.service";
import {
  formatTimerDisplay,
  TimerDisplayFormat,
  TimerSubsecondMode,
} from "@app/utils/timer-format.utils";

import {
  LaneViewColumnGroup,
  LaneViewColumnGroupHelper,
} from "./lane-view-column-group.helper";

@Component({
  standalone: true,
  selector: "app-lane-view-inspector",
  templateUrl: "./lane-view-inspector.component.html",
  styleUrls: ["../../ui-editor.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    DragDropModule,
    CustomSelectComponent,
    CustomOptionComponent,
    WidgetBorderInspectorComponent,
  ],
})
export class LaneViewInspectorComponent implements OnInit {
  settings = input.required<any>();
  widget = input<any>();
  globalSettings = input<Settings>();
  customUi = input<CustomUI>();
  availableColumns = input<{ key: string; label: string }[]>([]);
  isPracticeMode = input<boolean>(false);
  disableFontSizes = input<boolean>(false);
  /** Only the column manager (used inside the redesigned panel's Columns folder). */
  columnsOnly = input<boolean>(false);
  change = output<void>();
  fontService = inject(FontService);
  private translationService = inject(TranslationService);

  columnSearchTerm = "";
  columnGroupExpandedStates = new Map<string, boolean>();
  columnTimeOptionsExpanded = new Set<string>();
  columnLastLapOptionsExpanded = new Set<string>();
  readonly lastLapComparisonOptions = LAST_LAP_COMPARISON_OPTIONS;
  private hasLoadedExpandedStates = false;

  constructor() {
    effect(() => {
      const s = this.settings();
      const w = this.widget?.();
      if (s || w) {
        this.loadExpandedStatesFromSettings();
      }
    });
  }

  ngOnInit(): void {
    this.loadExpandedStatesFromSettings();
  }

  loadExpandedStatesFromSettings(): void {
    let s: any = null;
    try {
      s = this.settings() || this.widget?.()?.customSettings;
    } catch {
      s = null;
    }
    if (!s) return;
    this.columnGroupExpandedStates.clear();
    this.hasLoadedExpandedStates = true;

    const collapsed = s.collapsedColumnGroups || s.columnGroupCollapsedStates;
    if (Array.isArray(collapsed)) {
      for (const groupId of collapsed) {
        this.columnGroupExpandedStates.set(groupId, false);
      }
    } else if (collapsed && typeof collapsed === "object") {
      for (const [groupId, isCollapsed] of Object.entries(collapsed)) {
        this.columnGroupExpandedStates.set(groupId, !isCollapsed);
      }
    }

    if (
      s.columnGroupExpandedStates &&
      typeof s.columnGroupExpandedStates === "object"
    ) {
      for (const [groupId, isExpanded] of Object.entries(
        s.columnGroupExpandedStates,
      )) {
        this.columnGroupExpandedStates.set(groupId, !!isExpanded);
      }
    }
  }

  ensureExpandedStatesLoaded(): void {
    if (!this.hasLoadedExpandedStates) {
      this.loadExpandedStatesFromSettings();
    }
  }

  getColumnGroups(): LaneViewColumnGroup[] {
    this.ensureExpandedStatesLoaded();
    return LaneViewColumnGroupHelper.buildColumnGroups(
      this.unusedColumns,
      this.columnSearchTerm,
      this.columnGroupExpandedStates,
      (key) => this.translationService.translate(key) || key,
    );
  }

  toggleColumnGroup(groupId: string): void {
    this.ensureExpandedStatesLoaded();
    const current = this.columnGroupExpandedStates.has(groupId)
      ? this.columnGroupExpandedStates.get(groupId)!
      : this.getDefaultGroupExpanded(groupId);
    const newExpanded = !current;
    this.columnGroupExpandedStates.set(groupId, newExpanded);
    this.saveExpandedStatesToSettings();
  }

  private getDefaultGroupExpanded(groupId: string): boolean {
    if (
      groupId === LaneViewColumnGroupHelper.HEAT_DATA_GROUP_ID ||
      groupId === LaneViewColumnGroupHelper.OVERALL_DATA_GROUP_ID
    ) {
      return true;
    }
    return false;
  }

  private saveExpandedStatesToSettings(): void {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    if (s) {
      if (!s.collapsedColumnGroups) {
        s.collapsedColumnGroups = {};
      }
      if (Array.isArray(s.collapsedColumnGroups)) {
        const set = new Set<string>(s.collapsedColumnGroups);
        for (const [
          groupId,
          isExpanded,
        ] of this.columnGroupExpandedStates.entries()) {
          if (!isExpanded) {
            set.add(groupId);
          } else {
            set.delete(groupId);
          }
        }
        s.collapsedColumnGroups = Array.from(set);
      } else {
        for (const [
          groupId,
          isExpanded,
        ] of this.columnGroupExpandedStates.entries()) {
          s.collapsedColumnGroups[groupId] = !isExpanded;
        }
      }
    }
    const widget = this.widget?.();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (s?.collapsedColumnGroups) {
        widget.customSettings.collapsedColumnGroups = s.collapsedColumnGroups;
      }
    }
    this.change.emit();
  }

  clearColumnSearch(): void {
    this.columnSearchTerm = "";
  }

  get sortByStandings(): boolean {
    return this.settings()?.sortByStandings ?? true;
  }

  set sortByStandings(value: boolean) {
    if (this.settings()) {
      this.settings().sortByStandings = value;
      this.onSettingsChange();
    }
  }

  get highlightRowOnLap(): boolean {
    if (this.settings()?.highlightLapStyle !== undefined) {
      return this.settings().highlightLapStyle !== "none";
    }
    return this.settings()?.highlightRowOnLap ?? true;
  }

  set highlightRowOnLap(value: boolean) {
    if (this.settings()) {
      this.settings().highlightRowOnLap = value;
      this.settings().highlightLapStyle = value
        ? this.settings().highlightLapStyle &&
          this.settings().highlightLapStyle !== "none"
          ? this.settings().highlightLapStyle
          : "shimmer"
        : "none";
      this.onSettingsChange();
    }
  }

  get highlightLapStyle(): HighlightLapStyle {
    if (this.settings()?.highlightLapStyle !== undefined) {
      return this.settings().highlightLapStyle;
    }
    return this.settings()?.highlightRowOnLap === false ? "none" : "classic";
  }

  set highlightLapStyle(value: HighlightLapStyle) {
    if (this.settings()) {
      this.settings().highlightLapStyle = value;
      this.settings().highlightRowOnLap = value !== "none";
      this.onSettingsChange();
    }
  }

  onSettingsChange() {
    this.change.emit();
  }

  onColorChange(field: string, event: Event) {
    const value = (event.target as HTMLInputElement).value;
    if (this.settings()) {
      this.settings()[field] = value;
      this.change.emit();
    }
  }

  resetColor(field: string) {
    if (this.settings()) {
      this.settings()[field] = "";
      this.change.emit();
    }
  }

  get currentColumns(): string[] {
    const ui = this.customUi();
    if (ui && ui.columnsJson) {
      try {
        const parsed = JSON.parse(ui.columnsJson);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    const global = this.globalSettings();
    if (!global) return [];
    return this.isPracticeMode()
      ? global.practiceRacedayColumns || []
      : global.racedayColumns || [];
  }

  get unusedColumns(): { key: string; label: string }[] {
    const current = this.currentColumns;
    return this.availableColumns().filter(
      (c) =>
        c.key === "gap" ||
        c.key === "overallGap" ||
        !current.some(
          (colKey) => colKey === c.key || colKey.split("_").includes(c.key),
        ),
    );
  }

  getColumnLabel(key: string): string {
    if (
      key === "imageset_fuel-gauge-builtin" ||
      key === "imageset_default_fuel-gauge-builtin" ||
      key === "imageset_default_fuel_gauge" ||
      key === "fuel-gauge-builtin" ||
      key === "default_fuel_gauge" ||
      key.toLowerCase() === "default fuel gauge" ||
      key.toLowerCase() === "default fuel guage"
    ) {
      return "RD_COL_FUEL_GAUGE";
    }
    const pacingMap: Record<string, string> = {
      ghostPacing: "RD_COL_GHOST_PACING_LANE_RECORD",
      ghostPacingPB: "RD_COL_GHOST_PACING_PERSONAL_BEST",
      ghostPacingPersonalAvg: "RD_COL_GHOST_PACING_PERSONAL_AVG",
      ghostPacingPersonalMedian: "RD_COL_GHOST_PACING_PERSONAL_MEDIAN",
      ghostPacingLeaderAvg: "RD_COL_GHOST_PACING_LEADER_AVG",
      ghostPacingLeaderMedian: "RD_COL_GHOST_PACING_LEADER_MEDIAN",
      ghostPacingLeaderBest: "RD_COL_GHOST_PACING_LEADER_BEST",
      overallGhostPacing: "RD_COL_OVERALL_GHOST_PACING_RECORD",
      overallGhostPacingPB: "RD_COL_OVERALL_GHOST_PACING_PERSONAL_BEST",
      overallGhostPacingPersonalAvg: "RD_COL_OVERALL_GHOST_PACING_PERSONAL_AVG",
      overallGhostPacingPersonalMedian:
        "RD_COL_OVERALL_GHOST_PACING_PERSONAL_MEDIAN",
      overallGhostPacingLeaderAvg: "RD_COL_OVERALL_GHOST_PACING_LEADER_AVG",
      overallGhostPacingLeaderMedian:
        "RD_COL_OVERALL_GHOST_PACING_LEADER_MEDIAN",
      overallGhostPacingLeaderBest: "RD_COL_OVERALL_GHOST_PACING_LEADER_BEST",
    };
    if (pacingMap[key]) {
      return pacingMap[key];
    }
    const col = this.availableColumns().find((c) => c.key === key);
    if (col) {
      if (
        col.label?.toLowerCase() === "default fuel gauge" ||
        col.label?.toLowerCase() === "default fuel guage"
      ) {
        return "RD_COL_FUEL_GAUGE";
      }
      return col.label;
    }
    return key;
  }

  drop(event: CdkDragDrop<string[]>) {
    const columns = [...this.currentColumns];
    moveItemInArray(columns, event.previousIndex, event.currentIndex);
    this.updateColumns(columns);
  }

  deleteColumn(colKey: string) {
    const columns = this.currentColumns.filter((c) => c !== colKey);
    this.updateColumns(columns);
    const global = this.globalSettings();
    if (global) {
      if (this.isPracticeMode()) {
        if (global.practiceColumnWidths) {
          delete global.practiceColumnWidths[colKey];
        }
      } else {
        if (global.columnWidths) {
          delete global.columnWidths[colKey];
        }
      }
    }
    if (this.widget()?.customSettings?.["columnWidths"]) {
      delete this.widget().customSettings["columnWidths"][colKey];
    }
    if (this.widget()?.customSettings?.["columnLabels"]) {
      delete this.widget().customSettings["columnLabels"][colKey];
    }
    if (this.widget()?.customSettings?.["columnDecimals"]) {
      delete this.widget().customSettings["columnDecimals"][colKey];
    }
    if (this.settings()?.columnDecimals) {
      delete this.settings().columnDecimals[colKey];
    }
    if (this.widget()?.customSettings?.["columnTimeDisplayFormat"]) {
      delete this.widget().customSettings["columnTimeDisplayFormat"][colKey];
    }
    if (this.settings()?.columnTimeDisplayFormat) {
      delete this.settings().columnTimeDisplayFormat[colKey];
    }
    if (this.widget()?.customSettings?.["columnTimeSubsecondMode"]) {
      delete this.widget().customSettings["columnTimeSubsecondMode"][colKey];
    }
    if (this.settings()?.columnTimeSubsecondMode) {
      delete this.settings().columnTimeSubsecondMode[colKey];
    }
    if (this.widget()?.customSettings?.["columnTimeSubsecondThreshold"]) {
      delete this.widget().customSettings["columnTimeSubsecondThreshold"][
        colKey
      ];
    }
    if (this.settings()?.columnTimeSubsecondThreshold) {
      delete this.settings().columnTimeSubsecondThreshold[colKey];
    }
    if (this.widget()?.customSettings?.["columnTimeSubsecondDecimals"]) {
      delete this.widget().customSettings["columnTimeSubsecondDecimals"][
        colKey
      ];
    }
    if (this.settings()?.columnTimeSubsecondDecimals) {
      delete this.settings().columnTimeSubsecondDecimals[colKey];
    }
    this.columnTimeOptionsExpanded.delete(colKey);
    this.columnLastLapOptionsExpanded.delete(colKey);
    for (const mapKey of [
      "columnLastLapComparison",
      "columnLastLapCustomTime",
      "columnLastLapArrowDirection",
    ]) {
      if (this.widget()?.customSettings?.[mapKey]) {
        delete this.widget().customSettings[mapKey][colKey];
      }
      if (this.settings()?.[mapKey]) {
        delete this.settings()[mapKey][colKey];
      }
    }
    const ui = this.customUi();
    if (ui && ui.columnWidthsJson) {
      try {
        const widths = JSON.parse(ui.columnWidthsJson);
        if (widths && widths[colKey] !== undefined) {
          delete widths[colKey];
          ui.columnWidthsJson = JSON.stringify(widths);
        }
      } catch (e) {}
    }
  }

  private updateColumns(columns: string[]) {
    const ui = this.customUi();
    if (ui) {
      ui.columnsJson = JSON.stringify(columns);
    }
    const global = this.globalSettings();
    if (global) {
      if (this.isPracticeMode()) {
        global.practiceRacedayColumns = columns;
      } else {
        global.racedayColumns = columns;
      }
    }
    this.change.emit();
  }

  getColumnWidth(colKey: string): number {
    const widgetWidths = this.widget()?.customSettings?.["columnWidths"];
    if (
      widgetWidths &&
      widgetWidths[colKey] !== undefined &&
      widgetWidths[colKey] !== null
    ) {
      return Number(widgetWidths[colKey]);
    }
    const ui = this.customUi();
    if (ui && ui.columnWidthsJson) {
      try {
        const widthsMap = JSON.parse(ui.columnWidthsJson);
        if (
          widthsMap &&
          widthsMap[colKey] !== undefined &&
          widthsMap[colKey] !== null
        ) {
          return Number(widthsMap[colKey]);
        }
      } catch (e) {}
    }
    const global = this.globalSettings();
    const widthsMap = this.isPracticeMode()
      ? global?.practiceColumnWidths
      : global?.columnWidths;
    if (
      widthsMap &&
      widthsMap[colKey] !== undefined &&
      widthsMap[colKey] !== null
    ) {
      return Number(widthsMap[colKey]);
    }
    return RacedayLayoutUtils.getDefaultColumnWidth(colKey, undefined, {
      isPractice: this.isPracticeMode(),
      isVertical: this.settings()?.isVertical ?? false,
    });
  }

  setColumnWidth(colKey: string, width: any) {
    const parsed =
      width === "" ||
      width === null ||
      width === undefined ||
      isNaN(Number(width))
        ? 0
        : Math.max(0, Math.round(Number(width)));
    const ui = this.customUi();
    if (ui) {
      let widthsMap: any = {};
      if (ui.columnWidthsJson) {
        try {
          widthsMap = JSON.parse(ui.columnWidthsJson) || {};
        } catch (e) {}
      }
      widthsMap[colKey] = parsed;
      ui.columnWidthsJson = JSON.stringify(widthsMap);
    }
    const global = this.globalSettings();
    if (global) {
      if (this.isPracticeMode()) {
        if (!global.practiceColumnWidths) global.practiceColumnWidths = {};
        global.practiceColumnWidths[colKey] = parsed;
      } else {
        if (!global.columnWidths) global.columnWidths = {};
        global.columnWidths[colKey] = parsed;
      }
    }
    const widget = this.widget();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (!widget.customSettings["columnWidths"]) {
        widget.customSettings["columnWidths"] = {};
      }
      widget.customSettings["columnWidths"][colKey] = parsed;
    }
    this.change.emit();
  }

  onDragStart(event: DragEvent, col: { key: string; label: string }) {
    if (event.dataTransfer) {
      event.dataTransfer.setData(
        "application/json",
        JSON.stringify({
          type: "new-column",
          key: col.key,
          label: col.label,
        }),
      );
      event.dataTransfer.effectAllowed = "copy";
    }
  }

  getCustomLabel(colKey: string): string {
    const labels = this.widget()?.customSettings?.["columnLabels"];
    if (labels && labels[colKey] !== undefined) {
      return labels[colKey];
    }
    return this.translationService.translate(this.getColumnLabel(colKey));
  }

  setCustomLabel(colKey: string, label: string) {
    const widget = this.widget();
    if (!widget) return;
    if (!widget.customSettings) widget.customSettings = {};
    if (!widget.customSettings["columnLabels"])
      widget.customSettings["columnLabels"] = {};
    widget.customSettings["columnLabels"][colKey] = label;
    this.change.emit();
  }

  getPrimaryProperty(colKey: string): string {
    const ui = this.customUi();
    if (ui && ui.columnLayoutsJson) {
      try {
        const layouts = JSON.parse(ui.columnLayoutsJson);
        if (layouts && layouts[colKey]) {
          const layout = layouts[colKey];
          return layout["center-center"] || layout["centerCenter"] || colKey;
        }
      } catch (e) {}
    }
    const global = this.globalSettings();
    const layouts = this.isPracticeMode()
      ? global?.practiceColumnLayouts
      : global?.columnLayouts;
    if (layouts && layouts[colKey]) {
      const layout = layouts[colKey] as any;
      return layout["center-center"] || layout["centerCenter"] || colKey;
    }
    return colKey;
  }

  isLapOrTimeColumn(colKey: string): boolean {
    const prop = this.getPrimaryProperty(colKey);
    return (
      RacedayLayoutUtils.isLapOrTimeColumnKey(prop) ||
      RacedayLayoutUtils.isLapOrTimeColumnKey(colKey)
    );
  }

  isTimeColumn(colKey: string): boolean {
    const prop = this.getPrimaryProperty(colKey);
    return (
      RacedayLayoutUtils.isTimeColumnKey(prop) ||
      RacedayLayoutUtils.isTimeColumnKey(colKey)
    );
  }

  isLapColumn(colKey: string): boolean {
    const prop = this.getPrimaryProperty(colKey);
    return (
      RacedayLayoutUtils.isLapColumnKey(prop) ||
      RacedayLayoutUtils.isLapColumnKey(colKey)
    );
  }

  getColumnDecimalPlaces(colKey: string): number {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    const widgetDecimals = s?.columnDecimals || s?.columnDecimalPlaces;
    if (
      widgetDecimals &&
      widgetDecimals[colKey] !== undefined &&
      widgetDecimals[colKey] !== null &&
      widgetDecimals[colKey] !== ""
    ) {
      return Math.min(3, Math.max(0, Number(widgetDecimals[colKey])));
    }
    if (this.isLapColumn(colKey)) {
      return s?.lapDecimalPlaces !== undefined
        ? Math.min(3, Math.max(0, Number(s.lapDecimalPlaces)))
        : 2;
    }
    return s?.timeDecimalPlaces !== undefined
      ? Math.min(3, Math.max(0, Number(s.timeDecimalPlaces)))
      : 3;
  }

  setColumnDecimalPlaces(colKey: string, decimals: any): void {
    const val = Math.min(3, Math.max(0, Number(decimals)));
    const s = this.settings?.() || this.widget?.()?.customSettings;
    if (s) {
      if (!s.columnDecimals) {
        s.columnDecimals = {};
      }
      s.columnDecimals[colKey] = val;
    }
    const widget = this.widget?.();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (!widget.customSettings.columnDecimals) {
        widget.customSettings.columnDecimals = {};
      }
      widget.customSettings.columnDecimals[colKey] = val;
    }
    this.change.emit();
  }

  isColumnTimeOptionsExpanded(colKey: string): boolean {
    return this.columnTimeOptionsExpanded.has(colKey);
  }

  toggleColumnTimeOptions(colKey: string): void {
    if (this.columnTimeOptionsExpanded.has(colKey)) {
      this.columnTimeOptionsExpanded.delete(colKey);
      this.columnLastLapOptionsExpanded.delete(colKey);
      for (const mapKey of [
        "columnLastLapComparison",
        "columnLastLapCustomTime",
        "columnLastLapArrowDirection",
      ]) {
        if (this.widget()?.customSettings?.[mapKey]) {
          delete this.widget().customSettings[mapKey][colKey];
        }
        if (this.settings()?.[mapKey]) {
          delete this.settings()[mapKey][colKey];
        }
      }
    } else {
      this.columnTimeOptionsExpanded.add(colKey);
    }
  }

  isTotalTimeColumn(colKey: string): boolean {
    const prop = this.getPrimaryProperty(colKey);
    return (
      RacedayLayoutUtils.isTotalTimeColumnKey(prop) ||
      RacedayLayoutUtils.isTotalTimeColumnKey(colKey)
    );
  }

  getColumnTimeDisplayFormat(colKey: string): TimerDisplayFormat {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    return s?.columnTimeDisplayFormat?.[colKey] || "dynamic";
  }

  setColumnTimeDisplayFormat(colKey: string, format: TimerDisplayFormat): void {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    if (s) {
      if (!s.columnTimeDisplayFormat) {
        s.columnTimeDisplayFormat = {};
      }
      s.columnTimeDisplayFormat[colKey] = format;
    }
    const widget = this.widget?.();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (!widget.customSettings.columnTimeDisplayFormat) {
        widget.customSettings.columnTimeDisplayFormat = {};
      }
      widget.customSettings.columnTimeDisplayFormat[colKey] = format;
    }
    this.change.emit();
  }

  getColumnTimeSubsecondMode(colKey: string): TimerSubsecondMode {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    return s?.columnTimeSubsecondMode?.[colKey] || "never";
  }

  setColumnTimeSubsecondMode(colKey: string, mode: TimerSubsecondMode): void {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    if (s) {
      if (!s.columnTimeSubsecondMode) {
        s.columnTimeSubsecondMode = {};
      }
      s.columnTimeSubsecondMode[colKey] = mode;
    }
    const widget = this.widget?.();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (!widget.customSettings.columnTimeSubsecondMode) {
        widget.customSettings.columnTimeSubsecondMode = {};
      }
      widget.customSettings.columnTimeSubsecondMode[colKey] = mode;
    }
    this.change.emit();
  }

  getColumnTimeSubsecondThreshold(colKey: string): number {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    return s?.columnTimeSubsecondThreshold?.[colKey] ?? 10;
  }

  setColumnTimeSubsecondThreshold(colKey: string, threshold: any): void {
    const val = Math.max(0, Number(threshold));
    const s = this.settings?.() || this.widget?.()?.customSettings;
    if (s) {
      if (!s.columnTimeSubsecondThreshold) {
        s.columnTimeSubsecondThreshold = {};
      }
      s.columnTimeSubsecondThreshold[colKey] = val;
    }
    const widget = this.widget?.();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (!widget.customSettings.columnTimeSubsecondThreshold) {
        widget.customSettings.columnTimeSubsecondThreshold = {};
      }
      widget.customSettings.columnTimeSubsecondThreshold[colKey] = val;
    }
    this.change.emit();
  }

  getColumnTimeSubsecondDecimals(colKey: string): number {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    return s?.columnTimeSubsecondDecimals?.[colKey] ?? 2;
  }

  setColumnTimeSubsecondDecimals(colKey: string, decimals: any): void {
    const val = Math.min(3, Math.max(0, Number(decimals)));
    const s = this.settings?.() || this.widget?.()?.customSettings;
    if (s) {
      if (!s.columnTimeSubsecondDecimals) {
        s.columnTimeSubsecondDecimals = {};
      }
      s.columnTimeSubsecondDecimals[colKey] = val;
    }
    const widget = this.widget?.();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (!widget.customSettings.columnTimeSubsecondDecimals) {
        widget.customSettings.columnTimeSubsecondDecimals = {};
      }
      widget.customSettings.columnTimeSubsecondDecimals[colKey] = val;
    }
    this.change.emit();
  }

  getColumnPreview(colKey: string, seconds: number): string {
    return formatTimerDisplay(seconds, {
      format: this.getColumnTimeDisplayFormat(colKey),
      subsecondMode: this.getColumnTimeSubsecondMode(colKey),
      subsecondThreshold: this.getColumnTimeSubsecondThreshold(colKey),
      subsecondDecimals: this.getColumnTimeSubsecondDecimals(colKey),
    });
  }

  isLastLapIndicatorColumn(colKey: string): boolean {
    const prop = this.getPrimaryProperty(colKey);
    return (
      isLastLapTimeIndicatorProperty(prop) ||
      isLastLapTimeIndicatorProperty(colKey)
    );
  }

  isColumnLastLapOptionsExpanded(colKey: string): boolean {
    return this.columnLastLapOptionsExpanded.has(colKey);
  }

  toggleColumnLastLapOptions(colKey: string): void {
    if (this.columnLastLapOptionsExpanded.has(colKey)) {
      this.columnLastLapOptionsExpanded.delete(colKey);
    } else {
      this.columnLastLapOptionsExpanded.add(colKey);
    }
  }

  getColumnLastLapComparison(colKey: string): LastLapComparisonType {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    return (
      s?.columnLastLapComparison?.[colKey] ||
      getDefaultLastLapComparison(colKey)
    );
  }

  setColumnLastLapComparison(colKey: string, val: LastLapComparisonType): void {
    this.setColumnMapSetting("columnLastLapComparison", colKey, val);
  }

  getColumnLastLapCustomTime(colKey: string): number {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    const val = s?.columnLastLapCustomTime?.[colKey];
    return Number(val) > 0 ? Number(val) : 0;
  }

  setColumnLastLapCustomTime(colKey: string, val: number): void {
    this.setColumnMapSetting(
      "columnLastLapCustomTime",
      colKey,
      Math.max(0, Number(val) || 0),
    );
  }

  getColumnLastLapArrowDirection(colKey: string): LastLapArrowDirection {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    return s?.columnLastLapArrowDirection?.[colKey] === "down_better"
      ? "down_better"
      : "up_better";
  }

  setColumnLastLapArrowDirection(
    colKey: string,
    val: LastLapArrowDirection,
  ): void {
    this.setColumnMapSetting("columnLastLapArrowDirection", colKey, val);
  }

  private setColumnMapSetting(mapKey: string, colKey: string, val: any): void {
    const s = this.settings?.() || this.widget?.()?.customSettings;
    if (s) {
      if (!s[mapKey]) {
        s[mapKey] = {};
      }
      s[mapKey][colKey] = val;
    }
    const widget = this.widget?.();
    if (widget) {
      if (!widget.customSettings) widget.customSettings = {};
      if (!widget.customSettings[mapKey]) {
        widget.customSettings[mapKey] = {};
      }
      widget.customSettings[mapKey][colKey] = val;
    }
    this.change.emit();
  }
}
