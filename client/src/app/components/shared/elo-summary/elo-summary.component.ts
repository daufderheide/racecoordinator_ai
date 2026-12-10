import { DecimalPipe } from "@angular/common";
import { Component, computed, input, output } from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { LiveDriverRating } from "@app/services/elo-rankings.service";

/**
 * The ELO ranking of the real races (#1252), in the same card as the season
 * standings: Race Day Setup shows it when no season is selected.
 */
@Component({
  standalone: true,
  selector: "app-elo-summary",
  templateUrl: "./elo-summary.component.html",
  styleUrls: [
    "../season-summary/season-summary.component.css",
    "./elo-summary.component.css",
  ],
  imports: [TranslatePipe, DecimalPipe],
})
export class EloSummaryComponent {
  /** The rankings; null while they're loading. */
  rankings = input<LiveDriverRating[] | null>(null);
  compact = input<boolean>(false);

  explore = output<void>();

  rows = computed(() =>
    [...(this.rankings() || [])].sort(
      (a, b) => (a.live_position || 0) - (b.live_position || 0),
    ),
  );

  onExplore(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.explore.emit();
  }
}
