import { CdkDragDrop } from "@angular/cdk/drag-drop";
import { signal } from "@angular/core";
import { SafeStyle } from "@angular/platform-browser";
import {
  AnchorPoint,
  ColumnDefinition,
} from "@app/components/raceday/column_definition";
import { RacedayActiveLayoutHelper } from "@app/components/raceday/helpers/raceday-active-layout.helper";
import {
  LapDisplayInfo,
  RacedayColumnLayoutHelper,
} from "@app/components/raceday/helpers/raceday-column-layout.helper";
import { RacedayGridColumnHelper } from "@app/components/raceday/helpers/raceday-grid-column.helper";
import {
  RacedayGridDescriptor,
  RacedayGridDescriptorHelper,
} from "@app/components/raceday/helpers/raceday-grid-descriptor.helper";
import { RacedayGridLayoutHelper } from "@app/components/raceday/helpers/raceday-grid-layout.helper";
import { RacedayLayoutEditorHelper } from "@app/components/raceday/helpers/raceday-layout-editor.helper";
import { RacedayRuntimeFlowHelper } from "@app/components/raceday/helpers/raceday-runtime-flow.helper";
import { RacedayTimerLayoutHelper } from "@app/components/raceday/helpers/raceday-timer-layout.helper";
import {
  RacedayToolboxHelper,
  readToolboxTheme,
  ToolboxTheme,
} from "@app/components/raceday/helpers/raceday-toolbox.helper";
import { RacedayWindowContextHelper } from "@app/components/raceday/helpers/raceday-window-context.helper";
import { ToolboxGroup } from "@app/components/raceday/toolbox-group.helper";
import { CheckPassMemo } from "@app/components/raceday/utils/check-pass-memo";
import {
  GridResizeHandle,
  LaneGridBounds,
  LaneGridSession,
} from "@app/components/raceday/utils/lane-grid-replication.helper";
import { LaneReplicationOptions } from "@app/components/raceday/utils/lane-replication.helper";
import { RacedayGridTemplateFlowHelper } from "@app/components/raceday/utils/raceday-grid-template-flow.helper";
import { RacedayLayoutUtils } from "@app/components/raceday/utils/raceday-layout.utils";
import {
  SnapRect,
  SnapResult,
} from "@app/components/raceday/utils/snap-guides.utils";
import { getEffectiveCanvasHeight } from "@app/components/ui-editor/ui-editor-resolution.helper";
import {
  AbsoluteWidgetNode,
  LayoutConfig,
  WidgetType,
} from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { TimerFormatOptions } from "@app/utils/timer-format.utils";

export abstract class DefaultRacedayLayoutBase {
  _explicitRacedayLayout?: LayoutConfig | null;
  parsedThemeLayouts: Map<string, any> = new Map<string, any>();

  getWidgets(): any[] {
    return RacedayGridDescriptorHelper.getWidgets(this);
  }

  invalidateGridCache(): void {
    RacedayGridDescriptorHelper.invalidateGridCache(this);
  }

  isGridOverall(gridId?: string): boolean {
    return RacedayGridDescriptorHelper.isGridOverall(this, gridId);
  }

  isGridSeed(gridId?: string): boolean {
    return RacedayGridDescriptorHelper.isGridSeed(this, gridId);
  }

  getGridEmptyRowsMode(gridId?: string): "remove" | "empty" | "blank" {
    return RacedayGridDescriptorHelper.getGridEmptyRowsMode(this, gridId);
  }

  getDefaultLaneWidgetSettings(): any {
    return RacedayGridDescriptorHelper.getDefaultLaneWidgetSettings(this);
  }

  getNonGridWidgets(): any[] {
    return RacedayGridDescriptorHelper.getNonGridWidgets(this);
  }

  get fixedHeaderHeight(): number {
    const self = this as any;
    if (self.isUIEditorMode?.() || self.isPrinting || !self.isFitWidthMode) {
      return 0;
    }
    const h = Number(self.layout?.fixedHeaderHeight ?? 0);
    return Number.isFinite(h) && h > 0 ? h : 0;
  }

  get hasFixedHeaderMode(): boolean {
    return this.fixedHeaderHeight > 0;
  }

  get fixedHeaderDisplayHeight(): number {
    const scale = (this as any).scale || 1;
    return Math.round(this.fixedHeaderHeight * scale);
  }

  get scrollableBodyHeight(): number {
    const total = (this as any).dashboardHeight || 1080;
    return Math.max(1, total - this.fixedHeaderHeight);
  }

  get scrollableBodyDisplayHeight(): number {
    const scale = (this as any).scale || 1;
    return Math.round(this.scrollableBodyHeight * scale);
  }

  get editorCanvasHeight(): number | null {
    const self = this as any;
    if (!self.isUIEditorMode?.()) {
      return null;
    }
    const flowResult = self._flowLastResult;
    if (!self.isLayoutCustomizing && flowResult?.hasFlow) {
      return flowResult.effectiveBaseHeight;
    }
    return getEffectiveCanvasHeight(self.layout);
  }

  resetRuntimeFlowBaseline(): void {
    RacedayRuntimeFlowHelper.resetBaseline(this);
  }

  get editorBackgroundHeight(): number | null {
    const self = this as any;
    if (!self.isUIEditorMode?.()) {
      return null;
    }
    const contentH = getEffectiveCanvasHeight(self.layout);
    const baseH = self.dashboardHeight || self.layout?.baseHeight || 1080;
    return contentH > baseH ? contentH : null;
  }

  getFixedHeaderWidgets(): any[] {
    const h = this.fixedHeaderHeight;
    if (h <= 0) return [];
    return this.getNonGridWidgets().filter((w: any) => (Number(w?.y) || 0) < h);
  }

  getScrollableNonGridWidgets(): any[] {
    const h = this.fixedHeaderHeight;
    const widgets = this.getNonGridWidgets();
    if (h <= 0) return widgets;
    return widgets.filter((w: any) => (Number(w?.y) || 0) >= h);
  }

  getGrids(): RacedayGridDescriptor[] {
    return RacedayGridDescriptorHelper.getGrids(this);
  }

  getFlowMeasuredHeight(widgetId: string): number | null {
    return (
      RacedayRuntimeFlowHelper.getMeasuredWidgetHeight(this, widgetId) ?? null
    );
  }

  toggleGridRow(
    gridId: string,
    rowKey: number,
    currentlyCollapsed: boolean,
  ): void {
    RacedayGridTemplateFlowHelper.toggleGridRow(
      this,
      gridId,
      rowKey,
      currentlyCollapsed,
    );
    this.invalidateGridCache();
    RacedayRuntimeFlowHelper.syncRuntimeFlow(this, false);
    const self = this as any;
    if (self.isUIEditorMode?.()) {
      self.flowHeightChanged?.emit?.();
    }
    const cdr = self.cdr;
    cdr?.markForCheck?.();
  }

  onFlowWidgetHeightChange(widgetId: string, heightPx: number): void {
    if (
      RacedayRuntimeFlowHelper.setMeasuredWidgetHeight(this, widgetId, heightPx)
    ) {
      this.invalidateGridCache();
      RacedayRuntimeFlowHelper.syncRuntimeFlow(this, false);
      const self = this as any;
      if (self.isUIEditorMode?.()) {
        self.flowHeightChanged?.emit?.();
      }
      const cdr = self.cdr;
      if (cdr?.detectChanges) {
        cdr.detectChanges();
      } else {
        cdr?.markForCheck?.();
      }
    }
  }

  protected buildGridSession(
    gridId: string,
    gridWidgets: AbsoluteWidgetNode[],
    bounds: any,
  ): { session: LaneGridSession; labelWidget: any } {
    return RacedayGridDescriptorHelper.buildGridSession(
      this,
      gridId,
      gridWidgets,
      bounds,
    );
  }

  protected partitionGridWidgets(
    sessionLike: LaneGridSession,
    allGridWidgets: AbsoluteWidgetNode[],
    headerPlacement: string,
    isVertical: boolean,
  ): {
    headerWidgets: AbsoluteWidgetNode[];
    cellWidgets: AbsoluteWidgetNode[];
  } {
    return RacedayGridDescriptorHelper.partitionGridWidgets(
      sessionLike,
      allGridWidgets,
      headerPlacement,
      isVertical,
    );
  }

  protected extractGridLabelSettings(
    labelWidget: any,
    sessionLike: LaneGridSession,
  ) {
    return RacedayGridDescriptorHelper.extractGridLabelSettings(
      labelWidget,
      sessionLike,
    );
  }

  protected syncWidgetsUnderLabel(
    sessionLike: LaneGridSession,
    widgets: AbsoluteWidgetNode[],
    gridWidgets: AbsoluteWidgetNode[],
    dataBounds: any,
  ): AbsoluteWidgetNode[] {
    return RacedayGridDescriptorHelper.syncWidgetsUnderLabel(
      this,
      sessionLike,
      widgets,
      gridWidgets,
      dataBounds,
    );
  }

  protected computeGridDimensions(
    sessionLike: LaneGridSession,
    dataBounds: any,
    dataCount: number,
    allWidgets?: AbsoluteWidgetNode[],
  ) {
    return RacedayGridDescriptorHelper.computeGridDimensions(
      sessionLike,
      dataBounds,
      dataCount,
      allWidgets,
    );
  }

  protected buildGridDescriptor(
    gridId: string,
    widgets: AbsoluteWidgetNode[],
  ): RacedayGridDescriptor | null {
    return RacedayGridDescriptorHelper.buildGridDescriptor(
      this,
      gridId,
      widgets,
    );
  }

  protected resolveGridLabelDescriptorData(
    sessionLike: any,
    labelWidget: any,
    gridWidgets: any[],
    labelBounds: LaneGridBounds | null,
  ) {
    return RacedayGridDescriptorHelper.resolveGridLabelDescriptorData(
      sessionLike,
      labelWidget,
      gridWidgets,
      labelBounds,
    );
  }

  getBlueprintGridLabelFontSize(labelBounds: LaneGridBounds | null): number {
    return RacedayGridDescriptorHelper.getBlueprintGridLabelFontSize(
      this,
      labelBounds,
    );
  }

  getBlueprintGridLabelWrap(labelBounds: LaneGridBounds | null): boolean {
    return RacedayGridDescriptorHelper.getBlueprintGridLabelWrap(
      this,
      labelBounds,
    );
  }

  getBlueprintGridLabelBackgroundColor(): string {
    return RacedayGridDescriptorHelper.getBlueprintGridLabelBackgroundColor(
      this,
    );
  }

  isGridSessionScaleAuto(): boolean {
    return RacedayGridDescriptorHelper.isGridSessionScaleAuto(this);
  }

  getTableBodyHeight(): number {
    return RacedayGridDescriptorHelper.getTableBodyHeight(this);
  }

  getRowHeight(): number {
    return RacedayGridDescriptorHelper.getRowHeight(this);
  }

  getImageMetrics(colIndex: number) {
    return RacedayGridDescriptorHelper.getImageMetrics(this, colIndex);
  }

  getColumnTextX(columnIndex: number, anchor?: any): number {
    return RacedayGridDescriptorHelper.getColumnTextX(
      this,
      columnIndex,
      anchor,
    );
  }

  getColumnTextY(
    columnIndex: number,
    hasTeam: boolean = false,
    anchor?: any,
  ): number {
    return RacedayGridDescriptorHelper.getColumnTextY(
      this,
      columnIndex,
      hasTeam,
      anchor,
    );
  }

  getColumnTextAnchor(columnIndex: number, anchor?: any): string {
    return RacedayGridDescriptorHelper.getColumnTextAnchor(
      this,
      columnIndex,
      anchor,
    );
  }

  getColumnMaxWidth(columnIndex: number): number {
    return RacedayGridDescriptorHelper.getColumnMaxWidth(this, columnIndex);
  }

  getAnchorFontSize(anchor: string): number {
    return RacedayGridDescriptorHelper.getAnchorFontSize(anchor);
  }

  toggleLayoutCustomize(): void {
    RacedayLayoutEditorHelper.toggleLayoutCustomize(this);
  }

  getWidgetTypeLabelKey(widgetType: string): string {
    return RacedayToolboxHelper.getWidgetTypeLabelKey(this, widgetType);
  }

  saveLayout(): void {
    RacedayLayoutEditorHelper.saveLayout(this);
  }

  cancelLayoutCustomize(): void {
    RacedayLayoutEditorHelper.cancelLayoutCustomize(this);
  }

  resetLayoutToDefaults(): void {
    RacedayLayoutEditorHelper.resetLayoutToDefaults(this);
  }

  getUnusedWidgets(): WidgetType[] {
    return RacedayToolboxHelper.getUnusedWidgets(this);
  }

  loadToolboxExpandedStatesFromLayout(): void {
    RacedayToolboxHelper.loadToolboxExpandedStatesFromLayout(this);
  }

  ensureToolboxExpandedStatesLoaded(): void {
    RacedayToolboxHelper.ensureToolboxExpandedStatesLoaded(this);
  }

  protected saveToolboxExpandedStatesToLayout(): void {
    RacedayToolboxHelper.saveToolboxExpandedStatesToLayout(this);
  }

  getToolboxGroups(): ToolboxGroup[] {
    return RacedayToolboxHelper.getToolboxGroups(this);
  }

  toggleToolboxGroup(groupId: string): void {
    RacedayToolboxHelper.toggleToolboxGroup(this, groupId);
  }

  toggleToolboxSubgroup(subgroupId: string): void {
    RacedayToolboxHelper.toggleToolboxSubgroup(this, subgroupId);
  }

  toolboxTheme = signal<ToolboxTheme>(readToolboxTheme());

  toggleToolboxTheme(event?: Event): void {
    RacedayToolboxHelper.toggleToolboxTheme(this, event);
  }

  clearToolboxSearch(): void {
    RacedayToolboxHelper.clearToolboxSearch(this);
  }

  onToolboxDragStart(event: DragEvent, type: string): void {
    RacedayToolboxHelper.onToolboxDragStart(this, event, type);
  }

  onCanvasDragOver(event: DragEvent): void {
    RacedayLayoutEditorHelper.onCanvasDragOver(this, event);
  }

  protected handleGridDrop(
    event: DragEvent,
    scalableContent: HTMLElement,
    rect: DOMRect,
  ): void {
    RacedayLayoutEditorHelper.handleGridDrop(
      this,
      event,
      scalableContent,
      rect,
    );
  }

  protected computeDroppedWidgetDimensions(draggedType: string): {
    width: number;
    height: number;
  } {
    return RacedayLayoutEditorHelper.computeDroppedWidgetDimensions(
      this,
      draggedType,
    );
  }

  onCanvasDrop(event: DragEvent): void {
    RacedayLayoutEditorHelper.onCanvasDrop(this, event);
  }

  getNextZIndex(): number {
    return RacedayLayoutEditorHelper.getNextZIndex(this);
  }

  bringGridToFront(gridId: string): void {
    RacedayGridColumnHelper.bringGridToFront(this, gridId);
  }

  onGridContainerPointerDown(event: PointerEvent, gridId: string): void {
    RacedayGridColumnHelper.onGridContainerPointerDown(this, event, gridId);
  }

  getGridSessionZIndex(): number {
    return RacedayGridColumnHelper.getGridSessionZIndex(this);
  }

  bringToFront(id: string): void {
    RacedayLayoutEditorHelper.bringToFront(this, id);
  }

  /** Select a widget on the canvas without changing the layer order (phase 4b). */
  selectWidget(id: string): void {
    RacedayLayoutEditorHelper.selectWidget(this, id);
  }

  /** Widgets drawn on top only while they're dragged (phase 4b). */
  readonly liftedIds = signal<ReadonlySet<string>>(new Set());

  normalizeZIndices(): void {
    RacedayLayoutEditorHelper.normalizeZIndices(this);
  }

  removeWidget(id: string): void {
    RacedayLayoutEditorHelper.removeWidget(this, id);
  }

  getGridDividers(): number[] {
    return RacedayGridLayoutHelper.getGridDividers(this);
  }

  getGridCells(): {
    bounds: LaneGridBounds;
    laneIndex: number;
    isMaster: boolean;
  }[] {
    return RacedayGridLayoutHelper.getGridCells(this);
  }

  getHeaderRowBounds(): LaneGridBounds | null {
    return RacedayGridLayoutHelper.getHeaderRowBounds(this);
  }

  getGridLabelBounds(): LaneGridBounds | null {
    return RacedayGridLayoutHelper.getGridLabelBounds(this);
  }

  getGridLabelJustify(position?: string, alignment?: string): string {
    return RacedayGridLayoutHelper.getGridLabelJustify(position, alignment);
  }

  getGridLabelAlignItems(
    position?: string,
    verticalAlignment?: string,
  ): string {
    return RacedayGridLayoutHelper.getGridLabelAlignItems(
      position,
      verticalAlignment,
    );
  }

  getGridLabelHorizontalOffset(
    position?: string,
    horizontalOffset?: number,
  ): number | null {
    return RacedayGridLayoutHelper.getGridLabelHorizontalOffset(
      position,
      horizontalOffset,
    );
  }

  getGridLabelVerticalOffset(
    position?: string,
    verticalOffset?: number,
  ): number | null {
    return RacedayGridLayoutHelper.getGridLabelVerticalOffset(
      position,
      verticalOffset,
    );
  }

  get selectedWidget(): AbsoluteWidgetNode | null {
    return RacedayGridLayoutHelper.getSelectedWidget(this);
  }

  get selectedGridBounds(): LaneGridBounds | null {
    return RacedayGridLayoutHelper.getSelectedGridBounds(this);
  }

  get selectedGridLabel(): string {
    const sel = (this as any).selectedWidget;
    const customTitle =
      sel?.customSettings?.["gridLabelText"]?.trim() ||
      (this as any).getGridCustomTitle(sel?.customSettings?.["gridId"]);
    if (customTitle) {
      return customTitle;
    }
    const labelPos =
      sel?.customSettings?.["gridLabelPosition"] ||
      (this as any).getGridLabelPosition(sel?.customSettings?.["gridId"]);
    if (labelPos && labelPos !== "none") {
      const defaultLabel = (this as any).translationService?.translate(
        "UE_GRID_LABEL_DEFAULT",
      );
      if (defaultLabel && defaultLabel !== "UE_GRID_LABEL_DEFAULT") {
        return defaultLabel;
      }
    }
    const count =
      sel?.customSettings?.["gridTotalLanes"] ||
      (this as any).track?.lanes?.length ||
      4;
    const mode = sel?.customSettings?.["bindingMode"];
    const key =
      mode === "position"
        ? "UE_GRID_POSITION_CONTAINER_LABEL"
        : "UE_GRID_CONTAINER_LABEL";
    const translated = (this as any).translationService?.translate(key, {
      count,
    });
    if (translated && translated !== key) {
      return translated;
    }
    return mode === "position"
      ? `Position Grid (${count} Positions)`
      : `Lane Grid (${count} Lanes)`;
  }

  hasWidgetId(id: string): boolean {
    return RacedayGridLayoutHelper.hasWidgetId(this, id);
  }

  /**
   * Layout Editor overlay while a widget is dragged or resized (phase 4a):
   * the guide lines it snapped to and its position / size, in layout px.
   */
  readonly snapGuides = signal<{ x: number[]; y: number[] } | null>(null);
  readonly dragReadout = signal<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  /** Snapping to edges and centres, nearest first, with guide lines. */
  snapWithGuides(
    rect: SnapRect,
    ignoreId: string,
    handle: string,
    layoutWidth: number = 1920,
    layoutHeight: number = 1080,
    alsoIgnore: string[] = [],
  ): SnapResult {
    return RacedayGridLayoutHelper.snapWithGuides(
      this,
      rect,
      ignoreId,
      handle,
      layoutWidth,
      layoutHeight,
      alsoIgnore,
    );
  }

  snapToEdges(
    x: number,
    y: number,
    w: number,
    h: number,
    ignoreId: string,
    handle: string,
    layoutWidth: number = 1920,
    layoutHeight: number = 1080,
  ): { x: number; y: number; w: number; h: number } {
    return RacedayGridLayoutHelper.snapToEdges(
      this,
      x,
      y,
      w,
      h,
      ignoreId,
      handle,
      layoutWidth,
      layoutHeight,
    );
  }

  onGridResizeStart(event: PointerEvent, handle: GridResizeHandle): void {
    RacedayGridColumnHelper.onGridResizeStart(this, event, handle);
  }

  onGridMoveStart(event: PointerEvent): void {
    RacedayGridColumnHelper.onGridMoveStart(this, event);
  }

  onDeleteGridClicked(): void {
    RacedayGridColumnHelper.onDeleteGridClicked(this);
  }

  onMasterWidgetModified(widget: AbsoluteWidgetNode): void {
    RacedayLayoutEditorHelper.onMasterWidgetModified(this, widget);
  }

  /** Layout Editor: a press and drag on the empty canvas draws a selection box. */
  onCanvasPointerDown(event: PointerEvent): void {
    RacedayLayoutEditorHelper.onCanvasPointerDown(this, event);
  }

  /** The selection box while it's drawn (layout px), phase 4c-1. */
  readonly selectionBox = signal<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  /** A short message on the canvas (translation key), e.g. why a click did nothing. */
  readonly canvasNote = signal<string | null>(null);
  private canvasNoteTimer?: ReturnType<typeof setTimeout>;

  showCanvasNote(key: string, ms = 2500): void {
    this.canvasNote.set(key);
    clearTimeout(this.canvasNoteTimer);
    this.canvasNoteTimer = setTimeout(() => this.canvasNote.set(null), ms);
  }

  getDefaultLayout(): LayoutConfig {
    return RacedayLayoutEditorHelper.getDefaultLayout(this);
  }

  replicateLaneWidgets(options: LaneReplicationOptions): void {
    RacedayLayoutEditorHelper.replicateLaneWidgets(this, options);
  }

  getGridLabelPosition(gridId?: string): string {
    return RacedayGridLayoutHelper.getGridLabelPosition(this, gridId) ?? "";
  }

  getGridCustomTitle(gridId?: string): string | null {
    return RacedayGridLayoutHelper.getGridCustomTitle(this, gridId);
  }

  onColumnDrop(event: CdkDragDrop<string[]>): void {
    RacedayGridColumnHelper.onColumnDrop(this, event);
  }

  onColumnDragOver(event: DragEvent): void {
    RacedayGridColumnHelper.onColumnDragOver(this, event);
  }

  onColumnDragLeave(event: DragEvent): void {
    RacedayGridColumnHelper.onColumnDragLeave(this, event);
  }

  onColumnHeaderDrop(event: DragEvent, dropColData: ColumnDefinition): void {
    RacedayGridColumnHelper.onColumnHeaderDrop(this, event, dropColData);
  }

  onColumnHeaderRowDrop(event: DragEvent): void {
    RacedayGridColumnHelper.onColumnHeaderRowDrop(this, event);
  }

  deleteColumn(colData: ColumnDefinition): void {
    RacedayGridColumnHelper.deleteColumn(this, colData);
  }

  onAnchorDragOver(event: DragEvent): void {
    RacedayGridColumnHelper.onAnchorDragOver(this, event);
  }

  onAnchorDragEnter(event: DragEvent): void {
    RacedayGridColumnHelper.onAnchorDragEnter(this, event);
  }

  onAnchorDragLeave(event: DragEvent): void {
    RacedayGridColumnHelper.onAnchorDragLeave(this, event);
  }

  onAnchorDrop(
    event: DragEvent,
    colData: ColumnDefinition,
    anchor: string,
  ): void {
    RacedayGridColumnHelper.onAnchorDrop(this, event, colData, anchor);
  }

  deleteAnchor(colData: ColumnDefinition, anchor: string, event: Event): void {
    RacedayGridColumnHelper.deleteAnchor(this, colData, anchor, event);
  }

  hasAnchorValue(colData: ColumnDefinition, anchor: string): boolean {
    return RacedayGridColumnHelper.hasAnchorValue(this, colData, anchor);
  }

  get isDriverStationLayout(): boolean {
    return RacedayActiveLayoutHelper.isDriverStationLayout(this);
  }

  get activeLane(): any | undefined {
    return RacedayActiveLayoutHelper.getActiveLane(this);
  }

  get activeLaneBackgroundColor(): string {
    return RacedayActiveLayoutHelper.getActiveLaneBackgroundColor(this);
  }

  get activeLaneForegroundColor(): string {
    return RacedayActiveLayoutHelper.getActiveLaneForegroundColor(this);
  }

  get seasonName(): string {
    return RacedayActiveLayoutHelper.getSeasonName(this);
  }

  get seasonStandings(): any[] {
    return RacedayActiveLayoutHelper.getSeasonStandings(this);
  }

  protected getParsedCustomUiProperty(
    customUI: any,
    propName: string,
    fallbackVal: any,
  ): any {
    return RacedayActiveLayoutHelper.getParsedCustomUiProperty(
      this,
      customUI,
      propName,
      fallbackVal,
    );
  }

  /**
   * Race Day perf: every grid cell asks for the active layout several times
   * per check; work it out once per check pass of this page (the page
   * component calls begin/end from ngDoCheck/ngAfterViewChecked).
   */
  readonly layoutCheckMemo = new CheckPassMemo();

  get currentRacedayLayout(): LayoutConfig | undefined {
    return this.layoutCheckMemo.get("layout", () =>
      RacedayActiveLayoutHelper.getCurrentRacedayLayout(this),
    );
  }

  get isWaitingForTargetLayout(): boolean {
    return RacedayActiveLayoutHelper.isWaitingForTargetLayout(this);
  }

  get isWaitingForWindowData(): boolean {
    return RacedayWindowContextHelper.isWaitingForWindowData(this);
  }
  set currentRacedayLayout(layout: LayoutConfig | undefined) {
    this.layoutCheckMemo.invalidate();
    RacedayActiveLayoutHelper.setCurrentRacedayLayout(this, layout);
  }

  get currentRacedayColumns(): string[] {
    return this.layoutCheckMemo.get("columns", () =>
      RacedayActiveLayoutHelper.getCurrentRacedayColumns(this),
    );
  }
  set currentRacedayColumns(cols: string[]) {
    this.layoutCheckMemo.invalidate();
    RacedayActiveLayoutHelper.setCurrentRacedayColumns(this, cols);
  }

  get currentColumnAnchors(): { [key: string]: AnchorPoint } {
    return this.layoutCheckMemo.get("anchors", () =>
      RacedayActiveLayoutHelper.getCurrentColumnAnchors(this),
    );
  }
  set currentColumnAnchors(anchors: { [key: string]: AnchorPoint }) {
    RacedayActiveLayoutHelper.setCurrentColumnAnchors(this, anchors);
  }

  get currentColumnLayouts(): {
    [key: string]: { [A in AnchorPoint]?: string };
  } {
    return RacedayActiveLayoutHelper.getCurrentColumnLayouts(this);
  }
  set currentColumnLayouts(layouts: {
    [key: string]: { [A in AnchorPoint]?: string };
  }) {
    RacedayActiveLayoutHelper.setCurrentColumnLayouts(this, layouts);
  }

  get currentColumnWidths(): { [columnKey: string]: number } {
    return RacedayActiveLayoutHelper.getCurrentColumnWidths(this);
  }
  set currentColumnWidths(widths: { [columnKey: string]: number }) {
    RacedayActiveLayoutHelper.setCurrentColumnWidths(this, widths);
  }

  protected updateRacedayLayout(): void {
    RacedayActiveLayoutHelper.updateRacedayLayout(this);
  }

  protected get autoStatusLabel(): string {
    return RacedayTimerLayoutHelper.getAutoStatusLabel(this);
  }

  protected get isAutoSegments(): boolean {
    return RacedayTimerLayoutHelper.isAutoSegments(this);
  }

  protected getTimerFormatOptions(): TimerFormatOptions {
    return RacedayTimerLayoutHelper.getTimerFormatOptions(this);
  }

  protected get formattedTime(): string {
    return RacedayTimerLayoutHelper.getFormattedTime(this);
  }

  protected get gridTemplateColumns(): string {
    return RacedayTimerLayoutHelper.getGridTemplateColumns(this);
  }

  protected get gridTemplateRowsVertical(): string {
    return RacedayTimerLayoutHelper.getGridTemplateRowsVertical(this);
  }

  public get isWarmup(): boolean {
    return RacedayTimerLayoutHelper.isWarmup(this);
  }

  public get isCooldown(): boolean {
    return RacedayTimerLayoutHelper.isCooldown(this);
  }

  public get isAllowFinish(): boolean {
    return RacedayTimerLayoutHelper.isAllowFinish(this);
  }

  protected getLayoutEntries(
    column: ColumnDefinition,
  ): { anchor: string; property: string }[] {
    return RacedayLayoutUtils.getLayoutEntries(column);
  }

  protected getAnchorClass(anchor: string): string {
    return RacedayLayoutUtils.getAnchorClass(anchor);
  }

  isLapTimeColumn(col: ColumnDefinition): boolean {
    return RacedayLayoutUtils.isLapTimeColumn(col);
  }

  protected isImageProperty(prop: string): boolean {
    return RacedayLayoutUtils.isImageProperty(prop);
  }

  protected isAvatarProperty(prop: string): boolean {
    return RacedayLayoutUtils.isAvatarProperty(prop);
  }

  public isPacingProperty(prop: string): boolean {
    return RacedayLayoutUtils.isPacingProperty(prop);
  }

  public isDriftIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isDriftIndicatorProperty(prop);
  }

  public isMinLapTimeIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isMinLapTimeIndicatorProperty(prop);
  }

  public isFalseStartIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isFalseStartIndicatorProperty(prop);
  }

  public shouldShowLaneColor(col: ColumnDefinition): boolean {
    return RacedayLayoutUtils.shouldShowLaneColor(col);
  }

  protected loadColumns(): void {
    RacedayColumnLayoutHelper.loadColumns(this);
  }

  protected resolveColumnLayout(
    selectedColumns: string[],
    settings: any,
  ): {
    calculatedWidths: { [key: string]: number };
    zeroWidthColumnKeys: Set<string>;
  } {
    return RacedayColumnLayoutHelper.resolveColumnLayout(
      this,
      selectedColumns,
      settings,
    );
  }

  protected reindexColumnLayout(layout: { [A in AnchorPoint]?: string }): {
    [A in AnchorPoint]?: string;
  } {
    return RacedayColumnLayoutHelper.reindexColumnLayout(layout);
  }

  protected getSelectedImageFromSet(
    asset: any,
    value: any,
    hd: DriverHeatData,
  ): string {
    return RacedayColumnLayoutHelper.getSelectedImageFromSet(
      this,
      asset,
      value,
      hd,
    );
  }

  protected findAssetById(assetId: string): any {
    return RacedayColumnLayoutHelper.findAssetById(this, assetId);
  }

  protected getImageUrl(propertyName: string, hd: DriverHeatData): string {
    return RacedayColumnLayoutHelper.getImageUrl(this, propertyName, hd);
  }

  isEmptyDriver(hd: DriverHeatData | any): boolean {
    return RacedayColumnLayoutHelper.isEmptyDriver(hd);
  }

  formatValue(
    propertyName: string,
    value: any,
    hd: DriverHeatData,
    column?: ColumnDefinition,
    anchor?: string,
    widgetSettings?: any,
  ): string {
    return RacedayColumnLayoutHelper.formatValue(
      this,
      propertyName,
      value,
      hd,
      column,
      anchor,
      widgetSettings,
    );
  }

  protected getLabelKeyForColumn(
    key: string,
    layout?: { [A in AnchorPoint]?: string },
  ): string {
    return RacedayColumnLayoutHelper.getLabelKeyForColumn(key, layout);
  }

  protected trackByIndex(index: number, item: any): number {
    return RacedayColumnLayoutHelper.trackByIndex(index, item);
  }

  protected trackByDriverId(index: number, hd: DriverHeatData): any {
    return RacedayColumnLayoutHelper.trackByDriverId(index, hd);
  }

  protected trackByColumn(index: number, col: any): string {
    return RacedayColumnLayoutHelper.trackByColumn(index, col);
  }

  protected trackByLayout(index: number, entry: any): string {
    return RacedayColumnLayoutHelper.trackByLayout(index, entry);
  }

  getDropdownArrowBg(hd: DriverHeatData): SafeStyle | string {
    return RacedayColumnLayoutHelper.getDropdownArrowBg(this, hd);
  }

  getLaneColor(
    hd: DriverHeatData,
    property: "background_color" | "foreground_color",
  ): string {
    return RacedayColumnLayoutHelper.getLaneColor(this, hd, property);
  }

  getDropdownIcon(color: string): SafeStyle | string {
    return RacedayColumnLayoutHelper.getDropdownIcon(this, color);
  }

  isNameProperty(property: string): boolean {
    return RacedayColumnLayoutHelper.isNameProperty(property);
  }

  getColumnLabel(column: ColumnDefinition): string {
    return RacedayColumnLayoutHelper.getColumnLabel(this, column);
  }

  getColumnX(columnIndex: number): number {
    return RacedayColumnLayoutHelper.getColumnX(this, columnIndex);
  }

  getColumnCenterX(columnIndex: number): number {
    return RacedayColumnLayoutHelper.getColumnCenterX(this, columnIndex);
  }

  formatColumnValue(
    heatDriver: DriverHeatData,
    column?: ColumnDefinition,
    propertyName?: string,
    anchor?: string,
  ): string {
    return RacedayColumnLayoutHelper.formatColumnValue(
      this,
      heatDriver,
      column,
      propertyName,
      anchor,
    );
  }

  getLastLaps(
    heatDriver: DriverHeatData,
    column: ColumnDefinition,
    anchor?: string,
    countOverride?: number,
  ): LapDisplayInfo[] {
    return RacedayColumnLayoutHelper.getLastLaps(
      this,
      heatDriver,
      column,
      anchor,
      countOverride,
    );
  }
}
