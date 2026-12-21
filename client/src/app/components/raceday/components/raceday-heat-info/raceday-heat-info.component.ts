import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  input,
  OnDestroy,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { TextInfoFitHelper } from "@app/components/raceday/utils/text-info-fit.helper";
import { PartTextStyleDirective } from "@app/directives/part-text-style.directive";
import { Race } from "@app/models/race";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { Heat } from "@app/race/heat";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-heat-info",
  templateUrl: "./raceday-heat-info.component.html",
  styleUrls: ["./raceday-heat-info.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [PartTextStyleDirective, CommonModule, TranslatePipe],
})
export class RacedayHeatInfoComponent implements AfterViewInit, OnDestroy {
  heat = input<Heat | undefined>(undefined);
  race = input<Race | undefined>(undefined);
  totalHeats = input<number>(0);
  widget = input<AbsoluteWidgetNode | null>(null);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  /** Whether the label prefix is shown. On by default (#1311). */
  showLabel = computed(
    () => this.widget()?.customSettings?.["showLabel"] !== false,
  );

  /** Custom label text, or "" to use the translated default (#1311). */
  customLabelText = computed(() => {
    const custom = this.widget()?.customSettings?.["customLabel"];
    return typeof custom === "string" ? custom.trim() : "";
  });

  /**
   * An unlimited practice (Heat Times Through 0) keeps adding heats, so show
   * "Heat 5 of ∞" instead of a total that keeps growing.
   * https://github.com/daufderheide/racecoordinator_ai/issues/471
   */
  totalLabel = computed(() => {
    const r = this.race();
    if (r?.practice && r.heat_times_through === 0) return "∞";
    return this.totalHeats();
  });

  customGroupName = computed(() => {
    const r = this.race();
    const h = this.heat();
    if (!r || !h || !r.group_options?.enabled) return "";
    const names = r.group_options.names;
    const groupIdx = h.group;
    if (names && names[groupIdx] && names[groupIdx].trim() !== "") {
      return names[groupIdx].trim();
    }
    return "";
  });

  private infoPanel = viewChild<ElementRef<HTMLElement>>("infoPanel");
  private labelText = viewChild<ElementRef<HTMLElement>>("labelText");
  private valueText = viewChild<ElementRef<HTMLElement>>("valueText");
  private resizeObserver?: ResizeObserver;

  constructor() {
    effect(() => {
      this.heat();
      this.race();
      this.totalHeats();
      this.widget();
      this.showLabel();
      this.customLabelText();
      setTimeout(() => this.fitText(), 0);
    });
  }

  ngAfterViewInit() {
    const panelEl = this.infoPanel()?.nativeElement;
    if (panelEl && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.fitText();
      });
      this.resizeObserver.observe(panelEl);
    }
  }

  ngOnDestroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  private fitText() {
    TextInfoFitHelper.fitText(this.infoPanel()?.nativeElement, this.widget());
  }
}
