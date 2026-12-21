import { isOverallOrSeedDataSource } from "@app/components/raceday/components/raceday-lane-column/raceday-lane-column-driver.helper";
import { LaneGridReplicationHelper } from "@app/components/raceday/utils/lane-grid-replication.helper";
import { AbsoluteWidgetNode } from "@app/models/settings";

/**
 * Helper extracting visibility, grid-mirroring, and row/column computation logic
 * for RacedayAbsoluteWidgetComponent.
 */
export class RacedayWidgetVisibilityHelper {
  static isFuelWidgetHidden(
    isEditorMode: boolean,
    widget: AbsoluteWidgetNode | undefined,
    parent: any,
  ): boolean {
    if (isEditorMode) return false;

    if (
      widget?.widgetType === "progress-gauge" &&
      widget?.customSettings?.["gaugeType"] === "fuel"
    ) {
      if (typeof parent?.isFuelRace === "function") {
        return !parent.isFuelRace();
      }
      if (typeof parent?.isFuelRace === "boolean") {
        return !parent.isFuelRace;
      }
      const race = parent?.race || parent?.raceService?.getRace?.();
      const track = parent?.track || race?.track;
      if (race) {
        const isDigital =
          typeof track?.hasDigitalFuel === "function"
            ? track.hasDigitalFuel()
            : !!(track?.has_digital_fuel || track?.hasDigitalFuel);
        const fuelOptions = isDigital
          ? race.digital_fuel_options || race.digitalFuelOptions
          : race.fuel_options || race.fuelOptions;
        return !(
          fuelOptions?.enabled ||
          race.fuel_options?.enabled ||
          race.fuelOptions?.enabled ||
          race.digital_fuel_options?.enabled ||
          race.digitalFuelOptions?.enabled
        );
      }
      return false;
    }
    return false;
  }

  static isOverallNoDataRow(
    isEditorMode: boolean,
    widget: AbsoluteWidgetNode | undefined,
    parent: any,
  ): boolean {
    if (isEditorMode) return false;

    const s = widget?.customSettings;
    if (s?.["isHeaderWidget"]) return false;

    const bindingMode = s?.["bindingMode"] || "lane";
    const isOverallOrSeed = isOverallOrSeedDataSource(
      s as any,
      parent,
      bindingMode,
    );
    const defaultMode = isOverallOrSeed ? "remove" : "empty";
    const emptyRowsMode = (s?.["emptyRowsMode"] || defaultMode) as string;
    if (emptyRowsMode !== "remove") {
      return false;
    }

    const gridId = s?.["gridId"];
    const lane = Number(s?.["gridLane"] ?? s?.["targetIndex"] ?? 0);
    const dataCount = gridId
      ? LaneGridReplicationHelper.getGridDataCount(
          parent?.layout?.widgets || (widget ? [widget] : []),
          gridId,
          parent,
        )
      : parent?.race?.standings?.length ||
        parent?.raceStandings?.length ||
        parent?.participants?.length ||
        parent?.race?.participants?.length ||
        parent?.raceParticipants?.length ||
        0;

    const startRowOffset = Math.max(1, Number(s?.["startRowOffset"]) || 1);
    const effectiveIndex = lane + (startRowOffset - 1);
    return effectiveIndex >= dataCount;
  }

  static isGridMirrored(widget: AbsoluteWidgetNode, parent: any): boolean {
    const session = parent?.gridSession?.();
    if (!session) return false;
    const s = widget.customSettings;
    if (s?.["isHeaderWidget"]) return false;
    if (s?.["gridId"] !== session.gridId) return false;

    const isHoriz =
      session.direction === "horizontal" ||
      session.layoutOrientation === "horizontal" ||
      s?.["gridDirection"] === "horizontal" ||
      s?.["layoutOrientation"] === "horizontal";
    const isLanesMirrored = isHoriz
      ? s?.["linkColumns"] !== false && session.linkColumns !== false
      : s?.["mirrorRows"] !== false && session.mirrorRows !== false;
    if (!isLanesMirrored) return false;

    const masterId = s?.["gridMasterId"];
    if (masterId) {
      const masterExists = parent?.hasWidgetId
        ? parent.hasWidgetId(masterId)
        : (parent?.layout?.widgets || []).some((w: any) => w.id === masterId);
      if (!masterExists) {
        return false;
      }
    }

    return (
      Number(s?.["gridLane"] ?? s?.["targetIndex"]) !== session.sourceLaneIndex
    );
  }

  static gridDirection(
    widget: AbsoluteWidgetNode,
    parent: any,
  ): "vertical" | "horizontal" {
    const s = widget.customSettings;
    const session = parent?.gridSession?.();
    if (session && session.gridId === s?.["gridId"]) {
      return session.direction || s?.["gridDirection"] || "vertical";
    }
    return s?.["gridDirection"] || "vertical";
  }

  static isHeightAutoCalculated(
    widget: AbsoluteWidgetNode,
    parent: any,
  ): boolean {
    if (widget.customSettings?.["mirrorRows"] === false) return false;
    const session = parent?.gridSession?.();
    if (session && session.mirrorRows === false) return false;
    return (
      Boolean(widget.customSettings?.["gridId"]) &&
      RacedayWidgetVisibilityHelper.gridDirection(widget, parent) === "vertical"
    );
  }

  static isWidthAutoCalculated(
    widget: AbsoluteWidgetNode,
    parent: any,
  ): boolean {
    if (widget.customSettings?.["mirrorRows"] === false) return false;
    const session = parent?.gridSession?.();
    if (session && session.mirrorRows === false) return false;
    return (
      Boolean(widget.customSettings?.["gridId"]) &&
      RacedayWidgetVisibilityHelper.gridDirection(widget, parent) ===
        "horizontal"
    );
  }

  static isSameGridColumn(
    widget: AbsoluteWidgetNode,
    parent: any,
    isSelected: boolean,
  ): boolean {
    if (isSelected) return false;
    if (!parent?.isLayoutCustomizing) return false;
    const sel = parent.selectedWidget;
    if (!sel || !sel.customSettings?.["gridId"]) return false;
    const myS = widget.customSettings;
    if (myS?.["gridId"] !== sel.customSettings["gridId"]) return false;
    return (
      (myS?.["columnKey"] || "") === (sel.customSettings["columnKey"] || "")
    );
  }

  static isSameGridRow(
    widget: AbsoluteWidgetNode,
    parent: any,
    isSelected: boolean,
  ): boolean {
    if (isSelected) return false;
    if (!parent?.isLayoutCustomizing) return false;
    const sel = parent.selectedWidget;
    if (!sel || !sel.customSettings?.["gridId"]) return false;
    const myS = widget.customSettings;
    if (myS?.["gridId"] !== sel.customSettings["gridId"]) return false;
    if (sel.customSettings["isHeaderWidget"]) {
      return !!myS?.["isHeaderWidget"];
    }
    if (myS?.["isHeaderWidget"]) return false;
    const myRow = myS?.["gridLane"] ?? myS?.["targetIndex"];
    const selRow =
      sel.customSettings["gridLane"] ?? sel.customSettings["targetIndex"];
    return myRow != null && selRow != null && myRow === selRow;
  }

  static isParentEditorMode(parent: any): boolean {
    return Boolean(
      (typeof parent?.isUIEditorMode === "function"
        ? parent.isUIEditorMode()
        : parent?.isUIEditorMode) || parent?.isLayoutCustomizing,
    );
  }

  static isParentCustomizing(parent: any): boolean {
    return Boolean(parent?.isLayoutCustomizing);
  }

  static isExpandWithContentRuntime(
    widget: AbsoluteWidgetNode | null | undefined,
    parent: any,
  ): boolean {
    return (
      !this.isParentCustomizing(parent) &&
      Boolean(widget?.customSettings?.["expandWithContent"])
    );
  }
}
