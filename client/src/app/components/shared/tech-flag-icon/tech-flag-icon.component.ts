import { Component, input } from "@angular/core";

/**
 * The tech-inspection flag (#1262): a black flag with an orange disc, like the motorsport
 * "meatball" flag that calls a car into the pits. A thin white edge keeps it visible on dark
 * backgrounds. The parent sets the tooltip and the accessible label.
 */
@Component({
  standalone: true,
  selector: "app-tech-flag-icon",
  template: `<svg
    class="tech-flag-icon"
    viewBox="0 0 30 20"
    [attr.height]="size()"
    [attr.width]="size() * 1.5"
    aria-hidden="true"
    focusable="false"
  >
    <rect
      x="0.75"
      y="0.75"
      width="28.5"
      height="18.5"
      rx="2"
      fill="#000"
      stroke="#fff"
      stroke-width="1.5"
    />
    <circle cx="15" cy="10" r="6" fill="#f97316" />
  </svg>`,
  styles: [":host{display:inline-flex;vertical-align:middle;line-height:0}"],
})
export class TechFlagIconComponent {
  /** The flag's height in pixels; it's 1.5 times as wide. */
  size = input<number>(18);
}
