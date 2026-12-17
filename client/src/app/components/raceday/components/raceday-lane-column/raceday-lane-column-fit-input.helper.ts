import type { LaneColumnFitInput } from "./raceday-lane-column-fit.helper";

/**
 * Everything the text fitting needs from a lane column cell, read from the
 * cell (its getters are remembered per check pass, so this is cheap).
 */
export function buildLaneColumnFitInputForCell(cell: any): LaneColumnFitInput {
  return {
    columnKey: cell.columnKey,
    isHeaderWidget: cell.isHeaderWidget,
    isLastLaps: cell.isLastLaps(),
    isImageProperty: cell.isImageProperty(),
    isBadgeImageMode: cell.isBadgeIndicatorColumn && cell.isDriftImageMode,
    isPacingProperty: cell.isPacingProperty(),
    isBadgeIndicatorColumn: cell.isBadgeIndicatorColumn,
    mainBadgeDisplayText: cell.mainBadgeDisplayText,
    formattedValue: cell.formattedValue,
    cachedWidth: cell.cachedWidth,
    cachedHeight: cell.cachedHeight,
    settings: cell.settings,
    widget: cell.widget(),
    headerLabel: cell.headerLabel,
    lastLapsLength: cell.getLastLaps().length,
    isVerticalLapsFlow: cell.isVerticalLapsFlow,
    hasTeamName: cell.hasTeamName,
    layoutOrientation: cell.layoutOrientation,
    hasLeftInsets: cell.hasLeftInsets(),
    hasRightInsets: cell.hasRightInsets(),
    hasInset: (anchor: string) => cell.hasInset(anchor),
    effectiveInsetFontSize: cell.effectiveInsetFontSize,
    setMaxVisibleLaps: (count: number | undefined) =>
      cell.maxVisibleLaps.set(count),
  };
}
