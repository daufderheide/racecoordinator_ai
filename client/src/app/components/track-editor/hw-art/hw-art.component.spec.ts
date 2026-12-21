import { ComponentFixture, TestBed } from "@angular/core/testing";

import { HwArtComponent, HwArtKind, HwArtLight } from "./hw-art.component";

describe("HwArtComponent", () => {
  let fixture: ComponentFixture<HwArtComponent>;
  let component: HwArtComponent;
  let el: HTMLElement;

  const lights = (n: number): HwArtLight[] =>
    Array.from({ length: n }, (_, i) => ({
      label: `D${i}`,
      color: `#00000${i % 10}`,
    }));

  function render(
    kind: HwArtKind | string,
    size: "tile" | "card" = "tile",
    l: HwArtLight[] = [],
  ): void {
    fixture = TestBed.createComponent(HwArtComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.componentRef.setInput("kind", kind);
    fixture.componentRef.setInput("size", size);
    fixture.componentRef.setInput("lights", l);
    fixture.detectChanges();
  }

  const svg = () => el.querySelector("svg")!;
  const brand = () => el.querySelector(".brand")?.textContent?.trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HwArtComponent],
    }).compileComponents();
  });

  it("draws a small tile by default with an aria label", () => {
    render("arduino");
    expect(svg().getAttribute("viewBox")).toBe("0 0 220 120");
    expect(svg().getAttribute("aria-label")).toBe("arduino");
    expect(el.querySelector(".pin-label")).toBeNull();
  });

  it("draws the large card size", () => {
    render("arduino", "card");
    expect(svg().getAttribute("viewBox")).toBe("0 0 340 200");
  });

  it("uses its own glow filter id", () => {
    render("ds");
    const other = TestBed.createComponent(HwArtComponent).componentInstance;
    expect(component.glowId).toMatch(/^hw-glow-/);
    expect(other.glowId).not.toBe(component.glowId);
    expect(el.querySelector("filter")!.getAttribute("id")).toBe(
      component.glowId,
    );
    expect(el.querySelector("g")!.getAttribute("filter")).toBe(
      `url(#${component.glowId})`,
    );
  });

  it("lights the used Arduino pins with their labels and colours", () => {
    render("arduino", "card", [
      { label: "D2", color: "#ff0000" },
      { label: "A0", color: "#22c55e" },
    ]);
    const labels = Array.from(el.querySelectorAll(".pin-label"));
    expect(labels.map((t) => t.textContent?.trim())).toEqual(["D2", "A0"]);
    expect(labels[0].getAttribute("fill")).toBe("#ff0000");
    const pins = el.querySelectorAll("circle[cy='34']");
    expect(pins.length).toBe(2);
    expect(pins[1].getAttribute("cx")).toBe("82");
    expect(pins[1].getAttribute("fill")).toBe("#22c55e");
  });

  it("shows at most 12 pins and 8 lane dots", () => {
    render("arduino", "card", lights(15));
    expect(component.pins().length).toBe(12);
    expect(component.dots().length).toBe(8);
    expect(el.querySelectorAll(".pin-label").length).toBe(12);
    expect(component.pins()[11].x).toBe(60 + 11 * 22);
    expect(component.dots()[0].x).toBe(180);
  });

  it("draws one lane dot per lane on the Trackmate card", () => {
    render("trackmate", "card", lights(3));
    const dots = el.querySelectorAll("circle[cy='77']");
    expect(dots.length).toBe(3);
    expect(dots[0].getAttribute("fill")).toBe("#000000");
    expect(brand()).toBe("TRACKMATE");
  });

  it("draws lane dots on the DS card, shifted left", () => {
    render("ds", "card", lights(2));
    const dots = el.querySelectorAll("circle[cy='94']");
    expect(dots.length).toBe(2);
    expect(dots[0].getAttribute("cx")).toBe("80");
    expect(brand()).toBe("DS LAP COUNTER");
  });

  it("names the Phidget card", () => {
    render("phidget", "card");
    expect(brand()).toBe("PHIDGET");
    expect(el.querySelectorAll(".phidget-pin-label").length).toBe(0);
  });

  it("lights assigned Phidget pins along the terminal strips with labels and colours", () => {
    const many: HwArtLight[] = Array.from({ length: 14 }, (_, i) => ({
      label: i < 8 ? `I${i}` : `O${i - 8}`,
      color: i === 0 ? "#ef4444" : "#22c55e",
    }));
    render("phidget", "card", many);
    const labels = Array.from(el.querySelectorAll(".phidget-pin-label"));
    expect(labels.length).toBe(12);
    expect(labels[0].textContent?.trim()).toBe("I0");
    expect(labels[0].getAttribute("fill")).toBe("#ef4444");
    expect(labels[0].getAttribute("text-anchor")).toBe("start");
    expect(labels[6].textContent?.trim()).toBe("I6");
    expect(labels[6].getAttribute("text-anchor")).toBe("end");
    expect(el.querySelectorAll("circle[cx='202']").length).toBe(6);
    expect(el.querySelectorAll("circle[cx='308']").length).toBe(6);
  });

  it("falls back to the kind's name for other hardware", () => {
    render("bart", "card");
    expect(brand()).toBe("BART");
  });

  it("does not light pins on the small tile", () => {
    render("arduino", "tile", lights(3));
    expect(el.querySelectorAll("circle[cy='34']").length).toBe(0);
    expect(el.querySelector(".brand")).toBeNull();
  });

  it("draws a different picture per kind", () => {
    const shapes = (
      ["arduino", "trackmate", "phidget", "ds", "bart"] as const
    ).map((k) => {
      render(k);
      return el.querySelector("g")!.innerHTML;
    });
    expect(new Set(shapes).size).toBe(5);
  });
});
