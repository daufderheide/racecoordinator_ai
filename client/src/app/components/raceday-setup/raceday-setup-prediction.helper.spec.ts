import { fakeAsync, tick } from "@angular/core/testing";
import { of, Subject, throwError } from "rxjs";
import {
  PredictionSnapshot,
  PreviewPredictionResponse,
} from "@app/services/race-prediction.service";

import { RacedaySetupPredictionHelper } from "./raceday-setup-prediction.helper";

describe("RacedaySetupPredictionHelper", () => {
  const sampleSnap: PredictionSnapshot = {
    heat_index: 0,
    completed_laps: 0,
    win_probabilities: { d1: 0.65, d2: 0.35 },
    podium_probabilities: { d1: 1.0, d2: 1.0 },
    projected_standings: [
      {
        driver_id: "d1",
        driver_name: "Ann",
        projected_rank: 1,
        projected_laps: 25,
        projected_time_seconds: 95,
        win_probability: 0.65,
        podium_probability: 1.0,
        total_simulations: 1000,
      },
    ],
    heat_forecasts: [],
  };

  const sampleResponse: PreviewPredictionResponse = {
    snapshot: sampleSnap,
    is_demo: true,
    has_real_data: false,
    has_demo_data: true,
  };

  function makeHost(over: Record<string, unknown> = {}): any {
    return {
      selectedRace: { entity_id: "r1", name: "Sprint" },
      selectedEvent: undefined,
      races: [{ entity_id: "r1", name: "Sprint" }],
      selectedParticipants: [{ entity_id: "d1", name: "Ann" }],
      getParticipantUniqueId: (p: any) => "d_" + p.entity_id,
      preRacePrediction: null,
      preRacePredictionLoading: false,
      preRacePredictionMode: "auto",
      preRacePredictionIsDemo: false,
      preRaceHasRealData: false,
      preRaceHasDemoData: false,
      preRaceProjectionsActive: false,
      lastPreRacePredictionKey: "",
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
      racePredictionService: {
        previewPreRacePredictions: jasmine
          .createSpy("previewPreRacePredictions")
          .and.returnValue(of(sampleResponse)),
      },
      ...over,
    };
  }

  it("skips loading when inactive and loads immediately on activation", () => {
    const host = makeHost();
    RacedaySetupPredictionHelper.onLineupOrRaceChanged(host);
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).not.toHaveBeenCalled();

    RacedaySetupPredictionHelper.setActive(host, true);
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).toHaveBeenCalledWith("r1", ["d_d1"], "auto");
    expect(host.preRacePrediction).toEqual(sampleSnap);
    expect(host.preRacePredictionIsDemo).toBeTrue();
    expect(host.preRaceHasDemoData).toBeTrue();
    expect(host.preRaceHasRealData).toBeFalse();
    expect(host.preRacePredictionLoading).toBeFalse();
  });

  it("switches preview mode and reloads immediately", () => {
    const host = makeHost({ preRaceProjectionsActive: true });
    RacedaySetupPredictionHelper.setActive(host, true);
    RacedaySetupPredictionHelper.setMode(host, "demo");
    expect(host.preRacePredictionMode).toBe("demo");
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).toHaveBeenCalledWith("r1", ["d_d1"], "demo");
  });

  it("debounces lineup changes while active and resolves event's first race", fakeAsync(() => {
    const host = makeHost({
      selectedRace: undefined,
      selectedEvent: { entity_id: "e1", races: [{ raceId: "r2" }] },
      races: [{ entity_id: "r2", name: "Feature" }],
      preRaceProjectionsActive: true,
    });

    RacedaySetupPredictionHelper.onLineupOrRaceChanged(host);
    expect(host.preRacePredictionLoading).toBeTrue();
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).not.toHaveBeenCalled();

    tick(120);
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).toHaveBeenCalledWith("r2", ["d_d1"], "auto");
    expect(host.preRacePrediction).toEqual(sampleSnap);
    expect(host.preRacePredictionLoading).toBeFalse();
  }));

  it("clears predictions when drivers or race are missing", () => {
    const host = makeHost({
      preRacePrediction: sampleSnap,
      preRaceProjectionsActive: true,
      selectedParticipants: [],
    });
    RacedaySetupPredictionHelper.onLineupOrRaceChanged(host);
    expect(host.preRacePrediction).toBeNull();
    expect(host.preRacePredictionLoading).toBeFalse();
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).not.toHaveBeenCalled();
  });

  it("ignores stale responses if lineup changed while in flight", () => {
    const subject = new Subject<PredictionSnapshot | null>();
    const host = makeHost({
      racePredictionService: {
        previewPreRacePredictions: () => subject.asObservable(),
      },
    });

    RacedaySetupPredictionHelper.setActive(host, true);
    host.selectedParticipants = [{ entity_id: "d1" }, { entity_id: "d2" }];
    subject.next(sampleSnap);
    expect(host.preRacePrediction).toBeNull();
  });

  it("handles errors gracefully", () => {
    const host = makeHost({
      racePredictionService: {
        previewPreRacePredictions: () => throwError(() => new Error("boom")),
      },
    });
    RacedaySetupPredictionHelper.setActive(host, true);
    expect(host.preRacePrediction).toBeNull();
    expect(host.preRacePredictionLoading).toBeFalse();
  });

  it("forces recompute on refresh and cancels pending on destroy", fakeAsync(() => {
    const host = makeHost({ preRaceProjectionsActive: true });
    RacedaySetupPredictionHelper.setActive(host, true);
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).toHaveBeenCalledTimes(1);

    RacedaySetupPredictionHelper.refresh(host);
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).toHaveBeenCalledTimes(2);

    host.selectedParticipants = [{ entity_id: "d2" }];
    RacedaySetupPredictionHelper.onLineupOrRaceChanged(host);
    RacedaySetupPredictionHelper.destroy(host);
    tick(200);
    expect(
      host.racePredictionService.previewPreRacePredictions,
    ).toHaveBeenCalledTimes(2);
  }));
});
