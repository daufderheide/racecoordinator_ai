import { RaceEditorPracticeHelper as Practice } from "./race-editor-practice.helper";

describe("RaceEditorPracticeHelper", () => {
  const race = (over: any = {}) => ({
    practice: true,
    heat_rotation_type: "SingleHeat",
    heat_times_through: 1,
    auto_advance_time: 0,
    auto_start_time: 0,
    heat_scoring: { finish_method: "Timed", finish_value: 0 },
    ...over,
  });
  const t: any = {
    translate: (k: string, p?: any) =>
      p?.time ? `${k} ${p.count} ${p.time}` : k,
  };

  it("reads the format from the finish settings", () => {
    expect(Practice.format(race())).toBe("free");
    expect(
      Practice.format(
        race({ heat_scoring: { finish_method: "Timed", finish_value: 180 } }),
      ),
    ).toBe("free");
    const timed = { finish_method: "Timed", finish_value: 180 };
    expect(
      Practice.format(race({ heat_times_through: 3, heat_scoring: timed })),
    ).toBe("sessions");
    expect(
      Practice.format(
        race({ heat_rotation_type: "RoundRobin", heat_scoring: timed }),
      ),
    ).toBe("sessions");
    expect(
      Practice.format(
        race({ heat_scoring: { finish_method: "Lap", finish_value: 10 } }),
      ),
    ).toBe("laps");
    // The race day model writes them in camel case
    expect(
      Practice.format({
        heat_times_through: 0,
        heat_scoring: { finishMethod: "Timed", finishValue: 60 },
      }),
    ).toBe("sessions");
  });

  it("turns a race into timed sessions that keep going, with a break", () => {
    const r = race();
    Practice.setSessions(r, 180);
    expect(r.heat_scoring.finish_value).toBe(180);
    expect(Practice.keepsGoing(r)).toBeTrue();
    expect([r.auto_advance_time, r.auto_start_time]).toEqual([20, 10]);
  });

  it("keeps breaks someone already set", () => {
    const r = race({ auto_advance_time: 45 });
    Practice.setSessions(r);
    expect([r.auto_advance_time, r.auto_start_time]).toEqual([45, 0]);
    expect(r.heat_scoring.finish_value).toBe(600);
  });

  it("makes one session without an end, everyone on their lane", () => {
    const r = race({
      heat_times_through: 0,
      heat_rotation_type: "RoundRobin",
      heat_scoring: { finish_method: "Lap", finish_value: 10 },
    });
    Practice.setFree(r);
    expect(Practice.format(r)).toBe("free");
    expect(r.heat_scoring.finish_value).toBe(0);
    expect(r.heat_times_through).toBe(1);
    expect(r.heat_rotation_type).toBe("SingleHeat");
  });

  it("makes one session that ends after a set time", () => {
    const r = race({ heat_times_through: 5 });
    Practice.setFree(r, [], 300);
    expect(r.heat_scoring.finish_value).toBe(300);
    expect(r.heat_times_through).toBe(1);
    expect(Practice.format(r)).toBe("free");
  });

  it("stays with sessions when drivers stop changing lanes", () => {
    const r = race({
      heat_rotation_type: "RoundRobin",
      heat_scoring: { finish_method: "Timed", finish_value: 60 },
    });
    Practice.setChangesLanes(r, false);
    expect(r.heat_times_through).toBe(2);
    expect(Practice.format(r)).toBe("sessions");
  });

  it("sees from the rotation set itself whether drivers change lanes", () => {
    const r = race({
      heat_rotation_type: "Custom",
      custom_rotation_asset_id: "set1",
    });
    const set = (heats: number) => [
      {
        model: { entityId: "set1" },
        customRotations: [{ heats: new Array(heats).fill({}) }],
      },
    ];
    expect(Practice.changesLanes(r, set(1))).toBeFalse();
    expect(Practice.changesLanes(r, set(4))).toBeTrue();
    expect(Practice.changesLanes(race())).toBeFalse();
    expect(
      Practice.changesLanes(race({ heat_rotation_type: "RoundRobin" })),
    ).toBeTrue();
  });

  it("goes back to once through when Practice is switched off", () => {
    const r = race({ heat_times_through: 0 });
    Practice.onPracticeOff(r);
    expect(r.heat_times_through).toBe(1);
  });

  it("sums the practice up in one line", () => {
    const timed = (over: any) =>
      race({
        heat_scoring: { finish_method: "Timed", finish_value: 90 },
        ...over,
      });
    expect(Practice.summary(race(), t)).toBe("RE_PF_SUM_FREE");
    expect(Practice.summary(timed({}), t)).toContain("RE_PF_SUM_FREE_TIME");
    expect(Practice.summary(timed({ heat_times_through: 0 }), t)).toBe(
      "RE_PF_SUM_KEEP_GOING 0 1:30",
    );
    expect(Practice.summary(timed({ heat_times_through: 12 }), t)).toBe(
      "RE_PF_SUM_COUNT 12 1:30",
    );
    expect(
      Practice.summary(
        timed({ heat_times_through: 2, heat_rotation_type: "RoundRobin" }),
        t,
      ),
    ).toBe("RE_PF_SUM_ROUNDS 2 1:30");
    expect(Practice.summary(race({ practice: false }), t)).toBe(
      "RE_SUM_OFF · RE_PF_SUM_OFF",
    );
    expect(Practice.summary(null, t)).toBe("");
  });
});
