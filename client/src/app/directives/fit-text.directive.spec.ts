import { Component, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";

import { FitTextDirective, fitTextToWidth } from "./fit-text.directive";

@Component({
  standalone: true,
  imports: [FitTextDirective],
  styles: [
    `
      .label {
        display: block;
        white-space: nowrap;
        overflow: hidden;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 1.2px;
      }
    `,
  ],
  template: `
    <div class="box" [style.width.px]="boxWidth()">
      <span
        class="label"
        [appFitText]="enabled()"
        [appFitTextMin]="minPx()"
        [appFitTextAllowWrap]="allowWrap()"
        >{{ text() }}</span
      >
    </div>
  `,
})
class FitTextHostComponent {
  boxWidth = signal(180);
  text = signal("Short");
  enabled = signal(true);
  minPx = signal(9);
  allowWrap = signal(false);
}

describe("FitTextDirective", () => {
  let fixture: ComponentFixture<FitTextHostComponent>;
  let host: FitTextHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FitTextHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FitTextHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  const labelEl = (): HTMLElement =>
    fixture.nativeElement.querySelector(".label") as HTMLElement;

  it("leaves inline font-size unset when text already fits", () => {
    const el = labelEl();
    expect(el.style.fontSize).toBe("");
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
  });

  it("reduces font size and letter-spacing when text overflows", () => {
    host.text.set("BASES DE DONNÉES ENREGISTRÉES");
    fixture.detectChanges();

    const el = labelEl();
    const fittedFont = parseFloat(el.style.fontSize);
    expect(fittedFont).toBeGreaterThanOrEqual(9);
    expect(fittedFont).toBeLessThan(15);
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
  });

  it("restores natural font size when text becomes short again", () => {
    host.text.set("BASES DE DONNÉES ENREGISTRÉES");
    fixture.detectChanges();
    expect(labelEl().style.fontSize).not.toBe("");

    host.text.set("OK");
    fixture.detectChanges();
    expect(labelEl().style.fontSize).toBe("");
    expect(labelEl().style.letterSpacing).toBe("");
  });

  it("clamps at minFontPx for extremely narrow containers", () => {
    host.boxWidth.set(70);
    host.minPx.set(10);
    host.text.set("CLASSEMENTS ET MANCHES TRÈS LONG");
    fixture.detectChanges();

    const el = labelEl();
    expect(parseFloat(el.style.fontSize)).toBe(10);
  });

  it("clears inline overrides when disabled", () => {
    host.text.set("BASES DE DONNÉES ENREGISTRÉES");
    fixture.detectChanges();
    expect(labelEl().style.fontSize).not.toBe("");

    host.enabled.set(false);
    fixture.detectChanges();
    expect(labelEl().style.fontSize).toBe("");
  });

  it("wraps onto multiple lines at minFontPx when allowWrap is true", () => {
    host.boxWidth.set(140);
    host.minPx.set(11);
    host.allowWrap.set(true);
    host.text.set("BASES DE DONNÉES ENREGISTRÉES");
    fixture.detectChanges();

    const el = labelEl();
    expect(parseFloat(el.style.fontSize)).toBe(11);
    expect(el.style.whiteSpace).toBe("normal");
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
  });

  it("fitTextToWidth skips elements with zero clientWidth", () => {
    const hidden = document.createElement("span");
    hidden.textContent = "Long hidden text";
    fitTextToWidth(hidden, { minFontPx: 9 });
    expect(hidden.style.fontSize).toBe("");
  });
});
