import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import { RacePracticeFormatComponent } from "./race-practice-format.component";

describe("RacePracticeFormatComponent", () => {
  let fixture: ComponentFixture<RacePracticeFormatComponent>;
  let race: any;
  let changes: number;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RacePracticeFormatComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: { translate: (k: string) => k },
        },
      ],
    });
    race = {
      practice: true,
      heat_rotation_type: "SingleHeat",
      heat_times_through: 1,
      auto_advance_time: 0,
      auto_start_time: 0,
      heat_scoring: { finish_method: "Timed", finish_value: 0 },
    };
    changes = 0;
    fixture = TestBed.createComponent(RacePracticeFormatComponent);
    fixture.componentRef.setInput("race", race);
    fixture.componentInstance.changed.subscribe(() => changes++);
    fixture.detectChanges();
  });

  const el = (id: string) =>
    fixture.nativeElement.querySelector(
      `[data-testid="${id}"]`,
    ) as HTMLInputElement;
  const refresh = async () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const click = async (id: string) => {
    el(id).click();
    await refresh();
  };
  const type = async (id: string, value: string) => {
    el(id).value = value;
    el(id).dispatchEvent(new Event("input"));
    await refresh();
  };

  it("starts as free practice without an end", () => {
    expect(el("practice-format-free").checked).toBeTrue();
    expect(el("practice-free-keep-going").checked).toBeTrue();
    expect(el("practice-session-minutes")).toBeNull();
    expect(el("practice-order")).toBeNull();
  });

  it("ends free practice after a set time, and remembers it", async () => {
    await click("practice-free-keep-going");
    expect(race.heat_scoring.finish_value).toBe(600);
    expect(race.heat_times_through).toBe(1);
    await type("practice-session-minutes", "5");
    expect(race.heat_scoring.finish_value).toBe(300);

    await click("practice-format-sessions");
    expect(race.heat_times_through).toBe(0);
    await click("practice-format-free");
    expect(race.heat_scoring.finish_value).toBe(300);
    expect(race.heat_times_through).toBe(1);

    await click("practice-free-keep-going");
    expect(race.heat_scoring.finish_value).toBe(0);
    await click("practice-free-keep-going");
    expect(race.heat_scoring.finish_value).toBe(300);
  });

  it("explains who drives when", async () => {
    await click("practice-format-sessions");
    expect(el("practice-order").textContent).toContain("RE_PF_ORDER_STAY");
    expect(el("practice-order").querySelectorAll("li").length).toBe(2);
    expect(el("practice-order").textContent).not.toContain("RE_PF_ORDER_START");
    expect(el("practice-order").textContent).toContain("RE_PF_ORDER_END_OPEN");
    await click("practice-change-lanes");
    await click("practice-keep-going");
    expect(el("practice-order").textContent).toContain("RE_PF_ORDER_CHANGE");
    expect(el("practice-order").textContent).toContain("RE_PF_ORDER_END");
  });

  it("puts No limit under the number of sessions", async () => {
    await click("practice-format-sessions");
    const fields = fixture.nativeElement.querySelector(
      "#practice-session-count",
    ).parentElement as HTMLElement;
    const sw = fixture.nativeElement.querySelector(
      "#practice-keep-going",
    ) as HTMLElement;
    expect(sw.parentElement).toBe(fields);
    expect(sw.textContent).toContain("RE_PF_NO_LIMIT");
    expect(sw.textContent).toContain("RE_PF_NO_LIMIT_HINT");
  });

  it("needs two sessions, unless drivers change lanes", async () => {
    await click("practice-format-sessions");
    await click("practice-keep-going");
    await type("practice-session-count", "1");
    expect(race.heat_times_through).toBe(12);
    await click("practice-change-lanes");
    await type("practice-session-count", "1");
    expect(race.heat_times_through).toBe(1);
    expect(fixture.componentInstance.format).toBe("sessions");
  });

  it("sets up timed sessions that keep going, then a set number", async () => {
    await click("practice-format-sessions");
    expect(race.heat_scoring.finish_value).toBe(600);
    expect(el("practice-keep-going").checked).toBeTrue();
    expect(el("practice-session-count").disabled).toBeTrue();

    await click("practice-keep-going");
    expect(race.heat_times_through).toBe(12);
    await type("practice-session-count", "5");
    expect(race.heat_times_through).toBe(5);

    await click("practice-keep-going");
    expect(race.heat_times_through).toBe(0);
    await click("practice-keep-going");
    expect(race.heat_times_through).toBe(5);
    expect(changes).toBe(5);
  });

  it("changes the length in minutes and seconds, never to nothing", async () => {
    await click("practice-format-sessions");
    await type("practice-session-minutes", "3");
    await type("practice-session-seconds", "30");
    expect(race.heat_scoring.finish_value).toBe(210);

    await type("practice-session-seconds", "0");
    await type("practice-session-minutes", "0");
    expect(race.heat_scoring.finish_value).toBe(180);
    expect(fixture.componentInstance.format).toBe("sessions");
  });

  it("brings the length back after trying free practice", async () => {
    await click("practice-format-sessions");
    await type("practice-session-minutes", "3");
    await click("practice-format-free");
    expect(race.heat_scoring.finish_value).toBe(0);
    await click("practice-format-sessions");
    expect(race.heat_scoring.finish_value).toBe(180);
  });

  it("switches between staying on a lane and changing lanes", async () => {
    await click("practice-format-sessions");
    await click("practice-change-lanes");
    expect(race.heat_rotation_type).toBe("FriendlyRoundRobin");
    expect(
      fixture.nativeElement.querySelector("#practice-session-count")
        .textContent,
    ).toContain("RE_PF_ROUNDS");
    await click("practice-change-lanes");
    expect(race.heat_rotation_type).toBe("SingleHeat");
  });

  it("sets the break", async () => {
    await click("practice-format-sessions");
    await type("practice-auto-advance", "45");
    expect(race.auto_advance_time).toBe(45);
  });

  it("says so when the race ends on laps", async () => {
    race.heat_scoring.finish_method = "Lap";
    await refresh();
    expect(el("practice-format-laps")).toBeTruthy();
    expect(el("practice-format-free").checked).toBeFalse();
  });

  it("changes nothing in view mode", async () => {
    fixture.componentRef.setInput("locked", true);
    await refresh();
    await click("practice-format-sessions");
    expect(race.heat_scoring.finish_value).toBe(0);
    expect(changes).toBe(0);
  });
});
