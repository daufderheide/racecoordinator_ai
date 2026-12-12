import { MAX_WIDGET_FONT_SIZE } from "@app/components/ui-editor/ui-editor-constants";
import { HighlightLapStyle } from "@app/models/settings";

export class LaneColumnGridHelper {
  public static getGridHeaderPlacement(
    currentSettings: any,
  ): "top" | "individual" | "none" | "left" {
    return currentSettings["headerPlacement"] || "individual";
  }

  public static getGridHeaderHeight(currentSettings: any): number {
    return Number(currentSettings["headerHeight"]) || 36;
  }

  public static getGridHeaderFontFamily(currentSettings: any): string {
    return currentSettings["headerFontFamily"] || "";
  }

  public static setGridHeaderFontFamily(
    currentSettings: any,
    val: string,
    onHeaderStyleChange: () => void,
  ): void {
    currentSettings["headerFontFamily"] = val;
    onHeaderStyleChange();
  }

  public static getGridHeaderFontSize(currentSettings: any): number {
    return (
      Number(currentSettings["headerFontSize"]) ||
      (currentSettings["gridId"] ? 24 : 14)
    );
  }

  public static setGridHeaderFontSize(
    currentSettings: any,
    val: number,
    onHeaderStyleChange: () => void,
  ): void {
    const defaultVal = currentSettings["gridId"] ? 24 : 14;
    currentSettings["headerFontSize"] = Math.max(
      8,
      Math.min(MAX_WIDGET_FONT_SIZE, Number(val) || defaultVal),
    );
    onHeaderStyleChange();
  }

  public static getGridHeaderTextColor(currentSettings: any): string {
    return currentSettings["headerTextColor"] || "";
  }

  public static setGridHeaderTextColor(
    currentSettings: any,
    val: string,
    onHeaderStyleChange: () => void,
  ): void {
    currentSettings["headerTextColor"] = val;
    delete currentSettings["_reset_headerTextColor"];
    onHeaderStyleChange();
  }

  public static getGridHeaderBackgroundColor(currentSettings: any): string {
    return currentSettings["headerBackgroundColor"] || "";
  }

  public static setGridHeaderBackgroundColor(
    currentSettings: any,
    val: string,
    onHeaderStyleChange: () => void,
  ): void {
    currentSettings["headerBackgroundColor"] = val;
    delete currentSettings["_reset_headerBackgroundColor"];
    onHeaderStyleChange();
  }

  public static getGridHeaderAlignment(
    currentSettings: any,
  ): "start" | "center" | "end" {
    return currentSettings["headerAlignment"] || "center";
  }

  public static setGridHeaderAlignment(
    currentSettings: any,
    val: "start" | "center" | "end",
    onHeaderStyleChange: () => void,
  ): void {
    currentSettings["headerAlignment"] = val;
    onHeaderStyleChange();
  }

  public static getGridLabelPosition(
    currentSettings: any,
  ): "none" | "top" | "bottom" | "left" | "right" {
    return currentSettings["gridLabelPosition"] || "none";
  }

  public static setGridLabelPosition(
    currentSettings: any,
    pos: "none" | "top" | "bottom" | "left" | "right",
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelPosition"] = pos;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelText(currentSettings: any): string {
    return currentSettings["gridLabelText"] || "";
  }

  public static setGridLabelText(
    currentSettings: any,
    val: string,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelText"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelSize(currentSettings: any): number {
    return Number(currentSettings["gridLabelSize"]) || 40;
  }

  public static setGridLabelSize(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelSize"] = Math.max(
      16,
      Math.min(200, Number(val) || 40),
    );
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelFontFamily(currentSettings: any): string {
    return currentSettings["gridLabelFontFamily"] || "";
  }

  public static setGridLabelFontFamily(
    currentSettings: any,
    val: string,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelFontFamily"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelFontSize(currentSettings: any): number {
    return Number(currentSettings["gridLabelFontSize"]) || 18;
  }

  public static setGridLabelFontSize(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelFontSize"] = Math.max(
      8,
      Math.min(MAX_WIDGET_FONT_SIZE, Number(val) || 18),
    );
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelFontBold(currentSettings: any): boolean {
    return currentSettings["gridLabelFontBold"] !== false;
  }

  public static setGridLabelFontBold(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelFontBold"] = Boolean(val);
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelFontItalic(currentSettings: any): boolean {
    return Boolean(currentSettings["gridLabelFontItalic"]);
  }

  public static setGridLabelFontItalic(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelFontItalic"] = Boolean(val);
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelAlignment(
    currentSettings: any,
  ): "start" | "center" | "end" {
    return currentSettings["gridLabelAlignment"] || "center";
  }

  public static setGridLabelAlignment(
    currentSettings: any,
    val: "start" | "center" | "end",
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelAlignment"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelVerticalAlignment(
    currentSettings: any,
  ): "" | "top" | "center" | "bottom" {
    return currentSettings["gridLabelVerticalAlignment"] || "";
  }

  public static setGridLabelVerticalAlignment(
    currentSettings: any,
    val: "" | "top" | "center" | "bottom",
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelVerticalAlignment"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelHorizontalOffset(currentSettings: any): number {
    return Number(currentSettings["gridLabelHorizontalOffset"]) || 0;
  }

  public static setGridLabelHorizontalOffset(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelHorizontalOffset"] = Number(val) || 0;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelVerticalOffset(currentSettings: any): number {
    return Number(currentSettings["gridLabelVerticalOffset"]) || 0;
  }

  public static setGridLabelVerticalOffset(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelVerticalOffset"] = Number(val) || 0;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelLetterSpacing(currentSettings: any): number {
    return Number(currentSettings["gridLabelLetterSpacing"]) || 0;
  }

  public static setGridLabelLetterSpacing(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelLetterSpacing"] = Number(val) || 0;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelTextTransform(currentSettings: any): string {
    return currentSettings["gridLabelTextTransform"] || "";
  }

  public static setGridLabelTextTransform(
    currentSettings: any,
    val: string,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelTextTransform"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelTextColor(currentSettings: any): string {
    return currentSettings["gridLabelTextColor"] || "#ffffff";
  }

  public static setGridLabelTextColor(
    currentSettings: any,
    val: string,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelTextColor"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelBackgroundColor(currentSettings: any): string {
    return (
      currentSettings["gridLabelBackgroundColor"] || "rgba(15, 23, 42, 0.85)"
    );
  }

  public static setGridLabelBackgroundColor(
    currentSettings: any,
    val: string,
    onFieldChange: () => void,
  ): void {
    if (!val) {
      delete currentSettings["gridLabelBackgroundColor"];
    } else {
      currentSettings["gridLabelBackgroundColor"] = val;
    }
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelBackgroundOpacity(currentSettings: any): number {
    return currentSettings["gridLabelBackgroundOpacity"] != null
      ? Number(currentSettings["gridLabelBackgroundOpacity"])
      : 100;
  }

  public static setGridLabelBackgroundOpacity(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelBackgroundOpacity"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static resetGridLabelTextColor(
    currentSettings: any,
    onFieldChange: () => void,
  ): void {
    delete currentSettings["gridLabelTextColor"];
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static resetGridLabelBackgroundColor(
    currentSettings: any,
    onFieldChange: () => void,
  ): void {
    delete currentSettings["gridLabelBackgroundColor"];
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelShowBorder(currentSettings: any): boolean {
    return currentSettings["gridLabelShowBorder"] !== false;
  }

  public static setGridLabelShowBorder(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelShowBorder"] = Boolean(val);
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelBorderColor(currentSettings: any): string {
    return (
      currentSettings["gridLabelBorderColor"] ||
      currentSettings["gridLabelTextColor"] ||
      "#ffffff"
    );
  }

  public static setGridLabelBorderColor(
    currentSettings: any,
    val: string,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelBorderColor"] = val;
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static resetGridLabelBorderColor(
    currentSettings: any,
    onFieldChange: () => void,
  ): void {
    delete currentSettings["gridLabelBorderColor"];
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelBorderWidth(currentSettings: any): number {
    return currentSettings["gridLabelBorderWidth"] != null
      ? Math.max(
          0,
          Math.min(10, Number(currentSettings["gridLabelBorderWidth"])),
        )
      : 1;
  }

  public static setGridLabelBorderWidth(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelBorderWidth"] = Math.max(
      0,
      Math.min(10, Number(val) || 0),
    );
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getGridLabelBorderRadius(currentSettings: any): number {
    return currentSettings["gridLabelBorderRadius"] != null
      ? Math.max(
          0,
          Math.min(32, Number(currentSettings["gridLabelBorderRadius"])),
        )
      : 4;
  }

  public static setGridLabelBorderRadius(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["gridLabelBorderRadius"] = Math.max(
      0,
      Math.min(32, Number(val) || 0),
    );
    currentSettings["_gridLabelChanged"] = true;
    onFieldChange();
  }

  public static getHighlightRowOnLap(currentSettings: any): boolean {
    if (currentSettings["highlightLapStyle"] !== undefined) {
      return currentSettings["highlightLapStyle"] !== "none";
    }
    return currentSettings["highlightRowOnLap"] !== false;
  }

  public static setHighlightRowOnLap(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["highlightRowOnLap"] = Boolean(val);
    currentSettings["highlightLapStyle"] = val
      ? currentSettings["highlightLapStyle"] &&
        currentSettings["highlightLapStyle"] !== "none"
        ? currentSettings["highlightLapStyle"]
        : "shimmer"
      : "none";
    currentSettings["_syncAction"] = "highlight";
    onFieldChange();
  }

  public static getHighlightLapStyle(currentSettings: any): HighlightLapStyle {
    if (currentSettings["highlightLapStyle"] !== undefined) {
      return currentSettings["highlightLapStyle"];
    }
    return currentSettings["highlightRowOnLap"] === false ? "none" : "classic";
  }

  public static setHighlightLapStyle(
    currentSettings: any,
    val: HighlightLapStyle,
    onFieldChange: () => void,
  ): void {
    currentSettings["highlightLapStyle"] = val;
    currentSettings["highlightRowOnLap"] = val !== "none";
    currentSettings["_syncAction"] = "highlight";
    onFieldChange();
  }

  public static getLinkColumns(currentSettings: any): boolean {
    return currentSettings["linkColumns"] !== false;
  }

  public static setLinkColumns(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["linkColumns"] = Boolean(val);
    currentSettings["_linkColumnsChanged"] = true;
    onFieldChange();
  }

  public static getMirrorRows(currentSettings: any): boolean {
    return currentSettings["mirrorRows"] !== false;
  }

  public static setMirrorRows(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["mirrorRows"] = Boolean(val);
    currentSettings["_mirrorRowsChanged"] = true;
    onFieldChange();
  }

  public static getGridType(currentSettings: any): "heat" | "overall" {
    if (currentSettings["gridType"] === "overall") return "overall";
    if (currentSettings["gridType"] === "heat") return "heat";
    return "heat";
  }

  public static setGridType(
    currentSettings: any,
    val: "heat" | "overall",
    onFieldChange: () => void,
  ): void {
    currentSettings["gridType"] = val;
    currentSettings["_gridTypeChanged"] = true;
    onFieldChange();
  }

  public static getHeatSource(currentSettings: any): "current" | "selected" {
    return currentSettings["heatSource"] === "selected"
      ? "selected"
      : "current";
  }

  public static setHeatSource(
    currentSettings: any,
    val: "current" | "selected",
    onFieldChange: () => void,
  ): void {
    currentSettings["heatSource"] = val;
    currentSettings["_heatSourceChanged"] = true;
    onFieldChange();
  }

  public static getRowClickAction(
    currentSettings: any,
  ): "none" | "driver-results" {
    return currentSettings["rowClickAction"] === "driver-results"
      ? "driver-results"
      : "none";
  }

  public static setRowClickAction(
    currentSettings: any,
    val: "none" | "driver-results",
    onFieldChange: () => void,
  ): void {
    currentSettings["rowClickAction"] = val;
    currentSettings["_rowClickActionChanged"] = true;
    onFieldChange();
  }

  public static getExpandToMatchLaneCount(currentSettings: any): boolean {
    return currentSettings["expandToMatchLaneCount"] === true;
  }

  public static setExpandToMatchLaneCount(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["expandToMatchLaneCount"] = Boolean(val);
    currentSettings["_expandToMatchLaneCountChanged"] = true;
    onFieldChange();
  }

  public static getExpandWithContent(currentSettings: any): boolean {
    return currentSettings["expandWithContent"] === true;
  }

  public static setExpandWithContent(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["expandWithContent"] = Boolean(val);
    currentSettings["_expandWithContentChanged"] = true;
    onFieldChange();
  }

  public static getCellLayout(currentSettings: any): "columns" | "template" {
    return currentSettings["cellLayout"] === "template"
      ? "template"
      : "columns";
  }

  public static setCellLayout(
    currentSettings: any,
    val: "columns" | "template",
    onFieldChange: () => void,
  ): void {
    currentSettings["cellLayout"] = val === "template" ? "template" : "columns";
    currentSettings["_cellLayoutChanged"] = true;
    onFieldChange();
  }

  public static getCollapsibleRows(currentSettings: any): boolean {
    return currentSettings["collapsibleRows"] === true;
  }

  public static setCollapsibleRows(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["collapsibleRows"] = Boolean(val);
    currentSettings["_collapsibleRowsChanged"] = true;
    onFieldChange();
  }

  public static getCollapsedRowHeight(currentSettings: any): number {
    const raw = Number(currentSettings["collapsedRowHeight"]);
    return Number.isFinite(raw) && raw >= 36 ? raw : 56;
  }

  public static setCollapsedRowHeight(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["collapsedRowHeight"] = Math.max(
      36,
      Math.round(Number(val) || 56),
    );
    currentSettings["_collapsedRowHeightChanged"] = true;
    onFieldChange();
  }

  public static getGridSortOrder(
    currentSettings: any,
  ): "lane" | "position" | "overallPosition" | "seed" {
    return currentSettings["bindingMode"] || "lane";
  }

  public static setGridSortOrder(
    currentSettings: any,
    val: "lane" | "position" | "overallPosition" | "seed",
    onFieldChange: () => void,
  ): void {
    if (!currentSettings["gridType"]) {
      currentSettings["gridType"] =
        val === "overallPosition"
          ? "overall"
          : this.getGridType(currentSettings);
    }
    currentSettings["bindingMode"] = val;
    currentSettings["_gridSortOrderChanged"] = true;
    onFieldChange();
  }

  public static getGridEmptyRowsMode(
    currentSettings: any,
  ): "remove" | "empty" | "blank" {
    if (currentSettings["emptyRowsMode"] === "empty") return "empty";
    if (currentSettings["emptyRowsMode"] === "blank") return "blank";
    if (currentSettings["emptyRowsMode"] === "remove") return "remove";
    const isOverallOrSeed =
      currentSettings["gridType"] === "overall" ||
      currentSettings["bindingMode"] === "overallPosition" ||
      currentSettings["bindingMode"] === "seed";
    return isOverallOrSeed ? "remove" : "empty";
  }

  public static setGridEmptyRowsMode(
    currentSettings: any,
    val: "remove" | "empty" | "blank",
    onFieldChange: () => void,
  ): void {
    currentSettings["emptyRowsMode"] = val;
    currentSettings["_gridEmptyRowsModeChanged"] = true;
    onFieldChange();
  }

  public static getSortByBindingMode(currentSettings: any): boolean {
    return currentSettings["sortByBindingMode"] !== false;
  }

  public static setSortByBindingMode(
    currentSettings: any,
    val: boolean,
    onFieldChange: () => void,
  ): void {
    currentSettings["sortByBindingMode"] = Boolean(val);
    currentSettings["_sortByBindingModeChanged"] = true;
    onFieldChange();
  }

  public static getGridTotalLanes(
    currentSettings: any,
    defaultLanes?: number,
  ): number {
    return Math.max(
      1,
      Math.min(
        32,
        Number(currentSettings["gridTotalLanes"]) || defaultLanes || 4,
      ),
    );
  }

  public static setGridTotalLanes(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    const count = Math.max(1, Math.min(32, Math.round(Number(val) || 1)));
    currentSettings["gridTotalLanes"] = count;
    currentSettings["_gridTotalLanesChanged"] = true;
    onFieldChange();
  }

  public static getStartRowOffset(currentSettings: any): number {
    return Math.max(
      1,
      Math.round(Number(currentSettings["startRowOffset"]) || 1),
    );
  }

  public static setStartRowOffset(
    currentSettings: any,
    val: number,
    onFieldChange: () => void,
  ): void {
    const offset = Math.max(1, Math.round(Number(val) || 1));
    currentSettings["startRowOffset"] = offset;
    currentSettings["_startRowOffsetChanged"] = true;
    onFieldChange();
  }

  public static getGridDirection(
    currentSettings: any,
  ): "horizontal" | "vertical" {
    return currentSettings["gridDirection"] === "horizontal"
      ? "horizontal"
      : "vertical";
  }

  public static getGridLayoutOrientation(
    currentSettings: any,
  ): "vertical" | "horizontal" {
    return currentSettings["layoutOrientation"] === "horizontal"
      ? "horizontal"
      : "vertical";
  }

  public static setGridLayoutOrientation(
    currentSettings: any,
    val: "vertical" | "horizontal",
    onFieldChange: () => void,
  ): void {
    const orientation = val === "horizontal" ? "horizontal" : "vertical";
    currentSettings["layoutOrientation"] = orientation;
    currentSettings["gridDirection"] = orientation;
    currentSettings["_layoutOrientationChanged"] = true;
    onFieldChange();
  }

  public static setGridHeaderPlacement(
    currentSettings: any,
    placement: "top" | "individual" | "none" | "left",
    onFieldChange: () => void,
  ): void {
    currentSettings["headerPlacement"] = placement;
    currentSettings["_headerPlacementChanged"] = true;
    onFieldChange();
  }

  public static getGridHeaderWidth(currentSettings: any): number {
    return Number(currentSettings["headerWidth"]) || 200;
  }

  public static setGridHeaderWidth(
    currentSettings: any,
    width: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["headerWidth"] = Math.max(
      40,
      Math.min(600, Number(width) || 200),
    );
    currentSettings["_headerWidthChanged"] = true;
    onFieldChange();
  }

  public static setGridHeaderHeight(
    currentSettings: any,
    height: number,
    onFieldChange: () => void,
  ): void {
    currentSettings["headerHeight"] = Math.max(
      20,
      Math.min(200, Number(height) || 36),
    );
    currentSettings["_headerHeightChanged"] = true;
    onFieldChange();
  }

  public static isMasterCell(
    currentSettings: any,
    isHeaderWidget: boolean,
  ): boolean {
    if (isHeaderWidget) {
      return false;
    }
    const idx =
      currentSettings["gridLane"] != null
        ? currentSettings["gridLane"]
        : currentSettings["targetIndex"] != null
          ? currentSettings["targetIndex"]
          : 0;
    return Number(idx) === 0;
  }

  public static getGridBreadcrumbLabel(
    currentSettings: any,
    defaultLanes?: number,
  ): string {
    const count = currentSettings["gridTotalLanes"] || defaultLanes || 4;
    const mode = currentSettings["bindingMode"];
    if (mode === "position") return `Grid (${count} Pos)`;
    return `Grid (${count} Lanes)`;
  }

  public static getCellBreadcrumbLabel(
    currentSettings: any,
    isHeaderWidget: boolean,
    translationService?: any,
  ): string {
    if (isHeaderWidget) {
      return "Header";
    }
    const mode = currentSettings["bindingMode"];
    const idx =
      (currentSettings["gridLane"] != null
        ? currentSettings["gridLane"]
        : currentSettings["targetIndex"] != null
          ? currentSettings["targetIndex"]
          : 0) + 1;
    if (mode === "position") return `Pos ${idx}`;
    if (mode === "overallPosition") return `Overall Pos ${idx}`;
    if (mode === "seed") return `Seed ${idx}`;
    if (mode === "hostLane") {
      return (
        translationService?.translate?.("UE_PREFIX_STATION_LANE") ||
        "Station Lane"
      );
    }
    if (mode === "hostDriver") {
      return (
        translationService?.translate?.("UE_PREFIX_STATION_DRIVER") ||
        "Station Driver"
      );
    }
    return (
      translationService?.translate?.("DR_LABEL_LANE", { lane: idx }) ||
      `Lane ${idx}`
    );
  }

  public static getAvailableIndices(
    currentSettings: any,
    totalLanes?: number,
  ): number[] {
    const mode = currentSettings["bindingMode"];
    if (mode === "hostLane" || mode === "hostDriver") {
      return [];
    }
    if (mode === "overallPosition" || mode === "seed") {
      const count = Math.max(16, Math.min(64, (totalLanes || 4) * 4));
      return Array.from({ length: count }, (_, i) => i);
    }
    const laneCount = Math.max(8, totalLanes || 8);
    return Array.from({ length: laneCount }, (_, i) => i);
  }

  public static isHeatRelatedTarget(bindingMode?: string): boolean {
    const mode = bindingMode || "lane";
    return mode === "lane" || mode === "position";
  }

  public static getMaxTargetValue(
    bindingMode?: string,
    totalLanes?: number,
  ): number | undefined {
    if (this.isHeatRelatedTarget(bindingMode)) {
      return Math.max(1, totalLanes || 4);
    }
    return undefined;
  }

  public static getTargetValue(targetIndex?: number): number {
    const idx = Number(targetIndex ?? 0);
    return Math.max(1, isNaN(idx) ? 1 : idx + 1);
  }

  public static getTargetIndexFromValue(
    val: any,
    bindingMode?: string,
    totalLanes?: number,
  ): number {
    let num = Math.round(Number(val));
    if (isNaN(num) || num < 1) {
      num = 1;
    }
    const max = this.getMaxTargetValue(bindingMode, totalLanes);
    if (max !== undefined && num > max) {
      num = max;
    }
    return num - 1;
  }
}
