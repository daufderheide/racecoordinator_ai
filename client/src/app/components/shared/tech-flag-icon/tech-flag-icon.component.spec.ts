import { ComponentFixture, TestBed } from "@angular/core/testing";

import { TechFlagIconComponent } from "./tech-flag-icon.component";

describe("TechFlagIconComponent (#1262)", () => {
  let fixture: ComponentFixture<TechFlagIconComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TechFlagIconComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TechFlagIconComponent);
  });

  it("draws a black flag with an orange disc", () => {
    fixture.detectChanges();
    const svg: SVGElement = fixture.nativeElement.querySelector("svg");
    expect(svg.querySelector("rect")!.getAttribute("fill")).toBe("#000");
    expect(svg.querySelector("circle")!.getAttribute("fill")).toBe("#f97316");
    expect(svg.getAttribute("height")).toBe("18");
    expect(svg.getAttribute("width")).toBe("27");
  });

  it("scales with the size", () => {
    fixture.componentRef.setInput("size", 24);
    fixture.detectChanges();
    const svg: SVGElement = fixture.nativeElement.querySelector("svg");
    expect(svg.getAttribute("height")).toBe("24");
    expect(svg.getAttribute("width")).toBe("36");
  });
});
