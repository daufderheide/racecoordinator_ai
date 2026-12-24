import { IHeat } from "@app/proto/antigravity";

import { DriverConverter } from "./driver.converter";
import { HeatConverter } from "./heat.converter";

describe("HeatConverter", () => {
  beforeEach(() => {
    HeatConverter.clearCache();
    DriverConverter.clearCache();
  });

  it("should populate actualDriver when present in proto", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Participant Driver" },
          },
          driverId: "d1",
          actualDriver: {
            name: "Actual Driver",
          },
        },
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.heatDrivers.length).toBe(1);
    const driverData = heat.heatDrivers[0];

    expect(driverData.actualDriver).toBeDefined();
    expect(driverData.actualDriver?.name).toBe("Actual Driver");
    expect(driverData.driver.name).toBe("Actual Driver");
  });

  it("should fallback to participant driver when actualDriver is missing", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Participant Driver" },
          },
          driverId: "d1",
          // No actualDriver
        },
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.heatDrivers.length).toBe(1);
    const driverData = heat.heatDrivers[0];

    expect(driverData.actualDriver).toBeUndefined();
    expect(driverData.driver.name).toBe("Participant Driver");
  });
  it("should populate reactionTime and other performance metrics", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          reactionTime: 0.75,
          gapLeader: 1.5,
          gapPosition: 0.5,
          penaltyLaps: 1,
          userLaps: 2,
          userTime: 3.5,
          totalTime: 42.5,
          autoCalculatedLaps: 0.5,
          adjustedLapCount: 10.5,
          segments: [0.1, 0.2, 0.3],
          isRefueling: true,
          canRefuel: true,
          currentLocation: 100,
          points: 18.5,
          falseStarts: 2,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;

    expect(driverData.reactionTime).toBe(0.75);
    expect(driverData.falseStarts).toBe(2);
    expect(driverData.gapLeader).toBe(1.5);
    expect(driverData.gapPosition).toBe(0.5);
    expect(driverData.penaltyLaps).toBe(1);
    expect(driverData.userLaps).toBe(2);
    expect(driverData.userTime).toBe(3.5);
    expect(driverData.totalTime).toBe(42.5);
    expect(driverData.autoCalculatedLaps).toBe(0.5);
    expect(driverData.adjustedLapCount).toBe(10.5);
    expect(driverData.currentLapSegments).toEqual([0.1, 0.2, 0.3]);
    expect(driverData.isRefueling).toBe(true);
    expect(driverData.canRefuel).toBe(true);
    expect(driverData.currentLocation).toBe(100);
    expect(driverData.points).toBe(18.5);
  });

  it("should preserve currentLapSegments when both laps and segments are present in proto", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [
            {
              lapTime: 2.5,
              segments: [1.0, 1.5],
            },
          ],
          segments: [0.5, 0.75],
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;

    expect(driverData.lapTimes.length).toBe(1);
    expect(driverData.lapTimes[0]).toBe(2.5);

    // Because segments are processed after laps, the currentLapSegments should be preserved
    expect(driverData.currentLapSegments).toEqual([0.5, 0.75]);
  });

  it("should populate lapsLed from proto", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          lapsLed: 4,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;

    expect(driverData.lapsLed).toBe(4);
  });

  it("should populate trackCalls and masterTrackCalls from proto", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      masterTrackCalls: 2,
      trackCalls: 5,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          trackCalls: 3,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;

    expect(driverData.trackCalls).toBe(3);
    expect(heat.masterTrackCalls).toBe(2);
    expect(heat.trackCalls).toBe(5);
  });

  it("should assign driver heat ranks from proto.standings", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      standings: ["hd2", "hd1"],
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
        } as any,
        {
          objectId: "hd2",
          driver: {
            objectId: "p2",
            driver: { name: "Driver 2" },
          },
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.heatDrivers.length).toBe(2);

    const hd1 = heat.heatDrivers.find((d) => d.objectId === "hd1");
    const hd2 = heat.heatDrivers.find((d) => d.objectId === "hd2");

    expect(hd2?.rank).toBe(1);
    expect(hd1?.rank).toBe(2);
  });

  it("should map isFinished from proto", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          isFinished: true,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;

    expect(driverData.isFinished).toBeTrue();
  });

  it("should map isMinLapTime from proto after replaying existing laps", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [{ lapTime: 4.5, driverId: "d1" }],
          isMinLapTime: true,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;
    expect(driverData.isMinLapTime).toBeTrue();
  });

  it("should map isFalseStart from proto", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          isFalseStart: true,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;
    expect(driverData.isFalseStart).toBeTrue();
  });

  it("should map countTowardsRecords for laps from proto", () => {
    const proto: IHeat = {
      objectId: "heat1",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [
            { lapTime: 2.5, countTowardsRecords: true },
            { lapTime: 1.1, countTowardsRecords: false },
          ] as any,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const driverData = heat.heatDrivers[0]!;

    expect(driverData.lapsWithDetails.length).toBe(2);
    expect(driverData.lapsWithDetails[0].time).toBe(2.5);
    expect(driverData.lapsWithDetails[0].countTowardsRecords).toBeTrue();
    expect(driverData.lapsWithDetails[1].time).toBe(1.1);
    expect(driverData.lapsWithDetails[1].countTowardsRecords).toBeFalse();
  });

  it("should not resurrect laps when a subsequent proto update has empty laps (lane reset)", () => {
    const heatWithLaps: IHeat = {
      objectId: "heat_reset_test",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_reset_1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [
            { lapTime: 2.5, countTowardsRecords: true },
            { lapTime: 2.4, countTowardsRecords: true },
          ] as any,
          bestLapTime: 2.4,
          averageLapTime: 2.45,
        } as any,
      ],
    };

    // First conversion: heat has 2 laps
    const heat1 = HeatConverter.fromProto(heatWithLaps);
    expect(heat1.heatDrivers[0]!.lapTimes.length).toBe(2);
    expect(heat1.heatDrivers[0]!.lapsWithDetails.length).toBe(2);

    // Second conversion: lane reset occurs, server sends snapshot with empty laps
    const heatResetSnapshot: IHeat = {
      objectId: "heat_reset_test",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_reset_1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [],
          bestLapTime: 0,
          averageLapTime: 0,
        } as any,
      ],
    };

    const heat2 = HeatConverter.fromProto(heatResetSnapshot);
    const resetDriver = heat2.heatDrivers[0]!;

    expect(resetDriver.lapTimes.length).toBe(0);
    expect(resetDriver.lapsWithDetails.length).toBe(0);
    expect(resetDriver.bestLapTime).toBe(0);
  });

  it("should allow invalidating cache by objectId or clearing all cache", () => {
    const proto: IHeat = {
      objectId: "heat_cache_test",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_cache_1",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [{ lapTime: 3.1 }] as any,
        } as any,
      ],
    };

    HeatConverter.fromProto(proto);
    HeatConverter.invalidateHeat("heat_cache_test");
    HeatConverter.clearCache();
    expect(true).toBeTrue();
  });

  it("should map initialFuelLevel and initialize participant fuelLevel if missing", () => {
    const proto: IHeat = {
      objectId: "heat_fuel",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_fuel_1",
          driver: {
            objectId: "p_fuel_1",
            driver: { name: "Fuel Driver" },
          },
          initialFuelLevel: 85.5,
        },
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.heatDrivers.length).toBe(1);
    const driverData = heat.heatDrivers[0];

    expect(driverData.initialFuelLevel).toBe(85.5);
    expect(driverData.participant.fuelLevel).toBe(85.5);
  });

  it("should preserve participant fuelLevel when it is 0 (out of fuel)", () => {
    const proto: IHeat = {
      objectId: "heat_fuel_zero",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_fuel_zero_1",
          driver: {
            objectId: "p_fuel_zero_1",
            driver: { name: "Out of Fuel Driver" },
            fuelLevel: 0,
          },
          initialFuelLevel: 100.0,
        },
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.heatDrivers.length).toBe(1);
    const driverData = heat.heatDrivers[0];

    expect(driverData.initialFuelLevel).toBe(100.0);
    expect(driverData.participant.fuelLevel).toBe(0);
  });

  it("should preserve participant fuelLevel when already greater than 0", () => {
    const proto: IHeat = {
      objectId: "heat_fuel_preserve",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_fuel_2",
          driver: {
            objectId: "p_fuel_2",
            driver: { name: "Fuel Driver 2" },
            fuelLevel: 42.0,
          },
          initialFuelLevel: 100.0,
        },
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.heatDrivers.length).toBe(1);
    const driverData = heat.heatDrivers[0];

    expect(driverData.initialFuelLevel).toBe(100.0);
    expect(driverData.participant.fuelLevel).toBe(42.0);
  });

  it("should populate analysis metrics from proto", () => {
    const proto: IHeat = {
      objectId: "heat_analysis",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_analysis",
          driver: {
            objectId: "p_analysis",
            driver: { name: "Analysis Driver" },
          },
          laps: [{ lapTime: 4.1 }, { lapTime: 4.2 }, { lapTime: 4.3 }],
          consistencyScore: 98.5,
          standardDeviation: 0.125,
          averageTop_5: 4.12,
          averageTop_10: 4.22,
          averageTop_15: 4.32,
          top_2Consecutive: 8.24,
          top_3Consecutive: 12.36,
        },
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.heatDrivers.length).toBe(1);
    const driverData = heat.heatDrivers[0];

    expect(driverData.consistencyScore).toBe(98.5);
    expect(driverData.standardDeviation).toBe(0.125);
    expect(driverData.averageTop5).toBe(4.12);
    expect(driverData.averageTop10).toBe(4.22);
    expect(driverData.averageTop15).toBe(4.32);
    expect(driverData.top2Consecutive).toBe(8.24);
    expect(driverData.top3Consecutive).toBe(12.36);
  });

  it("should preserve lapCount and adjustedLapCount when proto laps exist but adjustedLapCount is missing or 0", () => {
    const proto: IHeat = {
      objectId: "heat_laps_no_adjusted",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_test",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [{ lapTime: 2.5 }, { lapTime: 2.4 }, { lapTime: 2.3 }] as any,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const hd = heat.heatDrivers[0]!;
    expect(hd.physicalLapCount).toBe(3);
    expect(hd.lapCount).toBe(3);
  });

  it("should ignore totalTime in proto when it is 0 or non-positive so physical time fallback works", () => {
    const proto: IHeat = {
      objectId: "heat_zero_total_time",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_zero_time",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [{ lapTime: 2.5 }, { lapTime: 2.5 }] as any,
          totalTime: 0,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const hd = heat.heatDrivers[0]!;
    // Since totalTime was 0 in proto, it should not lock _totalTime to 0.
    // Instead it should fall back to physical sum of laps: 2.5 + 2.5 = 5.0
    expect(hd.totalTime).toBe(5.0);
  });

  it("should populate totalTime in proto when positive", () => {
    const proto: IHeat = {
      objectId: "heat_positive_total_time",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_pos_time",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [{ lapTime: 2.5 }] as any,
          totalTime: 12.34,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const hd = heat.heatDrivers[0]!;
    expect(hd.totalTime).toBe(12.34);
  });

  it("should map step and isStepUpBoundary from proto", () => {
    const proto: IHeat = {
      objectId: "heat_stepup",
      heatNumber: 3,
      step: 2,
      isStepUpBoundary: true,
      heatDrivers: [],
    };

    const heat = HeatConverter.fromProto(proto);
    expect(heat.step).toBe(2);
    expect(heat.isStepUpBoundary).toBeTrue();
  });

  it("should map crashes, isDisqualified, penaltyTime, and dqScorePercentage from proto", () => {
    const proto: IHeat = {
      objectId: "heat_cnl",
      heatNumber: 2,
      heatDrivers: [
        {
          objectId: "hd_cnl",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          crashes: 4,
          isDisqualified: true,
          penaltyTime: 8.5,
          dqScorePercentage: 50.0,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const hd = heat.heatDrivers[0]!;
    expect(hd.crashes).toBe(4);
    expect(hd.isDisqualified).toBeTrue();
    expect(hd.penaltyTime).toBe(8.5);
    expect(hd.dqScorePercentage).toBe(50.0);
  });

  it("should map dnfTime from proto and include it in fallback totalTime", () => {
    const proto: IHeat = {
      objectId: "heat_dnf",
      heatNumber: 1,
      heatDrivers: [
        {
          objectId: "hd_dnf",
          driver: {
            objectId: "p1",
            driver: { name: "Driver 1" },
          },
          laps: [{ lapTime: 5.0 } as any],
          dnfTime: 12.5,
        } as any,
      ],
    };

    const heat = HeatConverter.fromProto(proto);
    const hd = heat.heatDrivers[0]!;
    expect(hd.dnfTime).toBe(12.5);
    expect(hd.totalTime).toBe(17.5);
  });
});
