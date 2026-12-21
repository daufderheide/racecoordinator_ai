import { Component, computed, input } from "@angular/core";

/** A pin or input to light up on the drawing. */
export interface HwArtLight {
  label: string;
  color: string;
}

export type HwArtKind = "arduino" | "trackmate" | "phidget" | "ds" | "bart";

/**
 * Neon line drawings of the track hardware, in the RCAI style. Used on the
 * add-hardware tiles and on each interface card instead of photos. The
 * Arduino drawing lights up the pins in use; Trackmate and DS show a dot per
 * lane in its colour.
 */
@Component({
  standalone: true,
  selector: "app-hw-art",
  templateUrl: "./hw-art.component.html",
  styleUrls: ["./hw-art.component.css"],
})
export class HwArtComponent {
  kind = input.required<HwArtKind>();
  /** Small (tile) or large (card, with pin labels). */
  size = input<"tile" | "card">("tile");
  /** Arduino: used pins. Trackmate/DS: one entry per lane. */
  lights = input<HwArtLight[]>([]);

  /** Unique filter id, so several drawings on one page don't clash. */
  readonly glowId = `hw-glow-${Math.random().toString(36).slice(2, 9)}`;

  /** Arduino pins along the top header, at most 12 shown. */
  readonly pins = computed(() =>
    this.lights()
      .slice(0, 12)
      .map((l, i) => ({ ...l, x: 60 + i * 22 })),
  );

  /** Lane dots for Trackmate / DS, at most 8. */
  readonly dots = computed(() =>
    this.lights()
      .slice(0, 8)
      .map((l, i) => ({ ...l, x: 180 + i * 22 })),
  );

  /** Phidget terminal strip pins (up to 6 on each side of the I/O board, 12 max). */
  readonly phidgetPins = computed(() =>
    this.lights()
      .slice(0, 12)
      .map((l, i) => {
        const right = i >= 6;
        const row = right ? i - 6 : i;
        return {
          ...l,
          cx: right ? 308 : 202,
          cy: 58 + row * 16,
          tx: right ? 299 : 211,
          anchor: right ? "end" : "start",
        };
      }),
  );
}
