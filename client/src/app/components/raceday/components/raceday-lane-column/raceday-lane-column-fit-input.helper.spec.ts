import { buildLaneColumnFitInputForCell } from "./raceday-lane-column-fit-input.helper";

describe("buildLaneColumnFitInputForCell", () => {
  it("copies what the text fitting needs from the cell", () => {
    const setMax = jasmine.createSpy("set");
    const cell: any = {
      columnKey: "driver.name",
      isHeaderWidget: false,
      isLastLaps: () => false,
      isImageProperty: () => false,
      isBadgeIndicatorColumn: false,
      isDriftImageMode: false,
      isPacingProperty: () => false,
      mainBadgeDisplayText: "",
      formattedValue: "Abby",
      cachedWidth: 120,
      cachedHeight: 40,
      settings: { fontSize: 12 },
      widget: () => ({ id: "w1" }),
      headerLabel: "NAME",
      getLastLaps: () => [1, 2, 3],
      isVerticalLapsFlow: true,
      hasTeamName: false,
      layoutOrientation: "vertical",
      hasLeftInsets: () => true,
      hasRightInsets: () => false,
      hasInset: (a: string) => a === "left",
      effectiveInsetFontSize: 9,
      maxVisibleLaps: { set: setMax },
    };
    const input = buildLaneColumnFitInputForCell(cell);
    expect(input.columnKey).toBe("driver.name");
    expect(input.formattedValue).toBe("Abby");
    expect(input.cachedWidth).toBe(120);
    expect(input.widget).toEqual({ id: "w1" } as any);
    expect(input.lastLapsLength).toBe(3);
    expect(input.isBadgeImageMode).toBeFalse();
    expect(input.hasLeftInsets).toBeTrue();
    expect(input.hasInset("left")).toBeTrue();
    expect(input.hasInset("right")).toBeFalse();
    input.setMaxVisibleLaps(4);
    expect(setMax).toHaveBeenCalledWith(4);
  });
});
