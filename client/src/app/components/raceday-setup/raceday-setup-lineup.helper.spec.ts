import {
  emptyLaneSlots,
  moveParticipant,
  runSetupMenuAction,
  swapParticipants,
} from "./raceday-setup-lineup.helper";

function makeHost(list: string[], over: Record<string, unknown> = {}) {
  return {
    selectedParticipants: [...list],
    filteredRacingParticipants: [...list],
    selectedRace: undefined as any,
    tracks: [] as any[],
    saveSettings: jasmine.createSpy("saveSettings"),
    ...over,
  };
}

describe("raceday-setup-lineup helper", () => {
  describe("moveParticipant", () => {
    it("moves a driver to another lane and saves", () => {
      const host = makeHost(["a", "b", "c", "d"]);
      const before = host.selectedParticipants;
      moveParticipant(host, 3, 1);
      expect(host.selectedParticipants).toEqual(["a", "d", "b", "c"]);
      expect(host.selectedParticipants).not.toBe(before);
      expect(host.saveSettings).toHaveBeenCalledTimes(1);
    });

    it("moves down the list too", () => {
      const host = makeHost(["a", "b", "c"]);
      moveParticipant(host, 0, 2);
      expect(host.selectedParticipants).toEqual(["b", "c", "a"]);
    });

    it("clamps the target to the list", () => {
      const host = makeHost(["a", "b", "c"]);
      moveParticipant(host, 0, 10);
      expect(host.selectedParticipants).toEqual(["b", "c", "a"]);
      moveParticipant(host, 2, -5);
      expect(host.selectedParticipants).toEqual(["a", "b", "c"]);
    });

    it("ignores a source outside the list", () => {
      const host = makeHost(["a", "b"]);
      moveParticipant(host, 2, 0);
      moveParticipant(host, -1, 0);
      expect(host.selectedParticipants).toEqual(["a", "b"]);
      expect(host.saveSettings).not.toHaveBeenCalled();
    });
  });

  describe("swapParticipants", () => {
    it("swaps two lanes and saves", () => {
      const host = makeHost(["a", "b", "c"]);
      swapParticipants(host, 0, 2);
      expect(host.selectedParticipants).toEqual(["c", "b", "a"]);
      expect(host.saveSettings).toHaveBeenCalledTimes(1);
    });

    it("ignores an empty lane", () => {
      const host = makeHost(["a", "b"]);
      swapParticipants(host, 0, 5);
      expect(host.selectedParticipants).toEqual(["a", "b"]);
      expect(host.saveSettings).not.toHaveBeenCalled();
    });
  });

  describe("emptyLaneSlots", () => {
    it("numbers the free lanes after the drivers (4 lanes by default)", () => {
      expect(emptyLaneSlots(makeHost(["a"]))).toEqual([2, 3, 4]);
      expect(emptyLaneSlots(makeHost([]))).toEqual([1, 2, 3, 4]);
    });

    it("uses the selected race's track lanes", () => {
      const host = makeHost(["a", "b"], {
        selectedRace: { track_entity_id: "t" },
        tracks: [{ entity_id: "t", lanes: [{}, {}, {}, {}, {}, {}] }],
      });
      expect(emptyLaneSlots(host)).toEqual([3, 4, 5, 6]);
    });

    it("shows none when all lanes are full or overfull", () => {
      expect(emptyLaneSlots(makeHost(["a", "b", "c", "d"]))).toEqual([]);
      expect(emptyLaneSlots(makeHost(["a", "b", "c", "d", "e"]))).toEqual([]);
    });

    it("shows none while a search hides drivers", () => {
      const host = makeHost(["a", "b"], { filteredRacingParticipants: ["a"] });
      expect(emptyLaneSlots(host)).toEqual([]);
    });
  });

  describe("runSetupMenuAction", () => {
    it("runs the page method for a menu entry", () => {
      const host = jasmine.createSpyObj("host", [
        "openDriverManager",
        "openEloExplorer",
        "quit",
      ]);
      runSetupMenuAction(host, "drivers");
      runSetupMenuAction(host, "elo-explorer");
      runSetupMenuAction(host, "quit");
      expect(host.openDriverManager).toHaveBeenCalledTimes(1);
      expect(host.openEloExplorer).toHaveBeenCalledTimes(1);
      expect(host.quit).toHaveBeenCalledTimes(1);
    });

    it("does nothing for an entry the page doesn't handle", () => {
      const host = jasmine.createSpyObj("host", ["openDriverManager"]);
      expect(() => runSetupMenuAction(host, "race-day-setup")).not.toThrow();
      expect(host.openDriverManager).not.toHaveBeenCalled();
    });
  });
});
