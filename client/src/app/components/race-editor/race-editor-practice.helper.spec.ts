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
  const timed = (seconds: number, over: any = {}) =>
    race({
      heat_scoring: { finish_method: "Timed", finish_value: seconds },
      ...over,
    });
  const t: any = {
    translate: (k: string, p?: any) => (p ? `${k} ${JSON.stringify(p)}` : k),
  };

  it("reads the format from the finish settings", () => {
    expect(Practice.format(race())).toBe("open");
    expect(Practice.format(timed(180))).toBe("turns");
    expect(Practice.format(timed(180, { heat_times_through: 0 }))).toBe(
      "turns",
    );
    expect(
      Practice.format(
        race({ heat_scoring: { finish_method: "Lap", finish_value: 10 } }),
      ),
    ).toBe("laps");
    // The race day model writes them in camel case
    expect(
      Practice.format({
        heat_scoring: { finishMethod: "Timed", finishValue: 60 },
      }),
    ).toBe("turns");
  });

  it("makes one heat without an end that waits for a click to start", () => {
    const r = race({
      heat_times_through: 0,
      heat_rotation_type: "RoundRobin",
      auto_advance_time: 60,
      auto_start_time: 60,
      heat_scoring: { finish_method: "Lap", finish_value: 10 },
    });
    Practice.setOpen(r);
    expect(Practice.format(r)).toBe("open");
    expect(r.heat_times_through).toBe(1);
    expect(r.heat_rotation_type).toBe("SingleHeat");
    expect([r.auto_advance_time, r.auto_start_time]).toEqual([0, 0]);
  });

  it("makes timed heats in which everyone gets one turn", () => {
    const r = race({ heat_times_through: 0 });
    Practice.setTurns(r);
    expect(r.heat_scoring.finish_value).toBe(300);
    expect(r.heat_times_through).toBe(1);
    expect(Practice.pause(r)).toBe(30);
  });

  it("splits the pause over Auto-Advance and Auto-Start", () => {
    const r = race({ auto_advance_warmup_time: 9, auto_start_warmup_time: 9 });
    Practice.setPause(r, 30);
    expect([r.auto_advance_time, r.auto_start_time]).toEqual([5, 25]);
    expect(Practice.pause(r)).toBe(30);
    expect([
      (r as any).auto_advance_warmup_time,
      (r as any).auto_start_warmup_time,
    ]).toEqual([5, 9]);

    Practice.setPause(r, 1);
    expect(Practice.pause(r)).toBe(2);
    Practice.setPause(r, 0);
    expect([r.auto_advance_time, r.auto_start_time]).toEqual([0, 0]);
    expect(Practice.pause(r)).toBe(0);
  });

  it("shows no pause when one half waits for a click", () => {
    expect(Practice.pause(race({ auto_advance_time: 60 }))).toBe(0);
  });

  it("reads and sets on which lanes everyone drives", () => {
    const r = race();
    expect(Practice.lanes(r)).toBe("one");
    Practice.setLanes(r, "every");
    expect(r.heat_rotation_type).toBe("FriendlyRoundRobin");
    r.heat_rotation_type = "EuropeanRoundRobin";
    Practice.setLanes(r, "every");
    expect(r.heat_rotation_type).toBe("EuropeanRoundRobin");
    r.heat_rotation_type = "Custom";
    expect(Practice.lanes(r)).toBe("own");
    Practice.setLanes(r, "one");
    expect(r.heat_rotation_type).toBe("SingleHeat");
  });

  it("counts the heats: 20 drivers on 4 lanes", () => {
    expect(Practice.heatsPerTime(race(), 20, 4)).toBe(5);
    expect(
      Practice.heatsPerTime(race({ heat_rotation_type: "RoundRobin" }), 20, 4),
    ).toBe(20);
    expect(
      Practice.heatsPerTime(race({ heat_rotation_type: "RoundRobin" }), 3, 4),
    ).toBe(4);
  });

  it("gives an example with the total time", () => {
    const r = timed(300, { auto_advance_time: 5, auto_start_time: 25 });
    expect(Practice.example(r, 20, 4, t)).toBe(
      'RE_PF_EXAMPLE {"drivers":20,"lanes":4,"heats":5,"time":"5:00"} RE_PF_EXAMPLE_TOTAL {"minutes":27}',
    );
    expect(Practice.example(r, 4, 4, t)).toContain("RE_PF_EXAMPLE_ONE");
    r.heat_times_through = 0;
    expect(Practice.example(r, 20, 4, t)).toContain("RE_PF_EXAMPLE_REPEAT");
    r.heat_rotation_type = "Custom";
    expect(Practice.example(r, 20, 4, t)).toBe("");
    expect(Practice.example(timed(300), 20, 1, t)).toBe("");
  });

  it("says what the card sets", () => {
    expect(Practice.sets(timed(60))).toEqual({ heats: true, pause: true });
    expect(Practice.sets(race())).toEqual({ heats: true, pause: false });
    expect(Practice.sets(race({ practice: false }))).toEqual({
      heats: false,
      pause: false,
    });
  });

  it("makes a race on laps open practice, and the same race again after", () => {
    const r = race({
      heat_rotation_type: "RoundRobin",
      heat_times_through: 2,
      auto_advance_time: 10,
      auto_start_time: 20,
      heat_scoring: { finish_method: "Lap", finish_value: 25 },
    });
    const before = JSON.parse(JSON.stringify(r));
    Practice.onPracticeOn(r);
    expect(Practice.format(r)).toBe("open");
    expect(r.heat_rotation_type).toBe("SingleHeat");
    Practice.onPracticeOff(r);
    expect(r).toEqual(jasmine.objectContaining(before));
  });

  it("keeps the time of a timed race when Practice is switched on", () => {
    const r = timed(120, { heat_rotation_type: "RoundRobin" });
    Practice.onPracticeOn(r);
    expect(Practice.format(r)).toBe("turns");
    expect(Practice.seconds(r)).toBe(120);
    expect(Practice.lanes(r)).toBe("every");
  });

  it("goes back to once through when Practice is switched off", () => {
    const r = race({ heat_times_through: 0 });
    Practice.onPracticeOff(r);
    expect(r.heat_times_through).toBe(1);
  });

  it("sums the practice up in one line", () => {
    expect(Practice.summary(race(), t)).toBe("RE_PF_SUM_OPEN");
    expect(Practice.summary(timed(90), t)).toBe(
      'RE_PF_SUM_TURNS {"time":"1:30"}',
    );
    expect(
      Practice.summary(
        race({ heat_scoring: { finish_method: "Lap", finish_value: 5 } }),
        t,
      ),
    ).toBe("RE_PF_SUM_LAPS");
    expect(Practice.summary(race({ practice: false }), t)).toBe(
      "RE_SUM_OFF · RE_PF_SUM_OFF",
    );
    expect(Practice.summary(null, t)).toBe("");
  });
});
