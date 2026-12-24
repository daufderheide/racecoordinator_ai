import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";

import {
  EditorSectionClickDirective,
  EditorSectionClickTarget,
} from "./editor-section-click.directive";

@Component({
  standalone: true,
  imports: [EditorSectionClickDirective],
  template: `
    <div class="sections-wrapper" [appEditorSectionClick]="nav">
      <div id="sec-a">
        <button id="inner-btn" type="button" (click)="$event.stopPropagation()">
          Click
        </button>
      </div>
    </div>
  `,
})
class HostComponent {
  nav: EditorSectionClickTarget = {
    onContentClick: jasmine.createSpy("onContentClick").and.returnValue(true),
  };
}

describe("EditorSectionClickDirective", () => {
  let fixture: ComponentFixture<HostComponent>;
  let component: HostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("captures clicks even when a child calls stopPropagation", () => {
    const btn = fixture.nativeElement.querySelector(
      "#inner-btn",
    ) as HTMLButtonElement;
    btn.click();
    expect(component.nav.onContentClick).toHaveBeenCalledTimes(1);
  });

  it("removes the capture listener when destroyed", () => {
    const wrapper = fixture.nativeElement.querySelector(
      ".sections-wrapper",
    ) as HTMLElement;
    const btn = fixture.nativeElement.querySelector(
      "#inner-btn",
    ) as HTMLButtonElement;
    fixture.destroy();
    btn.click();
    expect(component.nav.onContentClick).not.toHaveBeenCalled();
    expect(wrapper).toBeTruthy();
  });
});
