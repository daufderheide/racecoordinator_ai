import { Component, inject, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { HwArtLight } from "@app/components/track-editor/hw-art/hw-art.component";
import { Lane } from "@app/models/lane";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import { getPinAction } from "./arduino-pin.helper";
import {
  ArduinoWiringHost,
  parsePinValue,
  resolvedPins,
  retargetLedString,
  WireGroup,
  WireRow,
  WiringBuilder,
} from "./arduino-wiring.helper";

export type {
  ArduinoWiringHost,
  WireGroup,
  WireRow,
  WiringPinDescriptor,
} from "./arduino-wiring.helper";

export interface LegendItem {
  key: string;
  titleKey: string;
  color: string;
}

export const WIRING_GROUP_COLORS: Record<string, string> = {
  lap: "#ef4444",
  segment: "#f97316",
  pit: "#facc15",
  relay: "#22c55e",
  call: "#a78bfa",
  voltage: "#ec4899",
  lights: "#38bdf8",
  rgb: "#2dd4bf",
};

const OTHER_COLOR = "#38bdf8";

/**
 * Arduino wiring set up by job (#UX): every job a pin can do gets a pin picker here, grouped by
 * kind (lap and section sensors, pits, relays, call buttons, voltage dividers, lights, RGB LED
 * strings and pins reserved for the user's own sketch), so the pin-by-pin grid is never needed.
 * Groups that are rarely used stay folded until one of their jobs has a pin.
 */
@Component({
  standalone: true,
  selector: "app-arduino-wiring",
  templateUrl: "./arduino-wiring.component.html",
  styleUrls: ["./arduino-wiring.component.css"],
  imports: [
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class ArduinoWiringComponent {
  host = input.required<ArduinoWiringHost>();
  private readonly t = inject(TranslationService);

  private cache: { key: string; groups: WireGroup[] } | null = null;
  /** Groups the user opened or folded; the others follow their default. */
  private readonly folded: Record<string, boolean> = {};

  /** Every pin in use and its job, for the board drawing. */
  lights(): HwArtLight[] {
    const lanes = this.host().lanes();
    const out: HwArtLight[] = [];
    for (const desc of resolvedPins(this.host())) {
      const action = getPinAction(desc.behavior);
      if (!action || action === "reserved") continue;
      out.push({
        label: desc.artLabel ?? desc.label,
        color: this.colorOf(action, lanes),
      });
    }
    return out;
  }

  /** Every configurable behavior group for this board and its indicator colour. */
  legendItems(): LegendItem[] {
    return this.groups()
      .filter((g) => g.key !== "reserved")
      .map((g) => ({
        key: g.key,
        titleKey: g.titleKey,
        color: WIRING_GROUP_COLORS[g.key] ?? OTHER_COLOR,
      }));
  }

  /** Number of pins in use. */
  usedCount(): number {
    return this.lights().length;
  }

  totalPins(): number {
    return resolvedPins(this.host()).length;
  }

  groups(): WireGroup[] {
    const host = this.host();
    const config = host.config();
    const lanes = host.lanes();
    const key = host.wiringCacheKey
      ? host.wiringCacheKey()
      : [
          config?.digitalIds?.join(","),
          config?.analogIds?.join(","),
          config?.hardwareType,
          lanes.map((l) => l.background_color).join(","),
          host.isEditMode(),
          host.supportsRgbLeds,
        ].join("|");
    if (this.cache?.key === key) return this.cache.groups;
    const groups = new WiringBuilder(host, this.t).build();
    this.cache = { key, groups };
    return groups;
  }

  /** Rarely used groups start folded while none of their jobs has a pin. */
  isFolded(group: WireGroup): boolean {
    return this.folded[group.key] ?? (group.optional && group.used === 0);
  }

  toggleFold(group: WireGroup): void {
    this.folded[group.key] = !this.isFolded(group);
  }

  /** Opens a group (used by the settings search). */
  unfold(key: string): void {
    this.folded[key] = false;
  }

  isLive(row: WireRow): boolean {
    if (!row.current) return false;
    const desc = resolvedPins(this.host()).find((p) => p.value === row.current);
    return !!desc?.active;
  }

  /** Moves a job to another pin (or to none). */
  setPin(row: WireRow, value: string): void {
    if (value === row.current) return;
    const pins = resolvedPins(this.host());
    const oldDesc = pins.find((p) => p.value === row.current);
    const nextDesc = pins.find((p) => p.value === value);
    if (row.job === "led_string") {
      const oldRef = parsePinValue(row.current);
      const nextRef = parsePinValue(value);
      if (oldRef && nextRef) {
        retargetLedString(this.host().config(), oldRef, nextRef);
      }
    }
    oldDesc?.setAction("");
    nextDesc?.setAction(row.job);
    this.cache = null;
  }

  private colorOf(action: string, lanes: Lane[]): string {
    const lane = /_(\d+)$/.exec(action);
    if (action.startsWith("lap_") && lane) {
      return lanes[Number(lane[1])]?.background_color || OTHER_COLOR;
    }
    if (action.startsWith("segment_")) return WIRING_GROUP_COLORS["segment"];
    if (action.startsWith("pit")) return WIRING_GROUP_COLORS["pit"];
    if (action.includes("relay")) return WIRING_GROUP_COLORS["relay"];
    if (action.includes("call")) return WIRING_GROUP_COLORS["call"];
    if (action.startsWith("voltage_")) return WIRING_GROUP_COLORS["voltage"];
    if (action.startsWith("analogled_")) return WIRING_GROUP_COLORS["lights"];
    if (action === "led_string") return WIRING_GROUP_COLORS["rgb"];
    return OTHER_COLOR;
  }
}
