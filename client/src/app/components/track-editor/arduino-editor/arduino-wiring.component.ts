import { Component, inject, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { HwArtLight } from "@app/components/track-editor/hw-art/hw-art.component";
import { Lane } from "@app/models/lane";
import { ArduinoConfig } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import { getPinAction, PinGroup } from "./arduino-pin.helper";

/** What the wiring view needs from the Arduino editor. */
export interface ArduinoWiringHost {
  config(): ArduinoConfig | null | undefined;
  lanes(): Lane[];
  isEditMode(): boolean;
  availablePins: number[];
  availableAnalogPins: number[];
  getPinBehavior(isDigital: boolean, pin: number): number;
  setPinAction(isDigital: boolean, pin: number, action: string): void;
  isPinActive(isDigital: boolean, pin: number): boolean;
  getFilteredActions(isDigital: boolean, pin: number): PinGroup[];
}

interface PinRef {
  isDigital: boolean;
  pin: number;
}

interface PinOption {
  value: string;
  label: string;
}

export interface WireRow {
  /** Pin action, e.g. "lap_0" or "master_relay". */
  job: string;
  badge: string;
  name: string;
  color: string | null;
  fg: string | null;
  current: string;
  options: PinOption[];
}

export interface WireGroup {
  key: string;
  icon: string;
  titleKey: string;
  rows: WireRow[];
}

const RELAY_COLOR = "#22c55e";
const CALL_COLOR = "#a78bfa";
const OTHER_COLOR = "#38bdf8";

const pinValue = (r: PinRef): string => `${r.isDigital ? "d" : "a"}${r.pin}`;
const pinLabel = (r: PinRef): string => `${r.isDigital ? "D" : "A"}${r.pin}`;

/**
 * Arduino wiring set up by job (#UX): lap sensor, relay and call button per
 * lane, the master relay and call button, and the flag lights. Each job gets
 * one pin picker; the pin-by-pin grid stays available behind a button.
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

  /** Every pin in use and its job, for the board drawing. */
  lights(): HwArtLight[] {
    const lanes = this.host().lanes();
    const out: HwArtLight[] = [];
    for (const ref of this.allPins()) {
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
    return this.allPins().length;
  }

  groups(): WireGroup[] {
    const config = this.host().config();
    const lanes = this.host().lanes();
    const key = [
      config?.digitalIds?.join(","),
      config?.analogIds?.join(","),
      config?.hardwareType,
      lanes.map((l) => l.background_color).join(","),
      this.host().isEditMode(),
    ].join("|");
    if (this.cache?.key === key) return this.cache.groups;
    const groups = this.buildGroups(lanes);
    this.cache = { key, groups };
    return groups;
  }

  isLive(row: WireRow): boolean {
    const ref = this.parse(row.current);
    return !!ref && this.host().isPinActive(ref.isDigital, ref.pin);
  }

  /** Moves a job to another pin (or to none). */
  setPin(row: WireRow, value: string): void {
    if (value === row.current) return;
    const old = this.parse(row.current);
    if (old) this.host().setPinAction(old.isDigital, old.pin, "");
    const next = this.parse(value);
    if (next) this.host().setPinAction(next.isDigital, next.pin, row.job);
    this.cache = null;
  }

  private buildGroups(lanes: Lane[]): WireGroup[] {
    const laneRow = (job: string, i: number): WireRow =>
      this.row(
        job,
        `L${i + 1}`,
        "",
        lanes[i]?.background_color ?? null,
        lanes[i]?.foreground_color ?? null,
      );
    const groups: WireGroup[] = [
      {
        key: "lap",
        icon: "flag",
        titleKey: "AE_WIRING_LAP",
        rows: lanes.map((_, i) => laneRow(`lap_${i}`, i)),
      },
      {
        key: "relay",
        icon: "power",
        titleKey: "AE_WIRING_RELAYS",
        rows: [
          this.row(
            "master_relay",
            this.t.translate("AE_WIRING_ALL"),
            this.t.translate("AE_PIN_RELAY"),
            null,
            null,
          ),
          ...lanes.map((_, i) => laneRow(`relay_${i}`, i)),
        ],
      },
      {
        key: "call",
        icon: "front_hand",
        titleKey: "AE_WIRING_CALL",
        rows: [
          this.row(
            "master_call",
            this.t.translate("AE_WIRING_ALL"),
            this.t.translate("AE_PIN_MASTER_CALL"),
            null,
            null,
          ),
          ...lanes.map((_, i) => laneRow(`call_${i}`, i)),
        ],
      },
      {
        key: "lights",
        icon: "lightbulb",
        titleKey: "AE_WIRING_LIGHTS",
        rows: [
          this.row(
            "analogled_green",
            "●",
            this.t.translate("AE_PIN_ANALOG_LED_GREEN_FLAG"),
            "#22c55e",
            "#0b1220",
          ),
          this.row(
            "analogled_yellow",
            "●",
            this.t.translate("AE_PIN_ANALOG_LED_YELLOW_FLAG"),
            "#facc15",
            "#0b1220",
          ),
          ...[1, 2, 3, 4, 5].map((n) =>
            this.row(
              `analogled_countdown_${n}`,
              "●",
              this.t.translate("AE_PIN_ANALOG_LED_COUNTDOWN", { num: n }),
              "#ef4444",
              "#fff",
            ),
          ),
        ],
      },
    ];
    // Keep the jobs this board can do at all.
    for (const g of groups) {
      g.rows = g.rows.filter((r) => r.options.length > 1 || r.current);
    }
    return groups.filter((g) => g.rows.length > 0);
  }

  private row(
    job: string,
    badge: string,
    name: string,
    color: string | null,
    fg: string | null,
  ): WireRow {
    const current = this.pinOf(job);
    const options: PinOption[] = [
      { value: "", label: this.t.translate("AE_WIRING_NONE") },
    ];
    for (const ref of this.allPins()) {
      const value = pinValue(ref);
      if (value === (current ? pinValue(current) : "")) {
        options.push({ value, label: pinLabel(ref) });
        continue;
      }
      const behavior = this.host().getPinBehavior(ref.isDigital, ref.pin);
      if (getPinAction(behavior) !== "") continue; // pin busy
      const can = this.host()
        .getFilteredActions(ref.isDigital, ref.pin)
        .some((g) => g.actions.some((a) => a.value === job));
      if (can) options.push({ value, label: pinLabel(ref) });
    }
    return {
      job,
      badge,
      name,
      color,
      fg,
      current: current ? pinValue(current) : "",
      options,
    };
  }

  private pinOf(job: string): PinRef | null {
    for (const ref of this.allPins()) {
      if (
        getPinAction(this.host().getPinBehavior(ref.isDigital, ref.pin)) === job
      ) {
        return ref;
      }
    }
    return null;
  }

  private allPins(): PinRef[] {
    return [
      ...this.host().availablePins.map((pin) => ({ isDigital: true, pin })),
      ...this.host().availableAnalogPins.map((pin) => ({
        isDigital: false,
        pin,
      })),
    ];
  }

  private parse(value: string): PinRef | null {
    const m = /^([da])(\d+)$/.exec(value || "");
    return m ? { isDigital: m[1] === "d", pin: Number(m[2]) } : null;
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
