import { CommonModule } from "@angular/common";
import { Component, computed, input, ViewEncapsulation } from "@angular/core";
import {
  getPartHorizontalOffset,
  getPartVerticalOffset,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-leaderboard",
  templateUrl: "./raceday-leaderboard.component.html",
  styleUrls: ["./raceday-leaderboard.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [PartTextStyleDirective, CommonModule, TranslatePipe],
})
export class RacedayLeaderboardComponent {
  leaderboardEntries = input<any[]>([]);
  widget = input<AbsoluteWidgetNode | null>(null);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );
  isGroup = input<boolean>(false);
  groupNumber = input<number>(0);
  groupEnabled = input<boolean>(false);
  groupNames = input<string[]>([]);

  customGroupName = computed(() => {
    const names = this.groupNames();
    const num = this.groupNumber();
    if (names && names[num] && names[num].trim() !== "") {
      return names[num].trim();
    }
    return "";
  });

  isGroupBoard = computed(() => {
    return this.isGroup() || this.widget()?.widgetType === "group-leaderboard";
  });

  sortedLeaderboardEntries = computed(() => {
    return [...this.leaderboardEntries()].sort((a, b) => {
      const aRank = a.rank || 0;
      const bRank = b.rank || 0;
      if (aRank === 0) return 1;
      if (bRank === 0) return -1;
      return aRank - bRank;
    });
  });

  trackByLeaderboardEntry(index: number, entry: any): string {
    return entry.entityId || String(index);
  }

  getLeaderboardPosition(entry: any): number {
    const sorted = this.sortedLeaderboardEntries();
    const pos = sorted.findIndex((e) => e.entityId === entry.entityId);
    return pos >= 0 ? pos : 0;
  }

  getLeaderboardScoreFormat(entry: any): string {
    const customDecimals = this.widget()?.customSettings?.["decimalPlaces"];
    if (customDecimals !== undefined && customDecimals !== null) {
      const d = Math.min(3, Math.max(0, Number(customDecimals)));
      return `1.${d}-${d}`;
    }
    if (!entry) return "1.0-0";
    if (entry.isTime !== undefined) {
      return entry.isTime ? "1.3-3" : "1.2-2";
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
