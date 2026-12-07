import { ComponentFixture, TestBed } from "@angular/core/testing";
import { MAX_WIDGET_FONT_SIZE } from "@app/components/ui-editor/ui-editor-constants";

import { KitAlignmentConfigComponent } from "./kit-alignment-config.component";
import { KitBackgroundColorComponent } from "./kit-background-color.component";
import { KitColorComponent } from "./kit-color.component";
import { KitFontConfigComponent } from "./kit-font-config.component";
import { KitStepperComponent } from "./kit-stepper.component";

describe("KitStepperComponent", () => {
  let fixture: ComponentFixture<KitStepperComponent>;
  let values: number[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KitStepperComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(KitStepperComponent);
    fixture.componentRef.setInput("value", 5);
    fixture.componentRef.setInput("min", 0);
    fixture.componentRef.setInput("max", 6);
    fixture.componentRef.setInput("step", 1);
    fixture.componentRef.setInput("unit", "px");
    values = [];
    fixture.componentInstance.valueChange.subscribe((v) => values.push(v));
    fixture.detectChanges();
  });

  const buttons = () =>
    fixture.nativeElement.querySelectorAll(
      "button",
    ) as NodeListOf<HTMLButtonElement>;

  it("steps up and down and shows the unit", () => {
    buttons()[1].click();
    buttons()[0].click();
    expect(values).toEqual([6, 4]);
    expect(fixture.nativeElement.textContent).toContain("px");
  });

  it("keeps typed values inside min..max", () => {
    const input = fixture.nativeElement.querySelector(
      "input",
    ) as HTMLInputElement;
    input.value = "99";
    input.dispatchEvent(new Event("change"));
    expect(values).toEqual([6]);
    expect(input.value).toBe("6");
  });

  it("disables the + button at the maximum", () => {
    fixture.componentRef.setInput("value", 6);
    fixture.detectChanges();
    expect(buttons()[1].disabled).toBeTrue();
    expect(buttons()[0].disabled).toBeFalse();
  });
});

describe("KitColorComponent", () => {
  let fixture: ComponentFixture<KitColorComponent>;
  let values: string[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KitColorComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(KitColorComponent);
    values = [];
    fixture.componentInstance.valueChange.subscribe((v) => values.push(v));
    fixture.detectChanges();
  });

  it("shows 'theme default' while empty and the hex once set", () => {
    expect(
      fixture.nativeElement.querySelector(".kit-hex").textContent,
    ).toContain("UE_KIT_THEME_DEFAULT");
    fixture.componentRef.setInput("value", "#13263a");
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector(".kit-hex").textContent.trim(),
    ).toBe("#13263A");
  });

  it("sets a quick colour or back to the theme default", () => {
    const quick = fixture.nativeElement.querySelectorAll(
      ".kit-quick-btn",
    ) as NodeListOf<HTMLButtonElement>;
    quick[1].click();
    quick[quick.length - 1].click();
    expect(values).toEqual(["#ffffff", ""]);
  });

  it("emits the picked colour", () => {
    const input = fixture.nativeElement.querySelector(
      'input[type="color"]',
    ) as HTMLInputElement;
    input.value = "#ff0000";
    input.dispatchEvent(new Event("change"));
    expect(values).toEqual(["#ff0000"]);
  });

  it("extracts hex from rgba values for the native color input", () => {
    fixture.componentRef.setInput("value", "rgba(15, 23, 42, 0.85)");
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector(
      'input[type="color"]',
    ) as HTMLInputElement;
    expect(input.value).toBe("#0f172a");
  });

  it("offers a transparent quick button and Transparent label when allowTransparent is true", () => {
    fixture.componentRef.setInput("allowTransparent", true);
    fixture.detectChanges();
    const transparentBtn = fixture.nativeElement.querySelector(
      ".kit-quick-transparent",
    ) as HTMLButtonElement;
    expect(transparentBtn).not.toBeNull();
    transparentBtn.click();
    expect(values).toEqual(["transparent"]);

    fixture.componentRef.setInput("value", "transparent");
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("UE_KIT_TRANSPARENT");
  });
});

describe("KitBackgroundColorComponent", () => {
  let fixture: ComponentFixture<KitBackgroundColorComponent>;
  let colors: string[];
  let opacities: number[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KitBackgroundColorComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(KitBackgroundColorComponent);
    colors = [];
    opacities = [];
    fixture.componentInstance.colorChange.subscribe((c) => colors.push(c));
    fixture.componentInstance.opacityChange.subscribe((o) => opacities.push(o));
    fixture.detectChanges();
  });

  it("hides opacity stepper when color is empty or transparent and shows it for solid colors", () => {
    expect(fixture.nativeElement.querySelector("app-kit-stepper")).toBeNull();

    fixture.componentRef.setInput("color", "transparent");
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector("app-kit-stepper")).toBeNull();

    fixture.componentRef.setInput("color", "#334455");
    fixture.componentRef.setInput("opacity", 70);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("app-kit-stepper"),
    ).not.toBeNull();

    const stepButtons = fixture.nativeElement.querySelectorAll(
      "app-kit-stepper button",
    ) as NodeListOf<HTMLButtonElement>;
    stepButtons[0].click();
    expect(opacities).toEqual([65]);
  });

  it("emits transparent or color values from the unified picker", () => {
    const transparentBtn = fixture.nativeElement.querySelector(
      ".kit-quick-transparent",
    ) as HTMLButtonElement;
    transparentBtn.click();
    const colorInput = fixture.nativeElement.querySelector(
      'input[type="color"]',
    ) as HTMLInputElement;
    colorInput.value = "#123456";
    colorInput.dispatchEvent(new Event("change"));
    expect(colors).toEqual(["transparent", "#123456"]);
  });
});

describe("KitFontConfigComponent", () => {
  let fixture: ComponentFixture<KitFontConfigComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KitFontConfigComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(KitFontConfigComponent);
    fixture.detectChanges();
  });

  it("renders font select (including custom font fallback) and emits fontFamilyChange", () => {
    const fonts: string[] = [];
    fixture.componentInstance.fontFamilyChange.subscribe((f) => fonts.push(f));
    fixture.componentRef.setInput("fontFamily", "MySavedFont");
    fixture.componentRef.setInput("fontInputId", "test-font");
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector(
      "#test-font",
    ) as HTMLSelectElement;
    expect(select).toBeTruthy();
    expect(select.value).toBe("MySavedFont");

    select.value = "Orbitron";
    select.dispatchEvent(new Event("change"));
    expect(fonts).toEqual(["Orbitron"]);
  });

  it("supports single font size and min/max font size range steppers", () => {
    const singleSizes: number[] = [];
    const minSizes: number[] = [];
    const maxSizes: number[] = [];
    fixture.componentInstance.fontSizeChange.subscribe((s) =>
      singleSizes.push(s),
    );
    fixture.componentInstance.minFontSizeChange.subscribe((s) =>
      minSizes.push(s),
    );
    fixture.componentInstance.maxFontSizeChange.subscribe((s) =>
      maxSizes.push(s),
    );

    fixture.componentRef.setInput("fontSize", 24);
    fixture.componentRef.setInput("sizeMin", 8);
    fixture.componentRef.setInput("sizeMax", 72);
    fixture.componentRef.setInput("sizeInputId", "test-size");
    fixture.detectChanges();

    const stepBtns = fixture.nativeElement.querySelectorAll(
      '[data-part-row="size"] app-kit-stepper button',
    ) as NodeListOf<HTMLButtonElement>;
    stepBtns[1].click();
    expect(singleSizes).toEqual([25]);

    fixture.componentRef.setInput("showSize", false);
    fixture.componentRef.setInput("showSizeRange", true);
    fixture.componentRef.setInput("minFontSize", 14);
    fixture.componentRef.setInput("maxFontSize", 48);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-part-row="size"]'),
    ).toBeNull();
    const minBtns = fixture.nativeElement.querySelectorAll(
      '[data-part-row="minSize"] app-kit-stepper button',
    ) as NodeListOf<HTMLButtonElement>;
    const maxBtns = fixture.nativeElement.querySelectorAll(
      '[data-part-row="maxSize"] app-kit-stepper button',
    ) as NodeListOf<HTMLButtonElement>;
    minBtns[1].click();
    maxBtns[0].click();
    expect(minSizes).toEqual([15]);
    expect(maxSizes).toEqual([47]);
  });

  it("defaults sizeMax, minSizeMax, and maxSizeMax to MAX_WIDGET_FONT_SIZE (1000) and clamps above it", () => {
    const singleSizes: number[] = [];
    const minSizes: number[] = [];
    const maxSizes: number[] = [];
    fixture.componentInstance.fontSizeChange.subscribe((s) =>
      singleSizes.push(s),
    );
    fixture.componentInstance.minFontSizeChange.subscribe((s) =>
      minSizes.push(s),
    );
    fixture.componentInstance.maxFontSizeChange.subscribe((s) =>
      maxSizes.push(s),
    );

    expect(MAX_WIDGET_FONT_SIZE).toBe(1000);
    expect(fixture.componentInstance.sizeMax()).toBe(1000);
    expect(fixture.componentInstance.minSizeMax()).toBe(1000);
    expect(fixture.componentInstance.maxSizeMax()).toBe(1000);

    fixture.componentRef.setInput("fontSize", 500);
    fixture.componentRef.setInput("showSizeRange", true);
    fixture.componentRef.setInput("minFontSize", 500);
    fixture.componentRef.setInput("maxFontSize", 500);
    fixture.detectChanges();

    const sizeInput = fixture.nativeElement.querySelector(
      '[data-part-row="size"] input[type="number"]',
    ) as HTMLInputElement;
    const minInput = fixture.nativeElement.querySelector(
      '[data-part-row="minSize"] input[type="number"]',
    ) as HTMLInputElement;
    const maxInput = fixture.nativeElement.querySelector(
      '[data-part-row="maxSize"] input[type="number"]',
    ) as HTMLInputElement;

    sizeInput.value = "750";
    sizeInput.dispatchEvent(new Event("change"));
    sizeInput.value = "1500";
    sizeInput.dispatchEvent(new Event("change"));

    minInput.value = "1000";
    minInput.dispatchEvent(new Event("change"));

    maxInput.value = "1000";
    maxInput.dispatchEvent(new Event("change"));
    maxInput.value = "2000";
    maxInput.dispatchEvent(new Event("change"));

    expect(singleSizes).toEqual([750, 1000]);
    expect(minSizes).toEqual([1000]);
    expect(maxSizes).toEqual([1000, 1000]);
  });

  it("supports alignment, bold-boolean / normal-bold-bolder weights, italic, spacing, and case", () => {
    const aligns: string[] = [];
    const bolds: boolean[] = [];
    const weights: string[] = [];
    const italics: boolean[] = [];
    const spacings: number[] = [];
    const cases: string[] = [];

    fixture.componentInstance.alignmentChange.subscribe((v) => aligns.push(v));
    fixture.componentInstance.fontBoldChange.subscribe((v) => bolds.push(v));
    fixture.componentInstance.fontWeightChange.subscribe((v) =>
      weights.push(v),
    );
    fixture.componentInstance.fontItalicChange.subscribe((v) =>
      italics.push(v),
    );
    fixture.componentInstance.letterSpacingChange.subscribe((v) =>
      spacings.push(v),
    );
    fixture.componentInstance.textTransformChange.subscribe((v) =>
      cases.push(v),
    );

    fixture.componentRef.setInput("showAlign", true);
    fixture.componentRef.setInput("alignValues", ["start", "center", "end"]);
    fixture.componentRef.setInput("alignment", "center");
    fixture.componentRef.setInput("weightMode", "bold-boolean");
    fixture.componentRef.setInput("fontBold", true);
    fixture.componentRef.setInput("showItalic", true);
    fixture.componentRef.setInput("fontItalic", false);
    fixture.componentRef.setInput("showSpacing", true);
    fixture.componentRef.setInput("letterSpacing", 2);
    fixture.componentRef.setInput("showCase", true);
    fixture.componentRef.setInput("textTransform", "none");
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector(
        '[data-align="start"]',
      ) as HTMLButtonElement
    ).click();
    (
      fixture.nativeElement.querySelector(
        '[data-part-row="weight"] [data-weight="normal"]',
      ) as HTMLButtonElement
    ).click();
    (
      fixture.nativeElement.querySelector(
        '[data-part-row="italic"] [data-italic="true"]',
      ) as HTMLButtonElement
    ).click();
    (
      fixture.nativeElement.querySelectorAll(
        '[data-part-row="spacing"] app-kit-stepper button',
      )[1] as HTMLButtonElement
    ).click();
    (
      fixture.nativeElement.querySelector(
        '[data-part-row="case"] [data-case="uppercase"]',
      ) as HTMLButtonElement
    ).click();

    expect(aligns).toEqual(["start"]);
    expect(bolds).toEqual([false]);
    expect(italics).toEqual([true]);
    expect(spacings).toEqual([3]);
    expect(cases).toEqual(["uppercase"]);

    fixture.componentRef.setInput("weightMode", "normal-bold-bolder");
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        '[data-part-row="weight"] [data-weight="bolder"]',
      ) as HTMLButtonElement
    ).click();
    expect(weights).toEqual(["bolder"]);
  });

  it("renders vertical alignment, vertical offset, and auto/regular/italic controls when enabled", () => {
    const vAligns: string[] = [];
    const vOffsets: number[] = [];
    const fontStyles: string[] = [];
    fixture.componentRef.setInput("showVerticalAlign", true);
    fixture.componentRef.setInput("showHorizontalOffset", true);
    fixture.componentRef.setInput("showVerticalOffset", true);
    fixture.componentRef.setInput("italicMode", "auto-regular-italic");
    fixture.componentRef.setInput("horizontalOffset", -2);
    fixture.componentRef.setInput("verticalOffset", 4);
    const hOffsets: number[] = [];
    fixture.componentInstance.horizontalOffsetChange.subscribe((v) =>
      hOffsets.push(v),
    );
    fixture.componentInstance.verticalAlignmentChange.subscribe((v) =>
      vAligns.push(v),
    );
    fixture.componentInstance.verticalOffsetChange.subscribe((v) =>
      vOffsets.push(v),
    );
    fixture.componentInstance.fontStyleChange.subscribe((v) =>
      fontStyles.push(v),
    );
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector(
        '[data-part-row="verticalAlign"] [data-vertical-align="top"]',
      ) as HTMLButtonElement
    ).click();
    (
      fixture.nativeElement.querySelector(
        '[data-part-row="italic"] [data-italic="italic"]',
      ) as HTMLButtonElement
    ).click();
    const offsetButtons = fixture.nativeElement.querySelectorAll(
      '[data-part-row="verticalOffset"] button',
    ) as NodeListOf<HTMLButtonElement>;
    offsetButtons[1].click();

    const hOffsetButtons = fixture.nativeElement.querySelectorAll(
      '[data-part-row="horizontalOffset"] button',
    ) as NodeListOf<HTMLButtonElement>;
    hOffsetButtons[1].click();

    expect(hOffsets).toEqual([-1]);
    expect(vAligns).toEqual(["top"]);
    expect(fontStyles).toEqual(["italic"]);
    expect(vOffsets).toEqual([5]);
  });
});

describe("KitAlignmentConfigComponent", () => {
  let fixture: ComponentFixture<KitAlignmentConfigComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KitAlignmentConfigComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(KitAlignmentConfigComponent);
    fixture.componentRef.setInput("showAlign", true);
    fixture.componentRef.setInput("showHorizontalOffset", true);
    fixture.componentRef.setInput("showVerticalAlign", true);
    fixture.componentRef.setInput("showVerticalOffset", true);
    fixture.detectChanges();
  });

  it("emits horizontal alignment, horizontal/vertical offset, and vertical alignment", () => {
    const aligns: string[] = [];
    const hOffsets: number[] = [];
    const vAligns: string[] = [];
    const offsets: number[] = [];
    fixture.componentInstance.alignmentChange.subscribe((v) => aligns.push(v));
    fixture.componentInstance.horizontalOffsetChange.subscribe((v) =>
      hOffsets.push(v),
    );
    fixture.componentInstance.verticalAlignmentChange.subscribe((v) =>
      vAligns.push(v),
    );
    fixture.componentInstance.verticalOffsetChange.subscribe((v) =>
      offsets.push(v),
    );

    (
      fixture.nativeElement.querySelector(
        '[data-align="right"]',
      ) as HTMLButtonElement
    ).click();
    (
      fixture.nativeElement.querySelector(
        '[data-vertical-align="bottom"]',
      ) as HTMLButtonElement
    ).click();
    const hStepButtons = fixture.nativeElement.querySelectorAll(
      '[data-part-row="horizontalOffset"] button',
    ) as NodeListOf<HTMLButtonElement>;
    hStepButtons[1].click();
    const stepButtons = fixture.nativeElement.querySelectorAll(
      '[data-part-row="verticalOffset"] button',
    ) as NodeListOf<HTMLButtonElement>;
    stepButtons[0].click();

    expect(aligns).toEqual(["right"]);
    expect(hOffsets).toEqual([1]);
    expect(vAligns).toEqual(["bottom"]);
    expect(offsets).toEqual([-1]);
  });
});
