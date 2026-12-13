import { ComponentFixture, TestBed } from "@angular/core/testing";
import { AllowFinish, FinishMethod } from "@app/models/heat_scoring";
import { OverallRanking } from "@app/models/overall_scoring";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DateTimeFormatService } from "@app/services/date-time-format.service";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayTrackRecordsComponent } from "./raceday-track-records.component";

describe("RacedayTrackRecordsComponent", () => {
  let component: RacedayTrackRecordsComponent;
  let fixture: ComponentFixture<RacedayTrackRecordsComponent>;

  beforeEach(async () => {
    mockTranslationService.translate.and.callFake((key: string) => key);

    await TestBed.configureTestingModule({
      imports: [RacedayTrackRecordsComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: DateTimeFormatService,
          useValue: {
            format: (v: any) => (v ? "12/11/26" : ""),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayTrackRecordsComponent);
    component = fixture.componentInstance;
  });

  it("should render global track records and lane records from parent.recordData", () => {
    fixture.componentRef.setInput("parent", {
      race: {
        overall_scoring: { rankingMethod: OverallRanking.OR_LAP_COUNT },
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          allowFinish: AllowFinish.AF_NONE,
        },
      },
      track: {
        lanes: [
          { background_color: "#ef4444", foreground_color: "#ffffff" },
          { background_color: "#3b82f6", foreground_color: "#ffffff" },
        ],
      },
      recordData: {
        overall: {
          fastestLap: {
            value: 3.044,
            holderNickname: "Bull Dog",
            date: 1797022641000,
          },
          highestScore: {
            value: 6,
            holderNickname: "Bull Dog",
            date: 1797022641000,
          },
          laneFastestLap: [
            {
              value: 3.594,
              holderNickname: "Sports Mode",
              date: 1797022641000,
            },
            { value: 3.59, holderNickname: "Bank Farter", date: 1797022641000 },
          ],
          laneHighestScore: [
            { value: 5.99, holderNickname: "Sports Mode", date: 1797022641000 },
            { value: 6.26, holderNickname: "Bank Farter", date: 1797022641000 },
          ],
        },
      },
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain("3.044s");
    expect(text).toContain("6.00");
    expect(text).toContain("Bull Dog");
    expect(text).toContain("Sports Mode");
    expect(text).toContain("3.594s");
    expect(text).toContain("5.99");
    expect(text).toContain("Bank Farter");
    expect(text).toContain("12/11/26");
    expect(fixture.nativeElement.querySelectorAll(".record-card").length).toBe(
      3,
    );
    expect(
      fixture.nativeElement.querySelectorAll(".lane-record-card").length,
    ).toBe(2);
  });

  it("should hide lap record card and lane LAPS rows for lap-based allow-finish races", () => {
    fixture.componentRef.setInput("parent", {
      race: {
        overall_scoring: { rankingMethod: OverallRanking.OR_LAP_COUNT },
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          allowFinish: AllowFinish.AF_ALLOW,
        },
      },
      track: {
        lanes: [{ background_color: "#ef4444", foreground_color: "#ffffff" }],
      },
      recordData: {
        overall: {
          fastestLap: { value: 3.1, holderNickname: "Driver A" },
          highestScore: { value: 15, holderNickname: "Driver A" },
          laneFastestLap: [{ value: 3.2, holderNickname: "Driver A" }],
          laneHighestScore: [{ value: 15, holderNickname: "Driver A" }],
        },
      },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll(".record-card").length).toBe(
      2,
    );
    expect(
      fixture.nativeElement.querySelectorAll(".lane-stat-row").length,
    ).toBe(1);
  });

  it("should fall back to mock record data in UI editor mode when recordData is missing", () => {
    fixture.componentRef.setInput("parent", {
      isUIEditorMode: () => true,
      track: { lanes: [{ background_color: "#ef4444" }] },
    });
    fixture.detectChanges();

    expect(component.recordData?.overall?.fastestLap?.value).toBe(1.842);
    expect(fixture.nativeElement.textContent).toContain("1.842s");
    expect(fixture.nativeElement.textContent).toContain("Mario");
  });

  it("should respect showGlobalRecords, showLaneRecords, and showDates settings", () => {
    fixture.componentRef.setInput("widget", {
      id: "w-tr",
      widgetType: "track-records",
      x: 0,
      y: 0,
      width: 1840,
      height: 360,
      zIndex: 100,
      customSettings: {
        showGlobalRecords: false,
        showLaneRecords: true,
        showDates: false,
      },
    });
    fixture.componentRef.setInput("parent", {
      recordData: {
        overall: {
          fastestLap: {
            value: 3.1,
            holderNickname: "Driver A",
            date: 1797022641000,
          },
          laneFastestLap: [
            { value: 3.2, holderNickname: "Driver A", date: 1797022641000 },
          ],
        },
      },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll(".record-card").length).toBe(
      0,
    );
    expect(
      fixture.nativeElement.querySelectorAll(".lane-record-card").length,
    ).toBe(1);
    expect(
      fixture.nativeElement.querySelectorAll(".lane-stat-date").length,
    ).toBe(0);
  });

  it("should validate lap and score values safely", () => {
    expect(component.getValidLapValue(null)).toBeNull();
    expect(component.getValidLapValue({ value: 0 })).toBeNull();
    expect(component.getValidLapValue({ value: -1 })).toBeNull();
    expect(component.getValidLapValue({ value: 1000000 })).toBeNull();
    expect(component.getValidLapValue({ value: 3.123 })).toBe(3.123);

    expect(component.getValidScoreValue(undefined)).toBeNull();
    expect(component.getValidScoreValue({ value: 0 })).toBeNull();
    expect(component.getValidScoreValue({ value: 12.5 })).toBe(12.5);
  });
});
