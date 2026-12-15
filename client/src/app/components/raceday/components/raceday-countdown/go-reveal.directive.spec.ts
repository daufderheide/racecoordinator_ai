import { Component, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";

import { GoRevealDirective } from "./go-reveal.directive";

@Component({
  standalone: true,
  imports: [GoRevealDirective],
  template: `<div class="layer" [appGoReveal]="at()"></div>`,
})
class HostComponent {
  at = signal(0);
}

describe("GoRevealDirective (#1367)", () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    el = fixture.nativeElement.querySelector(".layer");
  });

  it("starts hidden with no animation", () => {
    expect(el.style.opacity).toBe("0");
    expect(el.getAnimations().length).toBe(0);
  });

  it("starts the reveal animation at the given timeline time", () => {
    const at = performance.now() + 5000;
    fixture.componentInstance.at.set(at);
    fixture.detectChanges();
    const animations = el.getAnimations();
    expect(animations.length).toBe(1);
    expect(animations[0].startTime).toBeCloseTo(at, 3);
    expect(getComputedStyle(el).opacity).toBe("0");
  });

  it("is visible once the time has passed", () => {
    fixture.componentInstance.at.set(performance.now() - 50);
    fixture.detectChanges();
    expect(getComputedStyle(el).opacity).toBe("1");
  });

  it("cancels when the time goes back to 0", () => {
    fixture.componentInstance.at.set(performance.now() + 5000);
    fixture.detectChanges();
    fixture.componentInstance.at.set(0);
    fixture.detectChanges();
    expect(el.getAnimations().length).toBe(0);
    expect(getComputedStyle(el).opacity).toBe("0");
  });
});
