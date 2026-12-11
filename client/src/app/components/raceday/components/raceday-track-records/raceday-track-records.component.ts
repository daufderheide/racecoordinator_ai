import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  inject,
  input,
  ViewEncapsulation,
} from "@angular/core";
import { DEFAULT_LANE_COLORS } from "@app/components/raceday/components/raceday-lane-column/raceday-lane-column-format.helper";
import { createMockRecordData } from "@app/components/raceday/utils/raceday-mock.utils";
import { AllowFinish, FinishMethod } from "@app/models/heat_scoring";
import { getOverallScoreFormat } from "@app/models/overall_scoring";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { IRecordData, IRecordEntry } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

export interface LaneRecordCardViewModel {
  laneNumber: number;
  bgColor: string;
  fgColor: string;
  lapRecord?: IRecordEntry | null;
  scoreRecord?: IRecordEntry | null;
}

@Component({
  standalone: true,
  selector: "app-raceday-track-records",
  templateUrl: "./raceday-track-records.component.html",
  styleUrls: ["./raceday-track-records.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe, LocalDatePipe],
})
export class RacedayTrackRecordsComponent {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  private readonly translationService = inject(TranslationService, {
    optional: true,
  });

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get showGlobalRecords(): boolean {
    return this.widget()?.customSettings?.["showGlobalRecords"] !== false;
  }

  get showLaneRecords(): boolean {
    return this.widget()?.customSettings?.["showLaneRecords"] !== false;
  }

  get showDates(): boolean {
    return this.widget()?.customSettings?.["showDates"] !== false;
  }

  get recordData(): IRecordData | null {
    const p = this.parent();
    if (p?.recordData) {
      return p.recordData;
    }
    if (p?.isUIEditorMode?.()) {
      return createMockRecordData();
    }
    return null;
  }

  get scoreFormat(): string {
    const rankingMethod =
      this.parent()?.race?.overall_scoring?.rankingMethod ??
      this.parent()?.race?.overallScoring?.rankingMethod;
    return getOverallScoreFormat(rankingMethod);
  }

  get isAllowFinishLapBasedRace(): boolean {
    const race = this.parent()?.race;
    const hs = race?.heat_scoring || race?.heatScoring;
    if (!hs) return false;
    return (
      (hs.finishMethod === FinishMethod.Lap || hs.finishMethod === "LAP") &&
      (hs.allowFinish === AllowFinish.AF_ALLOW ||
        hs.allowFinish === "ALLOW_FINISH")
    );
  }

  get trackLanes(): any[] {
    const p = this.parent();
    return p?.track?.lanes || p?.race?.track?.lanes || [];
  }

  get laneRecordCards(): LaneRecordCardViewModel[] {
    const overall = this.recordData?.overall;
    const laneFastestLap = overall?.laneFastestLap || [];
    const laneHighestScore = overall?.laneHighestScore || [];
    const lanes = this.trackLanes;
    const count = Math.max(
      laneFastestLap.length,
      laneHighestScore.length,
      lanes.length > 0 && laneFastestLap.length > 0 ? lanes.length : 0,
    );
    if (count === 0) return [];

    return Array.from({ length: count }, (_, idx) => {
      const lane = lanes[idx];
      return {
        laneNumber: idx + 1,
        bgColor:
          lane?.background_color ||
          DEFAULT_LANE_COLORS[idx % DEFAULT_LANE_COLORS.length],
        fgColor: lane?.foreground_color || "#ffffff",
        lapRecord: laneFastestLap[idx] || null,
        scoreRecord: laneHighestScore[idx] || null,
      };
    });
  }

  getValidLapValue(entry: IRecordEntry | null | undefined): number | null {
    const val = entry?.value;
    if (typeof val === "number" && val > 0 && val < 1000000) {
      return val;
    }
    return null;
  }

  getValidScoreValue(entry: IRecordEntry | null | undefined): number | null {
    const val = entry?.value;
    if (typeof val === "number" && val > 0) {
      return val;
    }
    return null;
  }

  getHolderDisplay(
    entry: IRecordEntry | null | undefined,
    preferTeam = false,
  ): string {
    if (!entry) return "---";
    if (preferTeam && entry.holderTeamName) {
      return entry.holderTeamName;
    }
    return entry.holderNickname || entry.holderName || "---";
  }

  getRecordDate(dateVal: any): Date | null {
    if (!dateVal) return null;
    let ms = 0;
    if (typeof dateVal === "number") {
      ms = dateVal;
    } else if (typeof dateVal?.toNumber === "function") {
      ms = dateVal.toNumber();
    } else if (typeof dateVal === "string") {
      ms = parseInt(dateVal, 10);
    } else {
      ms = Number(dateVal);
    }
    return Number.isFinite(ms) && ms > 0 ? new Date(ms) : null;
  }

  get scoreRecordLabel(): string {
    const translated = this.translationService?.translate?.("RR_SCORE_RECORD");
    if (translated && translated !== "RR_SCORE_RECORD") {
      return translated;
    }
    return "SCORE RECORD";
  }

  get lapRecordLabel(): string {
    const translated = this.translationService?.translate?.("RR_LAP_RECORD");
    if (translated && translated !== "RR_LAP_RECORD") {
      return translated;
    }
    return "LAP RECORD";
  }
}
