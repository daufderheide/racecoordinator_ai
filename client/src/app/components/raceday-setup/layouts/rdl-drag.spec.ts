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

    it("highlights the lane under the pointer and allows the drop", () => {
      drag.slot(dragEvent(), 0);
      const e = dragEvent();
      drag.over(e, 2);
      expect(e.preventDefault).toHaveBeenCalled();
      expect(drag.overSlot).toBe(2);
    });

    it("clears the highlight only when leaving the highlighted lane", () => {
      drag.slot(dragEvent(), 0);
      drag.over(dragEvent(), 2);
      drag.leave(1);
      expect(drag.overSlot).toBe(2);
      drag.leave(2);
      expect(drag.overSlot).toBe(-1);
    });
  });

  describe("dropping on a lane", () => {
    it("adds a driver from the list and moves them to that lane", () => {
      drag.pool(dragEvent(), newcomer as any);
      drag.drop(dragEvent(), 1);
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(
        newcomer as any,
        false,
      );
      expect(host.moveParticipant).toHaveBeenCalledWith(3, 1);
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

    it("swaps two filled lanes", () => {
      drag.slot(dragEvent(), 0);
      drag.drop(dragEvent(), 2);
      expect(host.swapParticipants).toHaveBeenCalledWith(0, 2);
      expect(host.moveParticipant).not.toHaveBeenCalled();
    });

    it("moves a driver onto an empty lane to the last place", () => {
      drag.slot(dragEvent(), 0);
      drag.drop(dragEvent(), 3);
      expect(host.moveParticipant).toHaveBeenCalledWith(0, 2);
      expect(host.swapParticipants).not.toHaveBeenCalled();
    });

    it("does nothing when a lane is dropped on itself", () => {
      drag.slot(dragEvent(), 1);
      drag.drop(dragEvent(), 1);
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
});
