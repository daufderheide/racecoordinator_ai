import { ICustomHeat, ICustomRotation } from "@app/proto/antigravity";

import {
  applyGridDrop,
  buildRoundRobinHeats,
  gridKeyAction,
  heatSitsOut,
  isTypingTarget,
  moveGridCell,
  nextGridCell,
  placeDriverInLanes,
  RotationGridController,
  RotationGridHost,
  swapGridCells,
} from "./rotation-grid.helper";

function heats(...rows: number[][]): ICustomHeat[] {
  return rows.map((driverIndices) => ({ driverIndices, group: 0, step: 1 }));
}

function key(
  k: string,
  target: EventTarget | null = null,
  mods = {},
): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key: k, ...mods });
  if (target) Object.defineProperty(event, "target", { value: target });
  return event;
}

describe("rotation-grid.helper", () => {
  describe("placeDriverInLanes", () => {
    it("places a driver in an empty lane", () => {
      const lanes = [1, 0, 3, 4];
      placeDriverInLanes(lanes, 1, 2);
      expect(lanes).toEqual([1, 2, 3, 4]);
    });

    it("swaps when the driver is already in the heat", () => {
      const lanes = [1, 2, 3, 4];
      placeDriverInLanes(lanes, 0, 3);
      expect(lanes).toEqual([3, 2, 1, 4]);
    });

    it("moves a driver into an empty lane and empties its old lane", () => {
      const lanes = [1, 2, 0, 4];
      placeDriverInLanes(lanes, 2, 1);
      expect(lanes).toEqual([0, 2, 1, 4]);
    });

    it("swaps step-ups like drivers", () => {
      const lanes = [-1, 2, -2, 4];
      placeDriverInLanes(lanes, 0, -2);
      expect(lanes).toEqual([-2, 2, -1, 4]);
    });

    it("empties a lane with 0 without touching other lanes", () => {
      const lanes = [0, 2, 3, 0];
      placeDriverInLanes(lanes, 1, 0);
      expect(lanes).toEqual([0, 0, 3, 0]);
    });
  });

  describe("swapGridCells", () => {
    it("swaps two lanes of one heat", () => {
      const h = heats([1, 2, 3, 4]);
      expect(
        swapGridCells(h, { heat: 0, lane: 0 }, { heat: 0, lane: 3 }),
      ).toBeTrue();
      expect(h[0].driverIndices).toEqual([4, 2, 3, 1]);
    });

    it("swaps across heats", () => {
      const h = heats([1, 2, 3, 4], [5, 6, 7, 8]);
      swapGridCells(h, { heat: 0, lane: 1 }, { heat: 1, lane: 2 });
      expect(h[0].driverIndices).toEqual([1, 7, 3, 4]);
      expect(h[1].driverIndices).toEqual([5, 6, 2, 8]);
    });

    it("applies the in-heat swap rule on both sides across heats", () => {
      // Driver 2 is dragged onto heat 2 lane 1, where driver 3 sits; heat 2
      // already has driver 2 in lane 4, and heat 1 already has driver 3.
      const h = heats([1, 2, 3, 4], [4, 3, 1, 2]);
      swapGridCells(h, { heat: 0, lane: 1 }, { heat: 1, lane: 1 });
      expect(h[1].driverIndices).toEqual([4, 2, 1, 3]);
      expect(h[0].driverIndices).toEqual([1, 3, 2, 4]);
    });

    it("refuses the same cell and missing heats", () => {
      const h = heats([1, 2]);
      expect(
        swapGridCells(h, { heat: 0, lane: 0 }, { heat: 0, lane: 0 }),
      ).toBeFalse();
      expect(
        swapGridCells(h, { heat: 0, lane: 0 }, { heat: 3, lane: 0 }),
      ).toBeFalse();
    });
  });

  describe("applyGridDrop", () => {
    it("places a palette driver with the swap rule", () => {
      const h = heats([1, 2, 3, 4]);
      expect(applyGridDrop(h, { value: 4 }, { heat: 0, lane: 0 })).toBeTrue();
      expect(h[0].driverIndices).toEqual([4, 2, 3, 1]);
    });

    it("swaps when a cell is dropped", () => {
      const h = heats([1, 2, 3, 4]);
      applyGridDrop(h, { cell: { heat: 0, lane: 1 } }, { heat: 0, lane: 2 });
      expect(h[0].driverIndices).toEqual([1, 3, 2, 4]);
    });

    it("creates the lanes array when a heat has none", () => {
      const h: ICustomHeat[] = [{}];
      applyGridDrop(h, { value: 2 }, { heat: 0, lane: 1 });
      expect(h[0].driverIndices![1]).toBe(2);
    });

    it("ignores drops without a source value or heat", () => {
      expect(applyGridDrop(heats([1]), {}, { heat: 0, lane: 0 })).toBeFalse();
      expect(
        applyGridDrop(heats([1]), { value: 1 }, { heat: 2, lane: 0 }),
      ).toBeFalse();
    });
  });

  describe("buildRoundRobinHeats", () => {
    it("builds n heats with ((i + li) % n) + 1", () => {
      const result = buildRoundRobinHeats(6, 4).map((h) => h.driverIndices);
      expect(result).toEqual([
        [1, 2, 3, 4],
        [2, 3, 4, 5],
        [3, 4, 5, 6],
        [4, 5, 6, 1],
        [5, 6, 1, 2],
        [6, 1, 2, 3],
      ]);
    });

    it("leaves lanes past the driver count empty", () => {
      const result = buildRoundRobinHeats(2, 4).map((h) => h.driverIndices);
      expect(result).toEqual([
        [1, 2, 0, 0],
        [2, 1, 0, 0],
      ]);
    });

    it("gives every driver every lane exactly once when n equals the lanes", () => {
      const result = buildRoundRobinHeats(4, 4);
      for (let lane = 0; lane < 4; lane++) {
        const inLane = result.map((h) => h.driverIndices![lane]).sort();
        expect(inLane).toEqual([1, 2, 3, 4]);
      }
    });

    it("starts every heat in group 1, step 1, without boundaries", () => {
      buildRoundRobinHeats(3, 3).forEach((h) => {
        expect(h.group).toBe(0);
        expect(h.step).toBe(1);
        expect(h.isStepUpBoundary).toBeFalse();
      });
      expect(buildRoundRobinHeats(0, 4)).toEqual([]);
    });
  });

  describe("heatSitsOut", () => {
    it("lists the drivers not in the heat", () => {
      expect(heatSitsOut({ driverIndices: [1, 3, -1, 0] }, 5)).toEqual([
        2, 4, 5,
      ]);
      expect(heatSitsOut({}, 2)).toEqual([1, 2]);
      expect(heatSitsOut({ driverIndices: [1] }, null)).toEqual([]);
    });
  });

  describe("navigation", () => {
    it("advances to the next lane, then the next visible heat", () => {
      expect(nextGridCell({ heat: 0, lane: 1 }, [0, 1], 4)).toEqual({
        heat: 0,
        lane: 2,
      });
      expect(nextGridCell({ heat: 0, lane: 3 }, [0, 2], 4)).toEqual({
        heat: 2,
        lane: 0,
      });
      expect(nextGridCell({ heat: 2, lane: 3 }, [0, 2], 4)).toEqual({
        heat: 2,
        lane: 3,
      });
    });

    it("moves with arrow keys inside the grid", () => {
      const vis = [0, 1, 3];
      expect(moveGridCell({ heat: 1, lane: 0 }, "ArrowLeft", vis, 4)).toEqual({
        heat: 1,
        lane: 0,
      });
      expect(moveGridCell({ heat: 1, lane: 3 }, "ArrowRight", vis, 4)).toEqual({
        heat: 1,
        lane: 3,
      });
      expect(moveGridCell({ heat: 1, lane: 2 }, "ArrowDown", vis, 4)).toEqual({
        heat: 3,
        lane: 2,
      });
      expect(moveGridCell({ heat: 3, lane: 2 }, "ArrowDown", vis, 4)).toEqual({
        heat: 3,
        lane: 2,
      });
      expect(moveGridCell({ heat: 0, lane: 2 }, "ArrowUp", vis, 4)).toEqual({
        heat: 0,
        lane: 2,
      });
      expect(moveGridCell({ heat: 2, lane: 1 }, "ArrowDown", vis, 4)).toEqual({
        heat: 0,
        lane: 1,
      });
      expect(moveGridCell({ heat: 0, lane: 0 }, "Home", vis, 4)).toBeNull();
    });
  });

  describe("gridKeyAction", () => {
    it("maps keys to edits", () => {
      expect(gridKeyAction("3", false, 6, 3)).toEqual({
        kind: "place",
        value: 3,
      });
      expect(gridKeyAction("7", false, 6, 3)).toEqual({ kind: "ignore" });
      expect(gridKeyAction("2", true, 6, 3)).toEqual({
        kind: "place",
        value: -2,
      });
      expect(gridKeyAction("4", true, 6, 3)).toEqual({ kind: "ignore" });
      expect(gridKeyAction("s", false, 6, 3)).toEqual({ kind: "stepUp" });
      expect(gridKeyAction("Delete", false, 6, 3)).toEqual({ kind: "clear" });
      expect(gridKeyAction("Backspace", false, 6, 3)).toEqual({
        kind: "clear",
      });
      expect(gridKeyAction("Escape", false, 6, 3)).toEqual({ kind: "escape" });
      expect(gridKeyAction("ArrowUp", false, 6, 3)).toEqual({
        kind: "move",
        key: "ArrowUp",
      });
      expect(gridKeyAction("0", false, 6, 3)).toBeNull();
      expect(gridKeyAction("x", false, 6, 3)).toBeNull();
    });
  });

  describe("isTypingTarget", () => {
    it("is true inside inputs and custom selects only", () => {
      const input = document.createElement("input");
      const select = document.createElement("app-custom-select");
      const inner = document.createElement("span");
      select.appendChild(inner);
      expect(isTypingTarget(input)).toBeTrue();
      expect(isTypingTarget(inner)).toBeTrue();
      expect(isTypingTarget(document.createElement("div"))).toBeFalse();
      expect(isTypingTarget(null)).toBeFalse();
      expect(isTypingTarget(window)).toBeFalse();
    });
  });

  describe("RotationGridController", () => {
    let rotation: ICustomRotation;
    let host: jasmine.SpyObj<RotationGridHost>;
    let grid: RotationGridController;

    beforeEach(() => {
      rotation = { numDrivers: 4, heats: heats([1, 2, 3, 4], [2, 3, 4, 1]) };
      host = jasmine.createSpyObj<RotationGridHost>("host", [
        "rotation",
        "visibleHeats",
        "numLanes",
        "numStepUps",
        "commit",
      ]);
      host.rotation.and.callFake(() => rotation);
      host.visibleHeats.and.returnValue([0, 1]);
      host.numLanes.and.returnValue(4);
      host.numStepUps.and.returnValue(3);
      grid = new RotationGridController(host);
    });

    it("ignores keys without a selection", () => {
      expect(grid.handleKey(key("1"))).toBeFalse();
      expect(host.commit).not.toHaveBeenCalled();
    });

    it("types a driver, swaps it in the heat and advances", () => {
      grid.select(0, 0);
      expect(grid.handleKey(key("3"))).toBeTrue();
      expect(rotation.heats![0].driverIndices).toEqual([3, 2, 1, 4]);
      expect(grid.selected).toEqual({ heat: 0, lane: 1 });
      expect(host.commit).toHaveBeenCalledWith(rotation);
    });

    it("wraps to the next heat after the last lane", () => {
      grid.select(0, 3);
      grid.handleKey(key("4"));
      expect(grid.selected).toEqual({ heat: 1, lane: 0 });
    });

    it("types a step-up after s", () => {
      grid.select(1, 2);
      grid.handleKey(key("s"));
      expect(grid.stepUpPending).toBeTrue();
      grid.handleKey(key("2"));
      expect(rotation.heats![1].driverIndices![2]).toBe(-2);
      expect(grid.stepUpPending).toBeFalse();
    });

    it("empties with Delete and keeps the selection", () => {
      grid.select(1, 0);
      grid.handleKey(key("Delete"));
      expect(rotation.heats![1].driverIndices![0]).toBe(0);
      expect(grid.selected).toEqual({ heat: 1, lane: 0 });
      expect(host.commit).toHaveBeenCalled();
    });

    it("moves with arrows and deselects with Escape, without commits", () => {
      grid.select(0, 0);
      grid.handleKey(key("ArrowDown"));
      expect(grid.isSelected(1, 0)).toBeTrue();
      grid.handleKey(key("Escape"));
      expect(grid.selected).toBeNull();
      expect(host.commit).not.toHaveBeenCalled();
    });

    it("leaves keys alone while typing in a field or with modifiers", () => {
      grid.select(0, 0);
      expect(
        grid.handleKey(key("2", document.createElement("input"))),
      ).toBeFalse();
      expect(grid.handleKey(key("z", null, { ctrlKey: true }))).toBeFalse();
      expect(rotation.heats![0].driverIndices).toEqual([1, 2, 3, 4]);
    });

    it("does not place numbers above the driver count", () => {
      grid.select(0, 0);
      expect(grid.handleKey(key("9"))).toBeTrue();
      expect(rotation.heats![0].driverIndices).toEqual([1, 2, 3, 4]);
      expect(host.commit).not.toHaveBeenCalled();
    });

    it("drops a palette driver on a cell and commits", () => {
      const drag = new DragEvent("dragstart");
      grid.startDrag(drag, { value: 4 });
      const over = new DragEvent("dragover", { cancelable: true });
      grid.dragOver(over, { heat: 0, lane: 0 });
      expect(over.defaultPrevented).toBeTrue();
      expect(grid.isDropTarget(0, 0)).toBeTrue();
      grid.drop(new DragEvent("drop", { cancelable: true }), {
        heat: 0,
        lane: 0,
      });
      expect(rotation.heats![0].driverIndices).toEqual([4, 2, 3, 1]);
      expect(grid.selected).toEqual({ heat: 0, lane: 0 });
      expect(grid.drag).toBeNull();
      expect(host.commit).toHaveBeenCalledTimes(1);
    });

    it("swaps cells across heats on drop", () => {
      grid.startDrag(new DragEvent("dragstart"), {
        cell: { heat: 0, lane: 0 },
      });
      grid.drop(new DragEvent("drop", { cancelable: true }), {
        heat: 1,
        lane: 0,
      });
      expect(rotation.heats![1].driverIndices).toEqual([1, 3, 4, 2]);
      expect(rotation.heats![0].driverIndices).toEqual([2, 1, 3, 4]);
    });

    it("ignores drag-over and drop without a drag", () => {
      const over = new DragEvent("dragover", { cancelable: true });
      grid.dragOver(over, { heat: 0, lane: 0 });
      expect(over.defaultPrevented).toBeFalse();
      grid.drop(new DragEvent("drop"), { heat: 0, lane: 0 });
      expect(host.commit).not.toHaveBeenCalled();
    });
  });
});
