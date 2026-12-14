import { IRaceParticipant } from "@app/proto/antigravity";

import { DriverConverter } from "./driver.converter";
import { RaceParticipantConverter } from "./race_participant.converter";
import { TeamConverter } from "./team.converter";

describe("RaceParticipantConverter", () => {
  beforeEach(() => {
    RaceParticipantConverter.clearCache();
    DriverConverter.clearCache();
    TeamConverter.clearCache();
  });

  it("should convert proto with team to RaceParticipant", () => {
    const proto: IRaceParticipant = {
      objectId: "p1",
      driver: {
        model: { entityId: "d1" },
        name: "Alice",
      },
      team: {
        model: { entityId: "t1" },
        name: "Team Alpha",
      },
    };

    const participant = RaceParticipantConverter.fromProto(proto);
    expect(participant.objectId).toBe("p1");
    expect(participant.driver.name).toBe("Alice");
    expect(participant.team).toBeDefined();
    expect(participant.team?.name).toBe("Team Alpha");
  });

  it("should handle absence of team", () => {
    const proto: IRaceParticipant = {
      objectId: "p1",
      driver: {
        model: { entityId: "d1" },
        name: "Alice",
      },
    };

    const participant = RaceParticipantConverter.fromProto(proto);
    expect(participant.team).toBeUndefined();
  });

  it("should update existing participant in place", () => {
    const proto1: IRaceParticipant = {
      objectId: "p1",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      fuelLevel: 100,
    };

    const p1 = RaceParticipantConverter.fromProto(proto1);
    expect(p1.fuelLevel).toBe(100);

    const proto2: IRaceParticipant = {
      objectId: "p1",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      fuelLevel: 80,
    };

    const p2 = RaceParticipantConverter.fromProto(proto2);
    expect(p2).toBe(p1); // Reference must be identical
    expect(p1.fuelLevel).toBe(80);
    expect(p2.fuelLevel).toBe(80);
  });

  it("should convert overall stats fields correctly", () => {
    const proto: IRaceParticipant = {
      objectId: "p-stats",
      driver: { model: { entityId: "d1" }, name: "Bob" },
      consistencyScore: 94.5,
      physicalLapCount: 42,
      standardDeviation: 0.123,
      lapsLed: 15,
      trackCalls: 4,
      totalPoints: 120.5,
      averageTop5: 4.56,
      averageTop10: 4.78,
      averageTop15: 4.95,
      top2Consecutive: 9.12,
      top3Consecutive: 13.84,
      hasSegments: true,
      heatsRaced: 3,
      heatsRemaining: 2,
      totalHeats: 5,
    };

    const p = RaceParticipantConverter.fromProto(proto);
    expect(p.consistencyScore).toBe(94.5);
    expect(p.physicalLapCount).toBe(42);
    expect(p.standardDeviation).toBe(0.123);
    expect(p.lapsLed).toBe(15);
    expect(p.trackCalls).toBe(4);
    expect(p.totalPoints).toBe(120.5);
    expect(p.averageTop5).toBe(4.56);
    expect(p.averageTop10).toBe(4.78);
    expect(p.averageTop15).toBe(4.95);
    expect(p.top2Consecutive).toBe(9.12);
    expect(p.top3Consecutive).toBe(13.84);
    expect(p.hasSegments).toBeTrue();
    expect(p.heatsRaced).toBe(3);
    expect(p.heatsRemaining).toBe(2);
    expect(p.totalHeats).toBe(5);
  });

  it("should update heats counts in place when updating cached participant", () => {
    const proto1: IRaceParticipant = {
      objectId: "p1",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      heatsRaced: 1,
      heatsRemaining: 4,
      totalHeats: 5,
    };

    const p1 = RaceParticipantConverter.fromProto(proto1);
    expect(p1.heatsRaced).toBe(1);
    expect(p1.heatsRemaining).toBe(4);
    expect(p1.totalHeats).toBe(5);

    const proto2: IRaceParticipant = {
      objectId: "p1",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      heatsRaced: 2,
      heatsRemaining: 3,
      totalHeats: 5,
    };

    const p2 = RaceParticipantConverter.fromProto(proto2);
    expect(p2).toBe(p1);
    expect(p1.heatsRaced).toBe(2);
    expect(p1.heatsRemaining).toBe(3);
    expect(p1.totalHeats).toBe(5);
  });

  it("should update hasSegments in place when updating cached participant", () => {
    const proto1: IRaceParticipant = {
      objectId: "p1",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      hasSegments: false,
    };

    const p1 = RaceParticipantConverter.fromProto(proto1);
    expect(p1.hasSegments).toBeFalse();

    const proto2: IRaceParticipant = {
      objectId: "p1",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      hasSegments: true,
    };

    const p2 = RaceParticipantConverter.fromProto(proto2);
    expect(p2).toBe(p1);
    expect(p1.hasSegments).toBeTrue();
  });

  it("should convert group proto without corrupting overall rank of cached participant", () => {
    const overallProto: IRaceParticipant = {
      objectId: "p15",
      driver: { model: { entityId: "d15" }, name: "Driver 15" },
      rank: 15,
      fuelLevel: 100,
    };

    const overallParticipant = RaceParticipantConverter.fromProto(overallProto);
    expect(overallParticipant.rank).toBe(15);

    const groupProto: IRaceParticipant = {
      objectId: "p15",
      driver: { model: { entityId: "d15" }, name: "Driver 15" },
      rank: 5,
      fuelLevel: 100,
    };

    const groupParticipant =
      RaceParticipantConverter.fromGroupProto(groupProto);
    expect(groupParticipant.rank).toBe(5);
    expect(groupParticipant.groupRank).toBe(5);
    expect(groupParticipant).not.toBe(overallParticipant);

    // The cached overall participant's rank must NOT be corrupted to 5!
    expect(overallParticipant.rank).toBe(15);
    expect(overallParticipant.groupRank).toBe(5);
  });

  it("should map isStepUp and stepUpIndex from proto and update cached participant", () => {
    const proto1: IRaceParticipant = {
      objectId: "p-step",
      driver: { model: { entityId: "STEP_UP_1" }, name: "Step-Up 1" },
      isStepUp: true,
      stepUpIndex: 0,
      stepUpStatus: "Active",
    };

    const p1 = RaceParticipantConverter.fromProto(proto1);
    expect(p1.isStepUp).toBeTrue();
    expect(p1.stepUpIndex).toBe(0);
    expect(p1.stepUpStatus).toBe("Active");

    const proto2: IRaceParticipant = {
      objectId: "p-step",
      driver: { model: { entityId: "STEP_UP_1" }, name: "Step-Up 1" },
      isStepUp: true,
      stepUpIndex: 1,
      stepUpStatus: "Stepping up",
    };

    const p2 = RaceParticipantConverter.fromProto(proto2);
    expect(p2).toBe(p1);
    expect(p1.stepUpIndex).toBe(1);
    expect(p1.stepUpStatus).toBe("Stepping up");
  });

  it("should map lastLapTime, previousLapTime, and previousBestLapTime and update in place", () => {
    const proto1: IRaceParticipant = {
      objectId: "p-lastlap",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      lastLapTime: 5.2,
      previousLapTime: 5.5,
      previousBestLapTime: 5.3,
    };

    const p1 = RaceParticipantConverter.fromProto(proto1);
    expect(p1.lastLapTime).toBe(5.2);
    expect(p1.previousLapTime).toBe(5.5);
    expect(p1.previousBestLapTime).toBe(5.3);

    const proto2: IRaceParticipant = {
      objectId: "p-lastlap",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      lastLapTime: 4.9,
      previousLapTime: 5.2,
      previousBestLapTime: 5.2,
    };

    const p2 = RaceParticipantConverter.fromProto(proto2);
    expect(p2).toBe(p1);
    expect(p1.lastLapTime).toBe(4.9);
    expect(p1.previousLapTime).toBe(5.2);
    expect(p1.previousBestLapTime).toBe(5.2);
  });

  describe("slotcars (#1210)", () => {
    const full: IRaceParticipant = {
      objectId: "p1",
      driver: { name: "Ann", model: { entityId: "d1" } },
      car: { model: { entityId: "c1" }, name: "Audi R8" },
      carPerDriver: true,
      driverCars: [
        {
          driverId: "d1",
          car: { model: { entityId: "c2" }, name: "Ford GT40" },
        },
        { driverId: "", car: { model: { entityId: "c3" }, name: "No driver" } },
      ],
    };

    it("reads the racer's cars", () => {
      const p = RaceParticipantConverter.fromProto(full);
      expect(p.car?.name).toBe("Audi R8");
      expect(p.carPerDriver).toBeTrue();
      expect(p.driverCars?.map((dc) => dc.car.name)).toEqual(["Ford GT40"]);
    });

    it("keeps the cars when a heat only refers to the racer", () => {
      RaceParticipantConverter.fromProto(full);
      const again = RaceParticipantConverter.fromProto({ objectId: "p1" });
      expect(again.car?.name).toBe("Audi R8");
    });

    it("takes a swapped car from the next full update", () => {
      RaceParticipantConverter.fromProto(full);
      const updated = RaceParticipantConverter.fromProto({
        objectId: "p1",
        driver: { name: "Ann", model: { entityId: "d1" } },
      });
      expect(updated.car).toBeUndefined();
      expect(updated.carPerDriver).toBeFalse();
      expect(updated.driverCars).toEqual([]);
    });
  });
});
