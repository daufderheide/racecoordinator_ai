import { CommonModule } from "@angular/common";
import { Component, computed, input, ViewEncapsulation } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { EloScope } from "@app/components/raceday/helpers/raceday-window-context.helper";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-elo-filter-bar",
  templateUrl: "./raceday-elo-filter-bar.component.html",
  styleUrls: ["./raceday-elo-filter-bar.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class RacedayEloFilterBarComponent {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get eloScope(): EloScope {
    return this.parent()?.eloScope === "team" ? "team" : "driver";
  }

  get eloViewFilter(): string {
    return this.parent()?.eloViewFilter || "all";
  }

  setScope(scope: EloScope): void {
    this.parent()?.setEloScope?.(scope);
  }

  onViewFilterChange(val: any): void {
    this.parent()?.setEloViewFilter?.(String(val || "all"));
  }
}
