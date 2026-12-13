import { CommonModule } from "@angular/common";
import { Component, computed, inject, input } from "@angular/core";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-season-summary-header",
  templateUrl: "./raceday-season-summary-header.component.html",
  styleUrls: ["./raceday-season-summary-header.component.css"],
  imports: [CommonModule, TranslatePipe],
})
export class RacedaySeasonSummaryHeaderComponent {
  private readonly translationService = inject(TranslationService, {
    optional: true,
  });

  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  private get isEditor(): boolean {
    return Boolean(this.parent()?.isUIEditorMode?.());
  }

  private get season(): any {
    return this.parent()?.seasonData;
  }

  get seasonName(): string {
    const name =
      this.season?.name ||
      this.parent()?.seasonName ||
      (this.isEditor && !this.season ? "Sample Season" : "");
    return (
      name ||
      this.translationService?.translate("SR_NO_ACTIVE_SEASON") ||
      "No Active Season"
    );
  }

  get hasDemoRaces(): boolean {
    const races = this.season?.races;
    if (Array.isArray(races)) {
      return races.some((r: any) => Boolean(r?.is_demo || r?.isDemo));
    }
    return this.isEditor;
  }

  get dropsCount(): number {
    if (this.season) {
      return Number(this.season.drops ?? 0);
    }
    return this.isEditor ? 2 : 0;
  }

  get racesRunCount(): number {
    const races = this.season?.races;
    if (Array.isArray(races)) {
      return races.length;
    }
    return this.isEditor && !this.season ? 4 : 0;
  }
}
