import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";

import {
  getPartFontWeight,
  getPartHorizontalOffset,
  getPartVerticalOffset,
  normalizeHorizontalAlign,
  normalizeVerticalAlign,
  partSettingKey,
  PartTextStyleDirective,
} from "./part-text-style.directive";

@Component({
  standalone: true,
  imports: [PartTextStyleDirective],
  template: `<span
    [appPartTextStyle]="settings"
    [partPrefix]="prefix"
    [partAxis]="axis"
    [partOffset]="applyOffset"
    >Text</span
  >`,
})
class HostComponent {
  settings: Record<string, any> | null = {};
  prefix = "header";
  axis: "row" | "column" = "row";
  applyOffset = true;
}

describe("PartTextStyleDirective", () => {
  let fixture: ComponentFixture<HostComponent>;
  const span = () =>
    fixture.nativeElement.querySelector("span") as HTMLSpanElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
  });

  it("adds nothing when the part has no style settings (its own CSS look stays)", () => {
    fixture.detectChanges();
    expect(span().style.fontWeight).toBe("");
    expect(span().style.letterSpacing).toBe("");
    expect(span().style.textTransform).toBe("");
  });

  it("applies weight, letter spacing and case from <prefix> keys", () => {
    fixture.componentInstance.settings = {
      headerFontWeight: "bold",
      headerLetterSpacing: 3,
      headerTextTransform: "uppercase",
    };
    fixture.detectChanges();
    expect(span().style.fontWeight).toBe("bold");
    expect(span().style.letterSpacing).toBe("3px");
    expect(span().style.textTransform).toBe("uppercase");
  });

  it("ignores other parts' keys and unknown values", () => {
    fixture.componentInstance.settings = {
      valueFontWeight: "bold",
      headerFontWeight: "heavy",
      headerTextTransform: "capitalize",
      headerLetterSpacing: "wide",
    };
    fixture.detectChanges();
    expect(span().style.fontWeight).toBe("");
    expect(span().style.textTransform).toBe("");
    expect(span().style.letterSpacing).toBe("");
  });

  it("lets 0 spacing and 'as typed' override a part that has them in CSS", () => {
    fixture.componentInstance.settings = {
      headerLetterSpacing: 0,
      headerTextTransform: "none",
      headerFontWeight: "normal",
    };
    fixture.detectChanges();
    expect(span().style.letterSpacing).toBe("0px");
    expect(span().style.textTransform).toBe("none");
    expect(span().style.fontWeight).toBe("normal");
  });

  it("aligns a part: text-align, and justify-content for a flex row (phase 3c)", () => {
    for (const [v, justify] of [
      ["left", "flex-start"],
      ["center", "center"],
      ["right", "flex-end"],
    ]) {
      fixture.componentInstance.settings = { headerAlignment: v };
      fixture.detectChanges();
      expect(span().style.textAlign).toBe(v);
      expect(span().style.justifyContent).toBe(justify);
    }
    fixture.componentInstance.settings = { headerAlignment: "middle" };
    fixture.detectChanges();
    expect(span().style.textAlign).toBe("");
    expect(span().style.justifyContent).toBe("");
  });

  it("supports empty partPrefix, start/end normalization, and FontBold/FontItalic fallbacks", () => {
    fixture.componentInstance.prefix = "";
    fixture.componentInstance.settings = {
      alignment: "start",
      fontBold: true,
      fontItalic: true,
      letterSpacing: 3,
      textTransform: "uppercase",
    };
    fixture.detectChanges();

    expect(span().style.fontWeight).toBe("bold");
    expect(span().style.fontStyle).toBe("italic");
    expect(span().style.letterSpacing).toBe("3px");
    expect(span().style.textTransform).toBe("uppercase");
    expect(span().style.textAlign).toBe("left");
    expect(span().style.justifyContent).toBe("flex-start");

    fixture.componentInstance.settings = {
      alignment: "end",
      fontBold: false,
      fontItalic: false,
    };
    fixture.detectChanges();
    expect(span().style.fontWeight).toBe("normal");
    expect(span().style.fontStyle).toBe("normal");
    expect(span().style.textAlign).toBe("right");
    expect(span().style.justifyContent).toBe("flex-end");
  });

  it("applies vertical alignment on both row and column axes and respects offsets and partOffset", () => {
    fixture.componentInstance.settings = {
      headerAlignment: "right",
      headerHorizontalOffset: 5,
      headerVerticalAlignment: "top",
      headerVerticalOffset: -6,
    };
    fixture.detectChanges();

    expect(span().style.justifyContent).toBe("flex-end");
    expect(span().style.alignItems).toBe("flex-start");
    expect(span().style.verticalAlign).toBe("top");
    expect(span().style.position).toBe("relative");
    expect(span().style.left).toBe("5px");
    expect(span().style.top).toBe("-6px");

    fixture.componentInstance.axis = "column";
    fixture.componentInstance.applyOffset = false;
    fixture.componentInstance.settings = {
      headerAlignment: "left",
      headerHorizontalOffset: -4,
      headerVerticalAlignment: "bottom",
      headerVerticalOffset: 10,
    };
    fixture.detectChanges();

    expect(span().style.alignItems).toBe("flex-start");
    expect(span().style.justifyContent).toBe("flex-end");
    expect(span().style.verticalAlign).toBe("bottom");
    expect(span().style.position).toBe("");
    expect(span().style.left).toBe("");
    expect(span().style.top).toBe("");
  });

  it("exposes helper functions for keys, alignment normalization, and pixel offsets", () => {
    expect(partSettingKey("", "verticalAlignment")).toBe("verticalAlignment");
    expect(partSettingKey("header", "verticalAlignment")).toBe(
      "headerVerticalAlignment",
    );
    expect(normalizeHorizontalAlign("start")).toBe("left");
    expect(normalizeHorizontalAlign("end")).toBe("right");
    expect(normalizeVerticalAlign("middle")).toBe("center");
    expect(normalizeVerticalAlign("bad")).toBeNull();
    expect(
      getPartHorizontalOffset({ headerHorizontalOffset: -8 }, "header"),
    ).toBe(-8);
    expect(getPartHorizontalOffset({ horizontalOffset: 0 }, "")).toBeNull();
    expect(getPartVerticalOffset({ headerVerticalOffset: 12 }, "header")).toBe(
      12,
    );
    expect(getPartVerticalOffset({ verticalOffset: 0 }, "")).toBeNull();
    expect(getPartFontWeight({ laneFontWeight: "normal" }, "lane")).toBe(
      "normal",
    );
    expect(getPartFontWeight({ laneFontBold: false }, "lane")).toBe("normal");
    expect(getPartFontWeight({ fontWeight: "bold" }, "")).toBe("bold");
    expect(getPartFontWeight({ laneFontWeight: "heavy" }, "lane")).toBeNull();
  });
});
