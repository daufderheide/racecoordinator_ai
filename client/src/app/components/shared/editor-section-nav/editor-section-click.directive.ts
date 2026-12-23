import {
  ChangeDetectorRef,
  Directive,
  ElementRef,
  inject,
  input,
  OnDestroy,
  OnInit,
} from "@angular/core";

export interface EditorSectionClickTarget {
  onContentClick(event: Event): boolean;
}

/**
 * Captures clicks inside an editor's scrolling sections container (even when inner
 * controls call stopPropagation) so the LHS section outline highlights the clicked section.
 */
@Directive({
  standalone: true,
  selector: "[appEditorSectionClick]",
})
export class EditorSectionClickDirective implements OnInit, OnDestroy {
  readonly nav = input.required<EditorSectionClickTarget>({
    alias: "appEditorSectionClick",
  });

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly onCaptureClick = (event: Event): void => {
    if (this.nav().onContentClick(event)) {
      this.cdr.markForCheck();
    }
  };

  ngOnInit(): void {
    this.el.nativeElement.addEventListener("click", this.onCaptureClick, true);
  }

  ngOnDestroy(): void {
    this.el.nativeElement.removeEventListener(
      "click",
      this.onCaptureClick,
      true,
    );
  }
}
