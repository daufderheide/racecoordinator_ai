import { CommonModule } from "@angular/common";
import { Component, computed, input, ViewEncapsulation } from "@angular/core";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-status-banner",
  templateUrl: "./raceday-status-banner.component.html",
  styleUrls: ["./raceday-status-banner.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedayStatusBannerComponent {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get bannerSource(): "pastRaceReview" | "custom" {
    return this.widget()?.customSettings?.["bannerSource"] === "custom"
      ? "custom"
      : "pastRaceReview";
  }

  get isVisible(): boolean {
    if (this.parent()?.isUIEditorMode?.()) return true;
    if (this.bannerSource === "custom") return true;
    return Boolean(this.parent()?.isReviewingPastRace);
  }

  get messageKey(): string {
    const custom = this.widget()?.customSettings?.["customText"];
    if (custom) return custom;
    return this.bannerSource === "pastRaceReview"
      ? "RD_BANNER_PAST_RACE_REVIEW"
      : "RD_BANNER_DEFAULT";
  }

  onReturnLive(): void {
    this.parent()?.router?.navigate?.(["/race-results"]);
  }
}
