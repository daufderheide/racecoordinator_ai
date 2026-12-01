import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  output,
} from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

@Component({
  standalone: true,
  selector: "app-editor-section",
  templateUrl: "./editor-section.component.html",
  styleUrls: ["./editor-section.component.css"],
  imports: [CommonModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorSectionComponent {
  titleKey = input<string | undefined>(undefined);
  titleText = input<string | undefined>(undefined);
  expanded = model<boolean>(true);
  sectionId = input<string | undefined>(undefined);
  headerId = input<string | undefined>(undefined);
  headingLevel = input<"h1" | "h2" | "h3" | "h4">("h1");
  collapsible = input<boolean>(true);
  bordered = input<boolean>(false);
  disabled = input<boolean>(false);
  disabledBadgeKey = input<string | undefined>(undefined);
  disabledTooltipKey = input<string | undefined>(undefined);
  customClass = input<string | undefined>(undefined);
  /** "card": a header with an icon and a summary line, in the Widget Configuration look. */
  variant = input<"default" | "card">("default");
  /** Material icon shown in a card header. */
  icon = input<string | undefined>(undefined);
  /** One line under a card's title with the section's key values. */
  summary = input<string | undefined>(undefined);
  /** A card for an optional feature: a switch in its header turns it on and off. */
  switchable = input<boolean>(false);
  /** Whether that feature is on. While off, the card stays closed. */
  enabled = model<boolean>(true);
  /** The switch can't be changed (read-only editor, or the feature isn't available). */
  switchLocked = input<boolean>(false);
  switchId = input<string | undefined>(undefined);
  switchLabel = input<string | undefined>(undefined);

  toggle = output<boolean>();
  /** The header switch was flipped by the user. */
  enabledToggled = output<boolean>();

  /** The body is shown: open, not disabled, and (for an optional feature) on. */
  isOpen(): boolean {
    return (
      this.expanded() &&
      !this.disabled() &&
      (!this.switchable() || this.enabled())
    );
  }

  onSwitchClick(event: Event) {
    event.stopPropagation();
    if (this.switchLocked()) return;
    const next = !this.enabled();
    this.enabled.set(next);
    this.enabledToggled.emit(next);
    if (next && !this.expanded()) {
      this.expanded.set(true);
      this.toggle.emit(true);
    }
  }

  onHeaderClick(_event: MouseEvent) {
    if (this.disabled() || !this.collapsible()) return;
    if (this.switchable() && !this.enabled()) return;
    this.toggleSection();
  }

  onKeydown(e: Event) {
    if (this.disabled() || !this.collapsible()) return;
    if (this.switchable() && !this.enabled()) return;
    e.preventDefault();
    this.toggleSection();
  }

  private toggleSection() {
    const next = !this.expanded();
    this.expanded.set(next);
    this.toggle.emit(next);
  }
}
