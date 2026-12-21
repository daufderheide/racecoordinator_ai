import { Lane } from "@app/models/lane";
import { ArduinoConfig } from "@app/models/track";
import { TranslationService } from "@app/services/translation.service";

import { getPinAction, PinGroup } from "./arduino-pin.helper";

/** What the wiring view needs from the interface editor (Arduino or Phidget). */
export interface ArduinoWiringHost {
  config(): any;
  lanes(): Lane[];
  isEditMode(): boolean;
  /** Which board on the track (0-based); makes the element ids unique. */
  index(): number;
  availablePins: number[];
  availableAnalogPins: number[];
  /** False when the sketch on the board is too old for RGB LED strings. */
  supportsRgbLeds?: boolean;
  /** Optional flat pin list for boards with custom pin banks (e.g. Phidget). */
  wiringPins?: () => WiringPinDescriptor[];
  /** Element id prefix; defaults to "arduino-wiring". */
  wiringPrefix?: () => string;
  /** Optional cache key overriding default Arduino config array checks. */
  wiringCacheKey?: () => string;
  getPinBehavior(isDigital: boolean, pin: number): number;
  setPinAction(isDigital: boolean, pin: number, action: string): void;
  isPinActive(isDigital: boolean, pin: number): boolean;
  getFilteredActions(isDigital: boolean, pin: number): PinGroup[];
}

export interface WiringPinDescriptor {
  value: string;
  label: string;
  /** Short label rendered on the board SVG; defaults to `label`. */
  artLabel?: string;
  behavior: number;
  active: boolean;
  actions: PinGroup[];
  setAction: (action: string) => void;
}

export interface PinRef {
  isDigital: boolean;
  pin: number;
}

export interface PinOption {
  value: string;
  label: string;
}

export interface WireRow {
  /** Unique in its group: the job, or the job and pin for jobs many pins can do. */
  key: string;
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
  /** Folded away until opened when none of its jobs has a pin. */
  optional: boolean;
  /** How many of its jobs have a pin. */
  used: number;
}

/** Jobs that any number of pins can do: every pin gets its own row. */
export const MULTI_PIN_JOBS = ["led_string", "reserved"];

/** Most RGB LED strings the sketch has memory for: Uno 5, Mega 8. */
export function maxLedStrings(hardwareType: number | undefined): number {
  return hardwareType === 1 ? 8 : 5;
}

export const pinValue = (r: PinRef): string =>
  `${r.isDigital ? "d" : "a"}${r.pin}`;
export const pinLabel = (r: PinRef): string =>
  `${r.isDigital ? "D" : "A"}${r.pin}`;

export function parsePinValue(value: string): PinRef | null {
  const m = /^([da])(\d+)$/.exec(value || "");
  return m ? { isDigital: m[1] === "d", pin: Number(m[2]) } : null;
}

/** The pin number LED strings are stored under: analog pins count from 1000. */
export function ledStringPin(ref: PinRef): number {
  return ref.isDigital ? ref.pin : ref.pin + 1000;
}

export function allPins(host: ArduinoWiringHost): PinRef[] {
  return [
    ...host.availablePins.map((pin) => ({ isDigital: true, pin })),
    ...host.availableAnalogPins.map((pin) => ({ isDigital: false, pin })),
  ];
}

/** Normalized pin descriptors across Arduino and other hardware interfaces. */
export function resolvedPins(host: ArduinoWiringHost): WiringPinDescriptor[] {
  if (host.wiringPins) {
    return host.wiringPins();
  }
  return allPins(host).map((ref) => ({
    value: pinValue(ref),
    label: pinLabel(ref),
    behavior: host.getPinBehavior(ref.isDigital, ref.pin),
    active: host.isPinActive(ref.isDigital, ref.pin),
    actions: host.getFilteredActions(ref.isDigital, ref.pin),
    setAction: (action: string) =>
      host.setPinAction(ref.isDigital, ref.pin, action),
  }));
}

/** The pins doing a job, in board order. */
export function pinsDoing(host: ArduinoWiringHost, job: string): PinRef[] {
  return allPins(host).filter(
    (ref) => getPinAction(host.getPinBehavior(ref.isDigital, ref.pin)) === job,
  );
}

/**
 * Moving an LED string to another pin keeps its settings: the string is re-pointed before the
 * old pin is freed (which would delete it) and the new pin set (which would add a blank one).
 */
export function retargetLedString(
  config: ArduinoConfig | null | undefined,
  from: PinRef,
  to: PinRef,
): void {
  const ls = config?.ledStrings?.find((s) => s.pin === ledStringPin(from));
  if (ls) ls.pin = ledStringPin(to);
}

/** Builds the wiring groups: one picker per job, grouped by kind. */
export class WiringBuilder {
  private readonly pins: WiringPinDescriptor[];

  constructor(
    private readonly host: ArduinoWiringHost,
    private readonly t: TranslationService,
  ) {
    this.pins = resolvedPins(host);
  }

  build(): WireGroup[] {
    const lanes = this.host.lanes();
    const groups: WireGroup[] = [
      this.group("lap", "flag", "AE_WIRING_LAP", false, this.laneRows("lap")),
      this.group(
        "segment",
        "linear_scale",
        "AE_WIRING_SECTIONS",
        true,
        this.laneRows("segment"),
      ),
      this.group("pit", "local_gas_station", "AE_WIRING_PITS", true, [
        ...lanes.flatMap((_, i) => [
          this.laneRow(`pitin_${i}`, i, "AE_WIRING_PIT_IN"),
          this.laneRow(`pitout_${i}`, i, "AE_WIRING_PIT_OUT"),
          this.laneRow(`pitinout_${i}`, i, "AE_WIRING_PIT_IN_OUT"),
        ]),
      ]),
      this.group("relay", "power", "AE_WIRING_RELAYS", false, [
        this.allRow("master_relay", "AE_PIN_RELAY"),
        ...this.laneRows("relay"),
      ]),
      this.group("call", "front_hand", "AE_WIRING_CALL", false, [
        this.allRow("master_call", "AE_PIN_MASTER_CALL"),
        ...this.laneRows("call"),
      ]),
      this.group(
        "voltage",
        "speed",
        "AE_WIRING_VOLTAGE",
        true,
        this.laneRows("voltage"),
      ),
      this.group("lights", "lightbulb", "AE_WIRING_LIGHTS", false, [
        this.lightRow("analogled_green", "AE_PIN_ANALOG_LED_GREEN_FLAG", {
          color: "#22c55e",
          fg: "#0b1220",
        }),
        this.lightRow("analogled_yellow", "AE_PIN_ANALOG_LED_YELLOW_FLAG", {
          color: "#facc15",
          fg: "#0b1220",
        }),
        ...[1, 2, 3, 4, 5].map((n) =>
          this.lightRow(
            `analogled_countdown_${n}`,
            "AE_PIN_ANALOG_LED_COUNTDOWN",
            { color: "#ef4444", fg: "#fff" },
            { num: n },
          ),
        ),
        ...lanes.map((_, i) =>
          this.laneRow(
            `analogled_heat_leader_${i}`,
            i,
            "AE_WIRING_HEAT_LEADER",
          ),
        ),
      ]),
      this.group(
        "rgb",
        "gradient",
        "AE_WIRING_RGB",
        true,
        this.multiRows("led_string", "AE_LED_STRING"),
      ),
      this.group(
        "reserved",
        "block",
        "AE_WIRING_RESERVED",
        true,
        this.multiRows("reserved", "AE_WIRING_RESERVED_ROW"),
      ),
    ];
    // Keep the jobs this board can do at all.
    for (const g of groups) {
      g.rows = g.rows.filter((r) => r.options.length > 1 || r.current);
    }
    return groups.filter((g) => g.rows.length > 0);
  }

  private group(
    key: string,
    icon: string,
    titleKey: string,
    optional: boolean,
    rows: WireRow[],
  ): WireGroup {
    const used = rows.filter((r) => r.current).length;
    return { key, icon, titleKey, rows, optional, used };
  }

  private laneRows(prefix: string): WireRow[] {
    return this.host.lanes().map((_, i) => this.laneRow(`${prefix}_${i}`, i));
  }

  private laneRow(job: string, lane: number, nameKey?: string): WireRow {
    const l = this.host.lanes()[lane];
    return this.row(job, {
      badge: `L${lane + 1}`,
      name: nameKey ? this.t.translate(nameKey) : "",
      color: l?.background_color ?? null,
      fg: l?.foreground_color ?? null,
    });
  }

  private allRow(job: string, nameKey: string): WireRow {
    return this.row(job, {
      badge: this.t.translate("AE_WIRING_ALL"),
      name: this.t.translate(nameKey),
      color: null,
      fg: null,
    });
  }

  private lightRow(
    job: string,
    nameKey: string,
    colors: { color: string; fg: string },
    params?: Record<string, unknown>,
  ): WireRow {
    return this.row(job, {
      badge: "●",
      name: this.t.translate(nameKey, params),
      ...colors,
    });
  }

  /** One row per pin doing the job, and an empty row to add another pin. */
  private multiRows(job: string, nameKey: string): WireRow[] {
    const name = this.t.translate(nameKey);
    const used = this.pins.filter((p) => getPinAction(p.behavior) === job);
    const rows = used.map((desc, i) =>
      this.row(
        job,
        { badge: `${i + 1}`, name, color: null, fg: null },
        desc,
        `${job}:${desc.value}`,
      ),
    );
    const full =
      job === "led_string" &&
      used.length >= maxLedStrings(this.host.config()?.hardwareType);
    if (!full) {
      rows.push(
        this.row(
          job,
          {
            badge: "+",
            name: this.t.translate("AE_WIRING_ADD_PIN"),
            color: null,
            fg: null,
          },
          null,
          `${job}:new`,
        ),
      );
    }
    return rows;
  }

  private row(
    job: string,
    look: Pick<WireRow, "badge" | "name" | "color" | "fg">,
    current: WiringPinDescriptor | null | undefined = undefined,
    key = job,
  ): WireRow {
    const pin =
      current === undefined
        ? (this.pins.find((p) => getPinAction(p.behavior) === job) ?? null)
        : current;
    const currentValue = pin ? pin.value : "";
    const options: PinOption[] = [
      { value: "", label: this.t.translate("AE_WIRING_NONE") },
    ];
    for (const desc of this.pins) {
      const value = desc.value;
      if (value === currentValue) {
        options.push({ value, label: desc.label });
        continue;
      }
      if (this.canDo(desc, job)) {
        options.push({ value, label: desc.label });
      }
    }
    return { key, job, ...look, current: currentValue, options };
  }

  /** A free pin that offers the job (and the job is not switched off). */
  private canDo(desc: WiringPinDescriptor, job: string): boolean {
    if (getPinAction(desc.behavior) !== "") return false; // pin busy
    return desc.actions.some((g) =>
      g.actions.some((a) => a.value === job && !a.disabled),
    );
  }
}
