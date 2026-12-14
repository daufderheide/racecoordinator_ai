import { CommonModule } from "@angular/common";
import { Component, computed, input } from "@angular/core";
import { LastLapIndicatorState } from "@app/components/raceday/components/raceday-lane-column/raceday-last-lap-indicator.helper";
import { LastLapArrowDirection } from "@app/models/settings";

/**
 * Displays a green or red directional arrow indicating whether a driver's
 * last lap time was better or worse than the configured comparison metric.
 */
@Component({
  standalone: true,
  selector: "app-last-lap-indicator",
  imports: [CommonModule],
  template: `
    @if (isVisible()) {
      <span
        class="last-lap-time-indicator"
        [class.is-better]="state() === 'better'"
        [class.is-worse]="state() === 'worse'"
        data-testid="last-lap-indicator"
        [attr.data-status]="state()"
        role="img"
        [title]="tooltip()"
        [attr.aria-label]="tooltip()"
        [style.font-size.px]="size()"
      >
        <span class="material-icons last-lap-arrow-icon">{{ iconName() }}</span>
      </span>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        vertical-align: middle;
        line-height: 1;
      }

      .last-lap-time-indicator {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        padding: 0.1em;
        background: rgba(15, 23, 42, 0.85);
        border: 1px solid transparent;
        line-height: 1;
        z-index: 5;
      }

      .last-lap-time-indicator.is-better {
        color: #22c55e;
        border-color: rgba(34, 197, 94, 0.45);
      }

      .last-lap-time-indicator.is-worse {
        color: #ef4444;
        border-color: rgba(239, 68, 68, 0.45);
      }

      .last-lap-arrow-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: inherit;
        line-height: 1;
        font-weight: bold;
      }
    `,
  ],
})
export class LastLapIndicatorComponent {
  state = input<LastLapIndicatorState>("none");
  arrowDirection = input<LastLapArrowDirection>("up_better");
  size = input<number | null>(null);
  tooltip = input<string>("");

  isVisible = computed(
    () => this.state() === "better" || this.state() === "worse",
  );

  iconName = computed(() => {
    const isBetter = this.state() === "better";
    if (this.arrowDirection() === "down_better") {
      return isBetter ? "arrow_downward" : "arrow_upward";
    }
    return isBetter ? "arrow_upward" : "arrow_downward";
  });
}
