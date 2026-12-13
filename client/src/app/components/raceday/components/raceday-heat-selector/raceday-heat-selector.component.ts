import { CommonModule } from "@angular/common";
import { Component, computed, input, ViewEncapsulation } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-heat-selector",
  templateUrl: "./raceday-heat-selector.component.html",
  styleUrls: ["./raceday-heat-selector.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class RacedayHeatSelectorComponent {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get heats(): any[] {
    const p = this.parent();
    const list = p?.heats || p?.race?.heats || [];
    if (list.length > 0) return list;
    return p?.isUIEditorMode?.()
      ? [{ heatNumber: 1 }, { heatNumber: 2 }, { heatNumber: 3 }]
      : [];
  }

  get selectedIndex(): number {
    const idx = this.parent()?.selectedHeatIndex ?? 0;
    return Math.max(0, Math.min(idx, Math.max(0, this.heats.length - 1)));
  }

  onSelectIndex(idx: any): void {
    this.parent()?.setSelectedHeatIndex?.(Number(idx) || 0);
  }

  stepHeat(delta: number): void {
    this.onSelectIndex(this.selectedIndex + delta);
  }
}
