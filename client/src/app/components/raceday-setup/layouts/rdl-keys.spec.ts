import { fakeAsync, tick } from "@angular/core/testing";

import { focusLane, RdlKeys } from "./rdl-keys";

const drv = (id: string) => ({ entity_id: id }) as any;

function setup(poolIds = ["a", "b", "c"], racingIds: string[] = []) {
  const host: any = {
    selectedParticipants: racingIds.map(drv),
    toggleParticipantSelection: jasmine.createSpy("toggle"),
    swapParticipants: jasmine.createSpy("swap"),
    editParticipant: jasmine.createSpy("edit"),
  };
  let pool = poolIds.map(drv);
  const cleared = jasmine.createSpy("clear");
  const keys = new RdlKeys(
    () => host,
    () => pool,
    cleared,
  );
  return {
    host,
    keys,
    cleared,
    setPool: (ids: string[]) => (pool = ids.map(drv)),
  };
}

const key = (k: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent("keydown", { key: k, cancelable: true, ...init });

describe("RdlKeys", () => {
  describe("in the Find a driver box", () => {
    it("adds the first driver with Enter, keeping the search box", () => {
      const { host, keys } = setup();
      const input = document.createElement("input");
      const e = key("Enter");
      Object.defineProperty(e, "target", { value: input });
      keys.onSearchKey(e);
      expect(e.defaultPrevented).toBeTrue();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(
        jasmine.objectContaining({ entity_id: "a" }),
        false,
        input,
      );
    });

    it("moves the pick with Up/Down and stays inside the list", () => {
      const { keys } = setup();
      expect(keys.isActive(0)).toBeTrue();
      keys.onSearchKey(key("ArrowDown"));
      keys.onSearchKey(key("ArrowDown"));
      keys.onSearchKey(key("ArrowDown"));
      expect(keys.isActive(2)).toBeTrue();
      keys.onSearchKey(key("ArrowUp"));
      expect(keys.isActive(1)).toBeTrue();
      for (let i = 0; i < 4; i++) keys.onSearchKey(key("ArrowUp"));
      expect(keys.isActive(0)).toBeTrue();
    });

    it("adds the picked driver, then the pick stays in place", () => {
      const { host, keys } = setup();
      keys.onSearchKey(key("ArrowDown"));
      keys.onSearchKey(key("Enter"));
      expect(
        host.toggleParticipantSelection.calls.argsFor(0)[0].entity_id,
      ).toBe("b");
      expect(keys.active).toBe(1);
    });

    it("adds everyone shown with Shift+Enter or Ctrl+Enter", () => {
      const { host, keys } = setup();
      keys.onSearchKey(key("Enter", { shiftKey: true }));
      expect(host.toggleParticipantSelection).toHaveBeenCalledTimes(3);
      host.toggleParticipantSelection.calls.reset();
      keys.onSearchKey(key("Enter", { ctrlKey: true }));
      expect(host.toggleParticipantSelection).toHaveBeenCalledTimes(3);
      expect(keys.active).toBe(0);
    });

    it("clears the search with Esc and starts again at the top", () => {
      const { keys, cleared } = setup();
      keys.onSearchKey(key("ArrowDown"));
      keys.onSearchKey(key("Escape"));
      expect(cleared).toHaveBeenCalled();
      expect(keys.active).toBe(0);
      keys.onSearchKey(key("ArrowDown"));
      keys.onSearchChanged();
      expect(keys.active).toBe(0);
    });

    it("edits the picked driver with Ctrl+E (or Cmd+E)", () => {
      const { host, keys } = setup();
      keys.onSearchKey(key("ArrowDown"));
      keys.onSearchKey(key("e", { ctrlKey: true }));
      expect(host.editParticipant).toHaveBeenCalledWith(
        jasmine.objectContaining({ entity_id: "b" }),
      );
      keys.onSearchKey(key("E", { metaKey: true }));
      expect(host.editParticipant).toHaveBeenCalledTimes(2);
    });

    it("does nothing on an empty list or other keys", () => {
      const { host, keys, setPool } = setup();
      setPool([]);
      keys.onSearchKey(key("Enter"));
      keys.onSearchKey(key("e", { ctrlKey: true }));
      keys.onSearchKey(key("x"));
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
      expect(host.editParticipant).not.toHaveBeenCalled();
      expect(keys.isActive(0)).toBeTrue();
    });

    it("keeps the pick valid when the list gets shorter", () => {
      const { keys, setPool } = setup();
      keys.active = 2;
      setPool(["a"]);
      expect(keys.isActive(0)).toBeTrue();
    });
  });

  describe("on a lane", () => {
    it("takes the driver out with Delete, Backspace or Enter", () => {
      for (const k of ["Delete", "Backspace", "Enter"]) {
        const { host, keys } = setup([], ["a", "b"]);
        const e = key(k);
        keys.onLaneKey(e, 0, drv("a"));
        expect(e.defaultPrevented).toBeTrue();
        expect(host.toggleParticipantSelection).toHaveBeenCalledWith(
          jasmine.objectContaining({ entity_id: "a" }),
          true,
        );
      }
    });

    it("swaps lanes with Alt+Up/Down, not past the ends", () => {
      const { host, keys } = setup([], ["a", "b", "c"]);
      keys.onLaneKey(key("ArrowDown", { altKey: true }), 0, drv("a"));
      expect(host.swapParticipants).toHaveBeenCalledWith(0, 1);
      keys.onLaneKey(key("ArrowUp", { altKey: true }), 0, drv("a"));
      keys.onLaneKey(key("ArrowDown", { altKey: true }), 2, drv("c"));
      expect(host.swapParticipants).toHaveBeenCalledTimes(1);
    });

    it("only moves the keyboard with plain Up/Down", () => {
      const { host, keys } = setup([], ["a", "b"]);
      keys.onLaneKey(key("ArrowDown"), 0, drv("a"));
      expect(host.swapParticipants).not.toHaveBeenCalled();
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
    });

    it("edits the driver with Ctrl+E and ignores other keys", () => {
      const { host, keys } = setup([], ["a"]);
      keys.onLaneKey(key("e", { ctrlKey: true }), 0, drv("a"));
      expect(host.editParticipant).toHaveBeenCalled();
      keys.onLaneKey(key("q"), 0, drv("a"));
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
    });

    it("skips Ctrl+E when the page can't edit drivers", () => {
      const { host, keys } = setup([], ["a"]);
      delete host.editParticipant;
      const e = key("e", { ctrlKey: true });
      keys.onLaneKey(e, 0, drv("a"));
      expect(e.defaultPrevented).toBeFalse();
    });
  });

  describe("focusLane", () => {
    it("puts the keyboard on the lane after the redraw", fakeAsync(() => {
      const el = document.createElement("div");
      el.tabIndex = 0;
      el.setAttribute("data-rdl-lane", "3");
      document.body.appendChild(el);
      focusLane(3);
      tick();
      expect(document.activeElement).toBe(el);
      el.remove();
    }));

    it("does nothing for no lane", fakeAsync(() => {
      expect(() => {
        focusLane(-1);
        tick();
      }).not.toThrow();
    }));
  });
});
