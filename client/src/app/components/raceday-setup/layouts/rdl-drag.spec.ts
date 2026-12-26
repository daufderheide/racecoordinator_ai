import { RacedayLayoutHost } from "./raceday-layout";
import { RdlDrag } from "./rdl-drag";

interface FakeHost {
  selectedParticipants: any[];
  toggleParticipantSelection: jasmine.Spy;
  moveParticipant: jasmine.Spy;
  swapParticipants: jasmine.Spy;
}

/** A drag event with a real DataTransfer and a preventDefault spy. */
function dragEvent(): DragEvent {
  const event = new DragEvent("dragstart", {
    dataTransfer: new DataTransfer(),
    cancelable: true,
  });
  spyOn(event, "preventDefault").and.callThrough();
  return event;
}

describe("RdlDrag", () => {
  const a = { entity_id: "a" };
  const b = { entity_id: "b" };
  const c = { entity_id: "c" };
  const newcomer = { entity_id: "n" };
  let host: FakeHost;
  let drag: RdlDrag;

  beforeEach(() => {
    host = {
      selectedParticipants: [a, b, c],
      // Selecting adds the driver at the end, like the real page.
      toggleParticipantSelection: jasmine
        .createSpy("toggle")
        .and.callFake((p: any, isSelected: boolean) => {
          if (!isSelected) host.selectedParticipants.push(p);
          else
            host.selectedParticipants = host.selectedParticipants.filter(
              (x) => x !== p,
            );
        }),
      moveParticipant: jasmine.createSpy("moveParticipant"),
      swapParticipants: jasmine.createSpy("swapParticipants"),
    };
    drag = new RdlDrag(() => host as unknown as RacedayLayoutHost);
  });

  it("is idle at first", () => {
    expect(drag.dragging).toBeFalse();
    expect(drag.overSlot).toBe(-1);
    expect(drag.dropEdge).toBeNull();
    expect(drag.overPool).toBeFalse();
  });

  describe("starting a drag", () => {
    it("carries a driver from the list by id", () => {
      const e = dragEvent();
      drag.pool(e, newcomer as any);
      expect(drag.dragging).toBeTrue();
      expect(e.dataTransfer!.getData("text/plain")).toBe("n");
    });

    it("allows a move", () => {
      // A synthetic DataTransfer ignores effectAllowed, so use a plain one.
      const dataTransfer = { setData: jasmine.createSpy(), effectAllowed: "" };
      drag.pool({ dataTransfer } as unknown as DragEvent, newcomer as any);
      expect(dataTransfer.setData).toHaveBeenCalledWith("text/plain", "n");
      expect(dataTransfer.effectAllowed).toBe("move");
      dataTransfer.effectAllowed = "";
      drag.slot({ dataTransfer } as unknown as DragEvent, 1);
      expect(dataTransfer.effectAllowed).toBe("move");
    });

    it("carries a lane by its number", () => {
      const e = dragEvent();
      drag.slot(e, 2);
      expect(drag.dragging).toBeTrue();
      expect(e.dataTransfer!.getData("text/plain")).toBe("2");
    });

    it("copes with an event without dataTransfer", () => {
      expect(() => drag.pool({} as DragEvent, a as any)).not.toThrow();
      expect(drag.dragging).toBeTrue();
    });
  });

  describe("hovering lanes", () => {
    it("ignores hovering when nothing is dragged", () => {
      const e = dragEvent();
      drag.over(e, 1);
      expect(e.preventDefault).not.toHaveBeenCalled();
      expect(drag.overSlot).toBe(-1);
    });

    it("highlights the lane insertion edge under the pointer and allows the drop", () => {
      const row = document.createElement("div");
      spyOn(row, "getBoundingClientRect").and.returnValue({
        top: 100,
        bottom: 140,
        height: 40,
      } as DOMRect);

      drag.slot(dragEvent(), 0);
      const topHalf = new DragEvent("dragover", {
        clientX: 10,
        clientY: 110,
        cancelable: true,
      });
      Object.defineProperty(topHalf, "currentTarget", { value: row });
      spyOn(topHalf, "preventDefault").and.callThrough();
      drag.over(topHalf, 2);
      expect(topHalf.preventDefault).toHaveBeenCalled();
      expect(drag.overSlot).toBe(2);
      expect(drag.dropEdge).toBe("before");

      const bottomHalf = new DragEvent("dragover", {
        clientX: 10,
        clientY: 130,
        cancelable: true,
      });
      Object.defineProperty(bottomHalf, "currentTarget", { value: row });
      drag.over(bottomHalf, 2);
      expect(drag.overSlot).toBe(2);
      expect(drag.dropEdge).toBe("after");

      const altSwap = new DragEvent("dragover", {
        clientX: 10,
        clientY: 130,
        altKey: true,
        cancelable: true,
      });
      drag.over(altSwap, 2);
      expect(drag.overSlot).toBe(2);
      expect(drag.dropEdge).toBe("swap");
    });

    it("suppresses highlight on no-op adjacent edges", () => {
      const row = document.createElement("div");
      spyOn(row, "getBoundingClientRect").and.returnValue({
        top: 100,
        bottom: 140,
        height: 40,
      } as DOMRect);

      drag.slot(dragEvent(), 1);
      // Bottom half of lane 0 inserts at 1 (no-op for lane 1)
      const beforeSelf = new DragEvent("dragover", {
        clientX: 10,
        clientY: 130,
        cancelable: true,
      });
      Object.defineProperty(beforeSelf, "currentTarget", { value: row });
      drag.over(beforeSelf, 0);
      expect(drag.overSlot).toBe(-1);
      expect(drag.dropEdge).toBeNull();
    });

    it("clears the highlight only when leaving the highlighted lane", () => {
      drag.slot(dragEvent(), 0);
      drag.over(dragEvent(), 2);
      drag.leave(1);
      expect(drag.overSlot).toBe(2);
      drag.leave(2);
      expect(drag.overSlot).toBe(-1);
      expect(drag.dropEdge).toBeNull();
    });

    it("resolves gaps between lanes, above the first lane, and below the last lane by pointer Y", () => {
      const container = document.createElement("div");
      const makeLane = (idx: number, top: number, bottom: number) => {
        const el = document.createElement("div");
        el.setAttribute("data-rdl-lane", String(idx));
        spyOn(el, "getBoundingClientRect").and.returnValue({
          top,
          bottom,
          height: bottom - top,
        } as DOMRect);
        container.appendChild(el);
        return el;
      };
      makeLane(0, 100, 134);
      makeLane(1, 138, 172);
      makeLane(2, 176, 210);

      const overContainerAt = (clientY: number, altKey = false) => {
        const ev = new DragEvent("dragover", {
          clientX: 50,
          clientY,
          altKey,
          cancelable: true,
        });
        Object.defineProperty(ev, "currentTarget", { value: container });
        return ev;
      };

      drag.pool(dragEvent(), newcomer as any);

      // Above first lane -> top of list
      drag.over(overContainerAt(90), 3);
      expect(drag.overSlot).toBe(0);
      expect(drag.dropEdge).toBe("before");

      // Upper half of 4px gap between lane 0 (134) and lane 1 (138) -> after lane 0
      drag.over(overContainerAt(135), 3);
      expect(drag.overSlot).toBe(0);
      expect(drag.dropEdge).toBe("after");

      // Lower half of 4px gap between lane 0 and lane 1 -> before lane 1
      drag.over(overContainerAt(137), 3);
      expect(drag.overSlot).toBe(1);
      expect(drag.dropEdge).toBe("before");

      // Below last lane -> bottom of list
      drag.over(overContainerAt(240), 3);
      expect(drag.overSlot).toBe(2);
      expect(drag.dropEdge).toBe("after");

      // Alt-hover in gap between lane 0 and lane 1 swaps with closer lane
      drag.slot(dragEvent(), 2);
      drag.over(overContainerAt(135, true), 3);
      expect(drag.overSlot).toBe(0);
      expect(drag.dropEdge).toBe("swap");
      drag.over(overContainerAt(137, true), 3);
      expect(drag.overSlot).toBe(1);
      expect(drag.dropEdge).toBe("swap");
    });

    it("keeps highlight when dragleave stays inside the container and clears when leaving it", () => {
      const box = document.createElement("div");
      const lane = document.createElement("div");
      const child = document.createElement("span");
      const outside = document.createElement("div");
      lane.appendChild(child);
      box.appendChild(lane);
      spyOn(box, "getBoundingClientRect").and.returnValue({
        left: 0,
        right: 300,
        top: 100,
        bottom: 300,
        width: 300,
        height: 200,
      } as DOMRect);

      const scopedDrag = new RdlDrag(
        () => host as unknown as RacedayLayoutHost,
        () => box,
      );
      scopedDrag.pool(dragEvent(), newcomer as any);
      scopedDrag.over(dragEvent(), 1);

      // Moving to a child inside the container does not clear highlight
      const toChild = new DragEvent("dragleave", {
        clientX: 50,
        clientY: 150,
      });
      Object.defineProperty(toChild, "relatedTarget", { value: child });
      Object.defineProperty(toChild, "currentTarget", { value: lane });
      scopedDrag.leave(1, toChild);
      expect(scopedDrag.overSlot).toBe(1);
      expect(scopedDrag.dropEdge).toBe("before");

      // Null relatedTarget but coordinates still inside container keeps highlight
      const nullInside = new DragEvent("dragleave", {
        clientX: 50,
        clientY: 150,
      });
      Object.defineProperty(nullInside, "currentTarget", { value: lane });
      scopedDrag.leave(1, nullInside);
      expect(scopedDrag.overSlot).toBe(1);

      // Leaving to an element outside the container clears highlight
      const toOutside = new DragEvent("dragleave", {
        clientX: 50,
        clientY: 50,
      });
      Object.defineProperty(toOutside, "relatedTarget", { value: outside });
      Object.defineProperty(toOutside, "currentTarget", { value: box });
      scopedDrag.leaveContainer(toOutside);
      expect(scopedDrag.overSlot).toBe(-1);
      expect(scopedDrag.dropEdge).toBeNull();
    });
  });

  describe("dropping on a lane", () => {
    it("adds a driver from the list and moves them after a lane when dropped on its bottom half", () => {
      const row = document.createElement("div");
      spyOn(row, "getBoundingClientRect").and.returnValue({
        top: 100,
        bottom: 140,
        height: 40,
      } as DOMRect);
      const drop = new DragEvent("drop", {
        clientX: 10,
        clientY: 135,
        cancelable: true,
      });
      Object.defineProperty(drop, "currentTarget", { value: row });

      drag.pool(dragEvent(), newcomer as any);
      drag.drop(drop, 1);
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(
        newcomer as any,
        false,
      );
      expect(host.moveParticipant).toHaveBeenCalledWith(3, 2);
      expect(drag.dragging).toBeFalse();
    });

    it("leaves a driver at the end when dropped on a later empty lane", () => {
      drag.pool(dragEvent(), newcomer as any);
      drag.drop(dragEvent(), 5);
      expect(host.toggleParticipantSelection).toHaveBeenCalled();
      expect(host.moveParticipant).not.toHaveBeenCalled();
    });

    it("does not move a driver who could not be added", () => {
      host.toggleParticipantSelection.and.stub();
      drag.pool(dragEvent(), newcomer as any);
      drag.drop(dragEvent(), 0);
      expect(host.moveParticipant).not.toHaveBeenCalled();
    });

    it("moves a driver into the target position on drop (before or after midpoint)", () => {
      const row = document.createElement("div");
      spyOn(row, "getBoundingClientRect").and.returnValue({
        top: 100,
        bottom: 140,
        height: 40,
      } as DOMRect);

      // Drag lane 0 onto the top half of lane 2 -> insert before 2 (moves 0 -> 1)
      drag.slot(dragEvent(), 0);
      const dropBefore = new DragEvent("drop", {
        clientX: 10,
        clientY: 110,
        cancelable: true,
      });
      Object.defineProperty(dropBefore, "currentTarget", { value: row });
      drag.drop(dropBefore, 2);
      expect(host.moveParticipant).toHaveBeenCalledWith(0, 1);
      expect(host.swapParticipants).not.toHaveBeenCalled();

      // Drag lane 0 onto the bottom half of lane 2 -> insert after 2 (moves 0 -> 2)
      host.moveParticipant.calls.reset();
      drag.slot(dragEvent(), 0);
      const dropAfter = new DragEvent("drop", {
        clientX: 10,
        clientY: 135,
        cancelable: true,
      });
      Object.defineProperty(dropAfter, "currentTarget", { value: row });
      drag.drop(dropAfter, 2);
      expect(host.moveParticipant).toHaveBeenCalledWith(0, 2);
      expect(host.swapParticipants).not.toHaveBeenCalled();

      // Drag lane 2 onto the bottom half of lane 0 -> insert after 0 (moves 2 -> 1)
      host.moveParticipant.calls.reset();
      drag.slot(dragEvent(), 2);
      const dropAfterFirst = new DragEvent("drop", {
        clientX: 10,
        clientY: 135,
        cancelable: true,
      });
      Object.defineProperty(dropAfterFirst, "currentTarget", { value: row });
      drag.drop(dropAfterFirst, 0);
      expect(host.moveParticipant).toHaveBeenCalledWith(2, 1);
    });

    it("swaps two filled lanes when Alt is held on drop", () => {
      drag.slot(dragEvent(), 0);
      const altDrop = new DragEvent("drop", {
        altKey: true,
        cancelable: true,
      });
      drag.drop(altDrop, 2);
      expect(host.swapParticipants).toHaveBeenCalledWith(0, 2);
      expect(host.moveParticipant).not.toHaveBeenCalled();
    });

    it("moves a driver onto an empty lane to the last place", () => {
      drag.slot(dragEvent(), 0);
      drag.drop(dragEvent(), 3);
      expect(host.moveParticipant).toHaveBeenCalledWith(0, 2);
      expect(host.swapParticipants).not.toHaveBeenCalled();
    });

    it("does nothing when a lane is dropped on itself or an adjacent no-op edge", () => {
      drag.slot(dragEvent(), 1);
      drag.drop(dragEvent(), 1);
      drag.slot(dragEvent(), 1);
      drag.drop(dragEvent(), 2);
      expect(host.swapParticipants).not.toHaveBeenCalled();
      expect(host.moveParticipant).not.toHaveBeenCalled();
    });

    it("does nothing when nothing was dragged", () => {
      const e = dragEvent();
      drag.drop(e, 1);
      expect(e.preventDefault).toHaveBeenCalled();
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
      expect(host.swapParticipants).not.toHaveBeenCalled();
    });

    it("clears the highlight after the drop", () => {
      drag.slot(dragEvent(), 0);
      drag.over(dragEvent(), 2);
      drag.drop(dragEvent(), 2);
      expect(drag.overSlot).toBe(-1);
      expect(drag.dropEdge).toBeNull();
    });

    it("scrolls the dropped lane into view after pool drop, slot move, and slot swap", async () => {
      const box = document.createElement("div");
      const laneElements = [0, 1, 2, 3].map((idx) => {
        const el = document.createElement("div");
        el.setAttribute("data-rdl-lane", String(idx));
        spyOn(el, "scrollIntoView");
        box.appendChild(el);
        return el;
      });

      const scopedDrag = new RdlDrag(
        () => host as unknown as RacedayLayoutHost,
        () => box,
      );

      // Pool drop at the end (index 3)
      scopedDrag.pool(dragEvent(), newcomer as any);
      scopedDrag.drop(dragEvent(), 3);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(laneElements[3].scrollIntoView).toHaveBeenCalledWith({
        block: "nearest",
      });

      // Slot move to index 0 (top) with onScrollNeeded + flushPendingScroll
      const onScrollNeeded = jasmine.createSpy("onScrollNeeded");
      const deferredDrag = new RdlDrag(
        () => host as unknown as RacedayLayoutHost,
        () => box,
        onScrollNeeded,
      );
      (laneElements[0].scrollIntoView as jasmine.Spy).calls.reset();
      deferredDrag.slot(dragEvent(), 2);
      deferredDrag.drop(dragEvent(), 0);
      expect(onScrollNeeded).toHaveBeenCalled();
      expect(laneElements[0].scrollIntoView).not.toHaveBeenCalled();
      deferredDrag.flushPendingScroll();
      expect(laneElements[0].scrollIntoView).toHaveBeenCalledWith({
        block: "nearest",
      });

      // Alt-swap with lane 2 scrolls lane 2 into view
      (laneElements[2].scrollIntoView as jasmine.Spy).calls.reset();
      deferredDrag.slot(dragEvent(), 0);
      deferredDrag.drop(
        new DragEvent("drop", { altKey: true, cancelable: true }),
        2,
      );
      deferredDrag.flushPendingScroll();
      expect(laneElements[2].scrollIntoView).toHaveBeenCalledWith({
        block: "nearest",
      });
    });
  });

  describe("dragging a lane back onto the list", () => {
    it("shows the list as a drop target only for lanes", () => {
      drag.pool(dragEvent(), newcomer as any);
      const e1 = dragEvent();
      drag.overList(e1);
      expect(drag.overPool).toBeFalse();
      expect(e1.preventDefault).not.toHaveBeenCalled();

      drag.slot(dragEvent(), 1);
      const e2 = dragEvent();
      drag.overList(e2);
      expect(drag.overPool).toBeTrue();
      expect(e2.preventDefault).toHaveBeenCalled();

      drag.leaveList();
      expect(drag.overPool).toBeFalse();
    });

    it("takes the lane's driver out", () => {
      drag.slot(dragEvent(), 1);
      drag.dropOnList(dragEvent());
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(
        b as any,
        true,
      );
      expect(drag.dragging).toBeFalse();
    });

    it("ignores a driver from the list dropped back on the list", () => {
      drag.pool(dragEvent(), newcomer as any);
      const e = dragEvent();
      drag.dropOnList(e);
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
      expect(e.preventDefault).not.toHaveBeenCalled();
      expect(drag.dragging).toBeFalse();
    });

    it("ignores an empty lane index", () => {
      drag.slot(dragEvent(), 7);
      drag.dropOnList(dragEvent());
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
    });
  });

  it("end() resets everything", () => {
    drag.slot(dragEvent(), 0);
    drag.over(dragEvent(), 1);
    drag.overList(dragEvent());
    drag.end();
    expect(drag.dragging).toBeFalse();
    expect(drag.overSlot).toBe(-1);
    expect(drag.overPool).toBeFalse();
  });

  describe("autoScroll during drag", () => {
    let box: HTMLElement;
    let rafCallbacks: FrameRequestCallback[];
    let rafSpy: jasmine.Spy;
    let cancelSpy: jasmine.Spy;

    beforeEach(() => {
      box = document.createElement("div");
      box.className = "rdl-lanes-fit";
      box.style.height = "200px";
      box.style.overflowY = "auto";
      const content = document.createElement("div");
      content.style.height = "600px";
      box.appendChild(content);
      spyOn(box, "getBoundingClientRect").and.returnValue({
        top: 100,
        bottom: 300,
        left: 0,
        right: 300,
        height: 200,
        width: 300,
        x: 0,
        y: 100,
        toJSON: () => ({}),
      });
      document.body.appendChild(box);
      box.scrollTop = 100;

      rafCallbacks = [];
      rafSpy = spyOn(window, "requestAnimationFrame").and.callFake((cb) => {
        rafCallbacks.push(cb);
        return rafCallbacks.length;
      });
      cancelSpy = spyOn(window, "cancelAnimationFrame");

      drag = new RdlDrag(
        () => host as unknown as RacedayLayoutHost,
        () => box,
      );
    });

    afterEach(() => {
      drag.end();
      box.remove();
    });

    const overAt = (clientX: number, clientY: number) =>
      new DragEvent("dragover", {
        clientX,
        clientY,
        cancelable: true,
      });

    it("scrolls down when dragging near the bottom edge and stops in the middle", () => {
      drag.slot(dragEvent(), 0);
      drag.over(overAt(100, 295), 5);
      expect(rafSpy).toHaveBeenCalledTimes(1);

      rafCallbacks.shift()!(16);
      expect(box.scrollTop).toBeGreaterThan(100);

      // Moving into the middle deadzone stops the loop
      drag.over(overAt(100, 200), 3);
      expect(cancelSpy).toHaveBeenCalled();
    });

    it("scrolls up when dragging near the top edge and stops at scrollTop 0", () => {
      drag.slot(dragEvent(), 10);
      box.scrollTop = 10;
      drag.over(overAt(100, 105), 1);
      expect(rafSpy).toHaveBeenCalledTimes(1);

      rafCallbacks.shift()!(16);
      expect(box.scrollTop).toBe(0);
      // Next frame stops cleanly because scrollTop is 0
      rafCallbacks.shift()?.(32);
      expect(box.scrollTop).toBe(0);
    });

    it("stops auto-scrolling on drag leave outside container, overList, or drop", () => {
      drag.slot(dragEvent(), 0);
      drag.over(overAt(100, 295), 5);
      expect(rafSpy).toHaveBeenCalledTimes(1);

      // Leaving to an unrelated outside point cancels auto-scroll
      drag.leaveScroll(overAt(-10, 200));
      expect(cancelSpy).toHaveBeenCalled();

      // Re-enter bottom edge then drop stops it
      cancelSpy.calls.reset();
      drag.over(overAt(100, 295), 5);
      drag.drop(dragEvent(), 5);
      expect(cancelSpy).toHaveBeenCalled();
    });

    it("ignores spurious (0, 0) dragover coordinates", () => {
      drag.slot(dragEvent(), 0);
      drag.over(overAt(0, 0), 1);
      expect(rafSpy).not.toHaveBeenCalled();
    });
  });
});
