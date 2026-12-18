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
  allPins,
  ArduinoWiringHost,
  parsePinValue,
  pinLabel,
  retargetLedString,
  WireGroup,
  WireRow,
  WiringBuilder,
} from "./arduino-wiring.helper";

export type {
  ArduinoWiringHost,
  WireGroup,
  WireRow,
} from "./arduino-wiring.helper";

const RELAY_COLOR = "#22c55e";
const CALL_COLOR = "#a78bfa";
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
    for (const ref of allPins(this.host())) {
      const action = getPinAction(
        this.host().getPinBehavior(ref.isDigital, ref.pin),
      );
      if (!action || action === "reserved") continue;
      out.push({ label: pinLabel(ref), color: this.colorOf(action, lanes) });
    }
    return out;
  }

  /** Number of pins in use. */
  usedCount(): number {
    return this.lights().length;
  }

  totalPins(): number {
    return allPins(this.host()).length;
  }

  groups(): WireGroup[] {
    const host = this.host();
    const config = host.config();
    const lanes = host.lanes();
    const key = [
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
    const ref = parsePinValue(row.current);
    return !!ref && this.host().isPinActive(ref.isDigital, ref.pin);
  }

  /** Moves a job to another pin (or to none). */
  setPin(row: WireRow, value: string): void {
    if (value === row.current) return;
    const old = parsePinValue(row.current);
    const next = parsePinValue(value);
    if (old && next && row.job === "led_string") {
      retargetLedString(this.host().config(), old, next);
    }
    if (old) this.host().setPinAction(old.isDigital, old.pin, "");
    if (next) this.host().setPinAction(next.isDigital, next.pin, row.job);
    this.cache = null;
  }

  private colorOf(action: string, lanes: Lane[]): string {
    const lane = /_(\d+)$/.exec(action);
    if (action.startsWith("lap_") && lane) {
      return lanes[Number(lane[1])]?.background_color || OTHER_COLOR;
    }
    if (action.includes("relay")) return RELAY_COLOR;
    if (action.includes("call")) return CALL_COLOR;
    return OTHER_COLOR;
  }
}
