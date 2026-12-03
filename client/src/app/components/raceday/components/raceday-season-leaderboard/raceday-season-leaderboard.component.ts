import { CommonModule } from "@angular/common";
import { Component, computed, input, ViewEncapsulation } from "@angular/core";
import {
  getPartHorizontalOffset,
  getPartVerticalOffset,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import { SeasonStandingItem } from "@app/models/season";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-season-leaderboard",
  templateUrl: "./raceday-season-leaderboard.component.html",
  styleUrls: ["./raceday-season-leaderboard.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [PartTextStyleDirective, CommonModule, TranslatePipe],
})
export class RacedaySeasonLeaderboardComponent {
  seasonStandings = input<SeasonStandingItem[] | any[]>([]);
  widget = input<AbsoluteWidgetNode | null>(null);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  sortedStandings = computed(() => {
    const list = [...(this.seasonStandings() || [])];
    return list.sort((a, b) => {
      const aPts =
        a.net_points !== undefined
          ? a.net_points
          : a.netPoints !== undefined
            ? a.netPoints
            : a.score || 0;
      const bPts =
        b.net_points !== undefined
          ? b.net_points
          : b.netPoints !== undefined
            ? b.netPoints
            : b.score || 0;
      return bPts - aPts;
    });
  });

  trackByItem(index: number, item: any): string {
    return item.driver_id || item.entityId || String(index);
  }

  getScoreFormat(): string {
    const customDecimals = this.widget()?.customSettings?.["decimalPlaces"];
    if (customDecimals !== undefined && customDecimals !== null) {
      const d = Math.min(3, Math.max(0, Number(customDecimals)));
      return `1.${d}-${d}`;
    }
    return "1.0-0";
  }

  rowHorizontalOffset(isLeader: boolean): number | null {
    return getPartHorizontalOffset(
      this.widget()?.customSettings,
      isLeader ? "overallLeader" : "rest",
    );
  }

  rowVerticalOffset(isLeader: boolean): number | null {
    return getPartVerticalOffset(
      this.widget()?.customSettings,
      isLeader ? "overallLeader" : "rest",
    );
  }
}
