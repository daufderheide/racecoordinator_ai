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

  it("starts as open practice, with nothing to fill in", () => {
    expect(el("practice-format-open").checked).toBeTrue();
    expect(el("practice-open-note")).toBeTruthy();
    expect(el("practice-minutes")).toBeNull();
  });

  it("sets up turns: everyone once, on one lane", async () => {
    await click("practice-format-turns");
    expect(race.heat_scoring.finish_value).toBe(300);
    expect(race.heat_times_through).toBe(1);
    expect(el("practice-lanes-one").checked).toBeTrue();
    expect(el("practice-repeat").checked).toBeFalse();
    expect(el("practice-times").value).toBe("1");
    expect(el("practice-pause").value).toBe("30");
    expect(changes).toBe(1);
  });

  it("switches between one lane and every lane", async () => {
    await click("practice-format-turns");
    await click("practice-lanes-every");
    expect(race.heat_rotation_type).toBe("FriendlyRoundRobin");
    expect(el("practice-lanes-every").checked).toBeTrue();
    await click("practice-lanes-one");
    expect(race.heat_rotation_type).toBe("SingleHeat");
  });

  it("says so when the race has its own rotation", async () => {
    await click("practice-format-turns");
    race.heat_rotation_type = "Custom";
    await refresh();
    expect(el("practice-lanes-own")).toBeTruthy();
    expect(el("practice-lanes-one").checked).toBeFalse();
    expect(el("practice-lanes-every").checked).toBeFalse();
  });

  it("repeats until it is stopped, and remembers how many times", async () => {
    await click("practice-format-turns");
    await type("practice-times", "3");
    expect(race.heat_times_through).toBe(3);
    await type("practice-times", "0");
    expect(race.heat_times_through).toBe(3);
    await click("practice-repeat");
    expect(race.heat_times_through).toBe(0);
    expect(el("practice-times").disabled).toBeTrue();
    await click("practice-repeat");
    expect(race.heat_times_through).toBe(3);
  });

  it("changes the time in minutes and seconds, never to nothing", async () => {
    await click("practice-format-turns");
    await type("practice-minutes", "3");
    await type("practice-seconds", "30");
    expect(race.heat_scoring.finish_value).toBe(210);

    await type("practice-seconds", "0");
    await type("practice-minutes", "0");
    expect(race.heat_scoring.finish_value).toBe(180);
    expect(fixture.componentInstance.format).toBe("turns");
  });

  it("sets the pause as one number", async () => {
    await click("practice-format-turns");
    await type("practice-pause", "45");
    expect(race.auto_advance_time + race.auto_start_time).toBe(45);
    await type("practice-pause", "0");
    expect([race.auto_advance_time, race.auto_start_time]).toEqual([0, 0]);
  });

  it("brings time and pause back after trying open practice", async () => {
    await click("practice-format-turns");
    await type("practice-minutes", "3");
    await type("practice-pause", "45");
    await click("practice-format-open");
    expect(race.heat_scoring.finish_value).toBe(0);
    expect(race.auto_start_time).toBe(0);
    await click("practice-format-turns");
    expect(race.heat_scoring.finish_value).toBe(180);
    expect(fixture.componentInstance.pause).toBe(45);
  });

  it("shows an example for the drivers and lanes it gets", async () => {
    await click("practice-format-turns");
    expect(el("practice-example")).toBeNull();
    fixture.componentRef.setInput("drivers", 20);
    fixture.componentRef.setInput("lanes", 4);
    await refresh();
    expect(el("practice-example").textContent).toContain("RE_PF_EXAMPLE");
  });

  it("says so when the race ends on laps", async () => {
    race.heat_scoring.finish_method = "Lap";
    await refresh();
    expect(el("practice-format-laps")).toBeTruthy();
    expect(el("practice-format-open").checked).toBeFalse();
    expect(el("practice-format-turns").checked).toBeFalse();
  });

  it("changes nothing in view mode", async () => {
    fixture.componentRef.setInput("locked", true);
    await refresh();
    await click("practice-format-turns");
    expect(race.heat_scoring.finish_value).toBe(0);
    expect(changes).toBe(0);
  });
});
