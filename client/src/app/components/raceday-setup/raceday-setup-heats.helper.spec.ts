import { fakeAsync, tick } from "@angular/core/testing";
import { of, Subject, throwError } from "rxjs";

import {
  firstHeatsOf,
  RacedaySetupHeatsHelper,
} from "./raceday-setup-heats.helper";

const heat = (heatNumber: number, ...seeds: number[]) => ({
  heatNumber,
  lanes: seeds.map((driverNumber, i) => ({ laneNumber: i + 1, driverNumber })),
});

describe("raceday-setup-heats.helper", () => {
  describe("firstHeatsOf", () => {
    it("finds each seed's first heat, not the order of the seeds", () => {
      // A plain round robin: the last seed is already in heat 2.
      expect(
        firstHeatsOf([heat(1, 1, 2), heat(2, 5, 1), heat(3, 4, 5)]),
      ).toEqual({
        1: { heat: 1, lane: 1 },
        2: { heat: 1, lane: 2 },
        5: { heat: 2, lane: 1 },
        4: { heat: 3, lane: 1 },
      });
    });

    it("skips empty lanes and step-up places", () => {
      expect(firstHeatsOf([heat(1, 0, -1, 1)])).toEqual({
        1: { heat: 1, lane: 3 },
      });
      expect(firstHeatsOf(undefined)).toEqual({});
    });
  });

  describe("RacedaySetupHeatsHelper", () => {
    function makeHost(count: number, over: Record<string, unknown> = {}): any {
      return {
        selectedRace: { entity_id: "r1" },
        races: [],
        selectedParticipants: Array.from({ length: count }, () => ({})),
        firstHeats: {},
        cdr: { markForCheck: jasmine.createSpy("markForCheck") },
        dataService: {
          generateHeats: jasmine
            .createSpy("generateHeats")
            .and.returnValue(of({ heats: [heat(1, 1, 2)] })),
        },
        ...over,
      };
    }
    const changed = (host: any) => {
      RacedaySetupHeatsHelper.onLineupOrRaceChanged(host);
      tick(150);
    };

    it("loads the heats of the selected race for the number of drivers", fakeAsync(() => {
      const host = makeHost(2);
      changed(host);
      expect(host.dataService.generateHeats).toHaveBeenCalledOnceWith("r1", 2);
      expect(host.firstHeats[2]).toEqual({ heat: 1, lane: 2 });
      expect(host.heatCount).toBe(1);
      expect(host.cdr.markForCheck).toHaveBeenCalled();
    }));

    it("asks once for quick changes, and not for a new order", fakeAsync(() => {
      const host = makeHost(1);
      RacedaySetupHeatsHelper.onLineupOrRaceChanged(host);
      host.selectedParticipants = [{}, {}, {}];
      changed(host);
      expect(host.dataService.generateHeats).toHaveBeenCalledOnceWith("r1", 3);
      host.selectedParticipants = [...host.selectedParticipants].reverse();
      changed(host);
      expect(host.dataService.generateHeats).toHaveBeenCalledTimes(1);
    }));

    it("shows nothing without drivers or when drivers pick their lanes", fakeAsync(() => {
      const host = makeHost(2);
      changed(host);
      host.selectedParticipants = [];
      changed(host);
      expect(host.firstHeats).toEqual({});

      const choice = makeHost(2, {
        selectedRace: { entity_id: "r2", driver_lane_selection: true },
      });
      changed(choice);
      expect(choice.dataService.generateHeats).not.toHaveBeenCalled();
    }));

    it("clears the old race's heats at once and ignores its late answer", fakeAsync(() => {
      const late = new Subject<any>();
      const host = makeHost(2);
      host.dataService.generateHeats.and.returnValue(late);
      changed(host);
      host.firstHeats = { 1: { heat: 9, lane: 9 } };
      host.heatCount = 5;
      host.selectedRace = { entity_id: "r2" };
      RacedaySetupHeatsHelper.onLineupOrRaceChanged(host);
      expect(host.firstHeats).toEqual({});
      expect(host.heatCount).toBe(0);
      late.next({ heats: [heat(7, 1)] });
      expect(host.firstHeats).toEqual({});
      expect(host.heatCount).toBe(0);
      RacedaySetupHeatsHelper.destroy(host);
    }));

    it("shows nothing on an error and tries again next time", fakeAsync(() => {
      const host = makeHost(2);
      host.dataService.generateHeats.and.returnValue(
        throwError(() => new Error("no")),
      );
      changed(host);
      expect(host.firstHeats).toEqual({});
      changed(host);
      expect(host.dataService.generateHeats).toHaveBeenCalledTimes(2);
    }));
  });
});
