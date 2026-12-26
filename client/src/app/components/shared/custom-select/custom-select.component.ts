import {
  AfterContentChecked,
  AfterContentInit,
  booleanAttribute,
  ChangeDetectorRef,
  Component,
  ContentChildren,
  effect,
  ElementRef,
  forwardRef,
  HostListener,
  input,
  model,
  output,
  QueryList,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { FitTextDirective } from "@app/directives/fit-text.directive";

@Component({
  standalone: true,
  selector: "app-custom-option",
  template: `<ng-content></ng-content>`,
})
export class CustomOptionComponent {
  value = input<any>(undefined);
  disabled = input<boolean>(false);
  separator = input(false, { transform: booleanAttribute });
  divider = input(false, { transform: booleanAttribute });
  color = input<string | undefined>(undefined);
  badgeIcon = input<string | undefined>(undefined);
  badgeClass = input<string>("");
  badgeTitle = input<string>("");
  constructor(public elementRef: ElementRef<HTMLElement>) {}

  get hasSeparator(): boolean {
    return this.separator() || this.divider();
  }

  get label(): string {
    return this.elementRef.nativeElement.textContent?.trim() || "";
  }

  get text(): string {
    return this.label;
  }
}

@Component({
  standalone: true,
  selector: "app-custom-select",
  imports: [FitTextDirective],
  templateUrl: "./custom-select.component.html",
  styleUrls: ["./custom-select.component.css"],
  host: {
    "[attr.id]": "id()",
    "[attr.data-value]": "value()",
    "[class.open]": "isOpen",
    "[attr.data-open]": "isOpen",
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomSelectComponent),
      multi: true,
    },
  ],
})
export class CustomSelectComponent
  implements ControlValueAccessor, AfterContentInit, AfterContentChecked
{
  id = input<string>("");
  disabled = input(false);
  multiple = input(false, { transform: booleanAttribute });
  placeholder = input<string>("");
  multiCountText = input<string>("");
  clearTooltip = input<string>("Clear");
  compareWith = input<(o1: any, o2: any) => boolean>(
    (o1: any, o2: any) => o1 === o2,
  );
  extendToPageBottom = input(false, { transform: booleanAttribute });
  maxDropdownHeight = input<number | string | undefined>(undefined);
  fitWidestOption = input(false, { transform: booleanAttribute });
  fitText = input(false, { transform: booleanAttribute });
  widestLabel = input<string>("");
  /** A box at the top of the open list to find an option by typing. */
  searchable = input(false, { transform: booleanAttribute });
  /** Placeholder of that box (already translated). */
  searchPlaceholder = input<string>("");
  /** Shown when nothing matches the typed text (already translated). */
  searchNoMatch = input<string>("");
  readonly change = output<any>();

  /** The text typed in the search box. */
  searchQuery = "";

  @ContentChildren(CustomOptionComponent)
  customOptions!: QueryList<CustomOptionComponent>;

  isOpen = false;
  openUpward = false;
  openRightAligned = false;
  calculatedMaxHeight: string | null = null;
  value = model<any>(undefined);
  selectedLabel: string = "";

  onChange: any = () => {};
  onTouch: any = () => {};

  constructor(
    private elementRef: ElementRef,
    private cdr: ChangeDetectorRef,
  ) {
    effect(() => {
      this.value();
      this.updateSelectedLabel();
    });
  }

  ngAfterContentInit() {
    this.updateSelectedLabel();
    this.customOptions.changes.subscribe(() => {
      this.updateSelectedLabel();
      if (this.isOpen) {
        if (this.extendToPageBottom()) {
          this.checkDropdownPosition();
        }
        this.scrollToSelectedOption();
      }
    });
  }

  ngAfterContentChecked() {
    this.updateSelectedLabel();
  }

  get hasMultipleSelectedOptions(): boolean {
    if (!this.multiple()) return false;
    const val = this.value();
    return Array.isArray(val) && val.length > 0;
  }

  get selectedOptions(): CustomOptionComponent[] {
    if (!this.customOptions) return [];
    if (this.multiple()) {
      return this.customOptions.filter(
        (opt) => !this.isEmptyOption(opt) && this.isSelected(opt.value()),
      );
    }
    const single = this.customOptions.find((opt) =>
      this.isSelected(opt.value()),
    );
    return single ? [single] : [];
  }

  get multiSelectedLabel(): string {
    const count = this.selectedOptions.length;
    if (this.multiCountText()) {
      return this.multiCountText().replace("{count}", String(count));
    }
    return `${count} selected`;
  }

  get resolvedWidestLabel(): string {
    const manual = this.widestLabel();
    if (manual) return manual;
    if (!this.fitWidestOption()) return "";
    let longest = this.placeholder() || "";
    if (this.customOptions) {
      for (const opt of this.customOptions) {
        const label = opt.label || "";
        if (label.length > longest.length) {
          longest = label;
        }
      }
    }
    return longest;
  }

  /** The options shown in the open list: all, or those matching the search box. */
  get visibleOptions(): CustomOptionComponent[] {
    if (!this.customOptions) return [];
    const all = this.customOptions.toArray();
    const q = this.searchable() ? this.searchQuery.trim().toLowerCase() : "";
    if (!q) return all;
    return all.filter((opt) => opt.label.toLowerCase().includes(q));
  }

  onSearchInput(value: string): void {
    this.searchQuery = value;
  }

  /** Enter in the search box picks the first match. */
  onSearchEnter(event: Event): void {
    event.preventDefault();
    const first = this.visibleOptions.find((opt) => !opt.disabled());
    if (first) this.selectOption(first, event);
  }

  private focusSearch(): void {
    if (!this.searchable()) return;
    setTimeout(() => {
      const box = (this.elementRef.nativeElement as HTMLElement).querySelector(
        ".custom-select-search input",
      ) as HTMLInputElement | null;
      box?.focus();
    });
  }

  isEmptyValue(val: any): boolean {
    return val === "" || val === undefined || val === null;
  }

  isEmptyOption(option: CustomOptionComponent): boolean {
    return this.isEmptyValue(option.value());
  }

  isSelected(optValue: any): boolean {
    const fn = this.compareWith() || ((o1: any, o2: any) => o1 === o2);
    if (this.multiple()) {
      const val = this.value();
      const isEmpty = !val || !Array.isArray(val) || val.length === 0;
      if (this.isEmptyValue(optValue)) {
        return isEmpty;
      }
      if (isEmpty) return false;
      return val.some((item: any) => fn(optValue, item));
    }
    if (this.isEmptyValue(optValue) && this.isEmptyValue(this.value())) {
      return true;
    }
    return fn(optValue, this.value());
  }

  updateSelectedLabel() {
    if (!this.customOptions) return;
    if (this.multiple()) {
      const selected = this.selectedOptions;
      let newLabel = "";
      if (selected.length === 0) {
        const allOption = this.customOptions.find((opt) =>
          this.isEmptyOption(opt),
        );
        newLabel = allOption ? allOption.label : this.placeholder();
      } else if (selected.length === 1) {
        newLabel = selected[0].label;
      } else {
        newLabel = this.multiSelectedLabel;
      }
      if (this.selectedLabel !== newLabel) {
        this.selectedLabel = newLabel;
        this.cdr.markForCheck();
      }
      return;
    }

    const selected = this.customOptions.find((opt) =>
      this.isSelected(opt.value()),
    );
    const newLabel = selected ? selected.label : this.placeholder() || "";
    if (this.selectedLabel !== newLabel) {
      this.selectedLabel = newLabel;
      this.cdr.markForCheck();
    }
  }

  writeValue(val: any): void {
    if (this.multiple()) {
      if (Array.isArray(val)) {
        this.value.set([...val]);
      } else if (this.isEmptyValue(val)) {
        this.value.set([]);
      } else {
        this.value.set([val]);
      }
    } else {
      this.value.set(val);
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouch = fn;
  }

  setDisabledState(_isDisabled: boolean): void {}

  toggleOpen() {
    if (this.disabled()) return;
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.searchQuery = "";
      this.checkDropdownPosition();
      this.onTouch();
      this.updateSelectedLabel();
      this.scrollToSelectedOption();
      this.focusSearch();
    }
  }

  private checkDropdownPosition(): void {
    try {
      const el = this.elementRef.nativeElement as HTMLElement;
      const rect = el.getBoundingClientRect();
      const defaultDropdownHeight = 250;
      const innerHeight =
        typeof window !== "undefined" && window.innerHeight > 0
          ? window.innerHeight
          : 768;
      const innerWidth =
        typeof window !== "undefined" && window.innerWidth > 0
          ? window.innerWidth
          : 1024;
      const spaceBelow = innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      const threshold = this.extendToPageBottom() ? 200 : defaultDropdownHeight;
      this.openUpward = spaceBelow < threshold && spaceAbove > spaceBelow;
      this.openRightAligned = rect.left + 350 > innerWidth;

      if (this.extendToPageBottom()) {
        const bottomPadding = 16;
        const availableHeight = this.openUpward
          ? Math.max(100, Math.floor(spaceAbove - bottomPadding))
          : Math.max(100, Math.floor(spaceBelow - bottomPadding));
        this.calculatedMaxHeight = `${availableHeight}px`;
      } else if (
        this.maxDropdownHeight() !== undefined &&
        this.maxDropdownHeight() !== null
      ) {
        const mh = this.maxDropdownHeight();
        this.calculatedMaxHeight = typeof mh === "number" ? `${mh}px` : `${mh}`;
      } else {
        this.calculatedMaxHeight = null;
      }
    } catch {
      this.openUpward = false;
      this.openRightAligned = false;
      this.calculatedMaxHeight = null;
    }
  }

  private updateHorizontalAlignment(dropdown: HTMLElement): void {
    try {
      const innerWidth =
        typeof window !== "undefined" && window.innerWidth > 0
          ? window.innerWidth
          : 1024;
      const triggerRect = (
        this.elementRef.nativeElement as HTMLElement
      ).getBoundingClientRect();
      const dropdownRect = dropdown.getBoundingClientRect();
      const margin = 12;

      if (
        !this.openRightAligned &&
        dropdownRect.right > innerWidth - margin &&
        triggerRect.right >= dropdownRect.width + margin
      ) {
        this.openRightAligned = true;
        this.cdr.markForCheck();
      }
    } catch {
      // Ignore layout measurement failures in non-browser environments
    }
  }

  scrollToSelectedOption(): void {
    setTimeout(() => {
      if (!this.isOpen) return;
      const dropdown = this.elementRef.nativeElement.querySelector(
        ".custom-select-dropdown",
      ) as HTMLElement | null;
      if (!dropdown) return;

      this.updateHorizontalAlignment(dropdown);

      const selectedEl = dropdown.querySelector(
        ".custom-select-option.selected",
      ) as HTMLElement | null;

      if (!selectedEl) return;

      const doScroll = () => {
        if (!this.isOpen) return;
        if (
          dropdown.clientHeight > 0 &&
          dropdown.scrollHeight > dropdown.clientHeight
        ) {
          const targetScroll =
            selectedEl.offsetTop -
            dropdown.clientHeight / 2 +
            selectedEl.offsetHeight / 2;
          dropdown.scrollTop = Math.max(0, targetScroll);
        }
      };

      if (dropdown.clientHeight > 0) {
        doScroll();
      } else {
        requestAnimationFrame(() => doScroll());
      }
    }, 0);
  }

  clearSelection(event: Event): void {
    event.stopPropagation();
    if (this.disabled()) return;
    if (this.multiple()) {
      this.value.set([]);
    } else {
      this.value.set(undefined);
    }
    this.updateSelectedLabel();
    this.onChange(this.value());
    this.change.emit(this.value());
  }

  selectOption(option: CustomOptionComponent, event: Event) {
    event.stopPropagation();
    if (this.multiple()) {
      const optVal = option.value();
      if (this.isEmptyValue(optVal)) {
        this.value.set([]);
      } else {
        const current: any[] = Array.isArray(this.value())
          ? [...this.value()]
          : [];
        const fn = this.compareWith() || ((o1: any, o2: any) => o1 === o2);
        const index = current.findIndex((item) => fn(item, optVal));
        if (index >= 0) {
          current.splice(index, 1);
        } else {
          current.push(optVal);
        }
        this.value.set(current);
      }
      this.updateSelectedLabel();
      this.onChange(this.value());
      this.change.emit(this.value());
      return;
    }

    this.value.set(option.value());
    this.selectedLabel = option.label;
    this.onChange(this.value());
    this.change.emit(this.value());
    this.isOpen = false;
  }

  @HostListener("window:resize")
  onWindowResize() {
    if (this.isOpen) {
      this.checkDropdownPosition();
      this.cdr.markForCheck();
    }
  }

  @HostListener("window:scroll")
  onWindowScroll() {
    if (this.isOpen && this.extendToPageBottom()) {
      this.checkDropdownPosition();
      this.cdr.markForCheck();
    }
  }

  @HostListener("keydown.escape")
  onEscape() {
    if (this.isOpen) {
      this.isOpen = false;
    }
  }

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen = false;
    }
  }
}
