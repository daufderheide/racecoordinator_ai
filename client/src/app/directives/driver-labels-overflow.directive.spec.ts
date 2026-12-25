import { Component, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { DriverLabel } from "@app/models/driver-label";

import {
  DriverLabelsOverflowDirective,
  estimateChipsContainerWidth,
  estimateChipsRowWidth,
  measureChipWidth,
} from "./driver-labels-overflow.directive";

@Component({
  standalone: true,
  imports: [DriverLabelsOverflowDirective],
  template: `
    <div
      class="driver-item"
      id="test-card"
      style="display: flex; width: 200px; box-sizing: border-box;"
    >
      <div class="driver-details" style="flex: 1; min-width: 0;">
        <div
          class="driver-name"
          style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
        >
          {{ driverName() }}
        </div>
        <div
          class="driver-meta"
          style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
        >
          {{ driverNickname() }}
        </div>
      </div>
      <div
        class="driver-labels-chips"
        [appDriverLabelsOverflow]="labels()"
        #overflow="appDriverLabelsOverflow"
        [class.dots-mode]="overflow.isDotsMode()"
      >
        @for (label of labels(); track label.entity_id) {
          @if (!overflow.isDotsMode()) {
            <span class="driver-label-chip">{{ label.name }}</span>
          } @else {
            <span class="driver-label-chip driver-label-dot"></span>
          }
        }
      </div>
    </div>
  `,
})
class TestHostComponent {
  driverName = signal<string>("Driver 1");
  driverNickname = signal<string>("Driver 1");
  labels = signal<DriverLabel[]>([]);
}

describe("DriverLabelsOverflowDirective", () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;
  let directive: DriverLabelsOverflowDirective;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, DriverLabelsOverflowDirective],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();

    const dirDebug = fixture.debugElement.query(
      By.directive(DriverLabelsOverflowDirective),
    );
    directive = dirDebug.injector.get(DriverLabelsOverflowDirective);
  });

  afterEach(() => {
    fixture.destroy();
  });

  it("should have dotsMode false when labels list is empty", () => {
    host.labels.set([]);
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
  });

  it("should have dotsMode true when labels count is greater than 2", () => {
    host.labels.set([
      { entity_id: "l1", name: "Label 1", color: "#f00" },
      { entity_id: "l2", name: "Label 2", color: "#0f0" },
      { entity_id: "l3", name: "Label 3", color: "#00f" },
    ]);
    fixture.detectChanges();
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();
  });

  it("should switch to dotsMode when name is truncated with chips", () => {
    host.labels.set([
      { entity_id: "l1", name: "Competition 1", color: "#f00" },
    ]);
    host.driverName.set(
      "A Very Very Long Driver Name That Exceeds Width Completely",
    );
    fixture.detectChanges();

    const nameEl = fixture.nativeElement.querySelector(".driver-name");
    // Mock overflow
    Object.defineProperty(nameEl, "clientWidth", {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(nameEl, "scrollWidth", {
      value: 150,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();
  });

  it("should switch to dotsMode when meta is truncated with chips", () => {
    host.labels.set([
      { entity_id: "l1", name: "Competition 1", color: "#f00" },
    ]);
    host.driverName.set("Short");
    host.driverNickname.set("Very Long Nickname That Will Surely Truncate");
    fixture.detectChanges();

    const nameEl = fixture.nativeElement.querySelector(".driver-name");
    const metaEl = fixture.nativeElement.querySelector(".driver-meta");
    Object.defineProperty(nameEl, "clientWidth", {
      value: 100,
      configurable: true,
    });
    Object.defineProperty(nameEl, "scrollWidth", {
      value: 40,
      configurable: true,
    });
    Object.defineProperty(metaEl, "clientWidth", {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(metaEl, "scrollWidth", {
      value: 120,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();
  });

  it("should switch back from dotsMode to chips mode when space becomes sufficient", () => {
    host.labels.set([{ entity_id: "l1", name: "Club", color: "#f00" }]);
    host.driverName.set("Short");
    host.driverNickname.set("Short");
    fixture.detectChanges();

    // Start in dots mode
    directive.isDotsMode.set(true);

    const detailsEl = fixture.nativeElement.querySelector(".driver-details");
    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    const nameEl = fixture.nativeElement.querySelector(".driver-name");
    const metaEl = fixture.nativeElement.querySelector(".driver-meta");

    Object.defineProperty(detailsEl, "clientWidth", {
      value: 150,
      configurable: true,
    });
    Object.defineProperty(chipsEl, "offsetWidth", {
      value: 8,
      configurable: true,
    });
    Object.defineProperty(nameEl, "clientWidth", {
      value: 150,
      configurable: true,
    });
    Object.defineProperty(nameEl, "scrollWidth", {
      value: 30,
      configurable: true,
    });
    Object.defineProperty(metaEl, "clientWidth", {
      value: 150,
      configurable: true,
    });
    Object.defineProperty(metaEl, "scrollWidth", {
      value: 30,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
  });

  it("should stay in dotsMode if space is still insufficient when in dots mode", () => {
    host.labels.set([
      { entity_id: "l1", name: "Competition 1", color: "#f00" },
    ]);
    host.driverName.set("Driver 6");
    host.driverNickname.set("Driver 6");
    fixture.detectChanges();

    // Start in dots mode
    directive.isDotsMode.set(true);

    const detailsEl = fixture.nativeElement.querySelector(".driver-details");
    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    const nameEl = fixture.nativeElement.querySelector(".driver-name");
    const metaEl = fixture.nativeElement.querySelector(".driver-meta");

    // Mock tight racing space (total available space 60px, while Competition 1 chip needs ~75px + name 50px)
    Object.defineProperty(detailsEl, "clientWidth", {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(chipsEl, "offsetWidth", {
      value: 8,
      configurable: true,
    });
    Object.defineProperty(nameEl, "clientWidth", {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(nameEl, "scrollWidth", {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(metaEl, "clientWidth", {
      value: 50,
      configurable: true,
    });
    Object.defineProperty(metaEl, "scrollWidth", {
      value: 40,
      configurable: true,
    });

    // Mock Range width
    spyOn(document, "createRange").and.returnValue({
      selectNodeContents: () => {},
      getBoundingClientRect: () => ({ width: 50 }) as DOMRect,
    } as unknown as Range);

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();
  });

  it("should trigger scheduleCheck on window resize", () => {
    spyOn(directive, "scheduleCheck");
    window.dispatchEvent(new Event("resize"));
    expect(directive.scheduleCheck).toHaveBeenCalled();
  });

  it("should clean up ResizeObserver on destroy", () => {
    const disconnectSpy = jasmine.createSpy("disconnect");
    (directive as any).resizeObserver = { disconnect: disconnectSpy };
    directive.ngOnDestroy();
    expect(disconnectSpy).toHaveBeenCalled();
  });

  it("should switch isDotsMode to false when labels become empty", () => {
    directive.isDotsMode.set(true);
    host.labels.set([]);
    fixture.detectChanges();
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
  });

  it("should do nothing if parent or name element does not exist", () => {
    directive.isDotsMode.set(false);
    host.labels.set([{ entity_id: "l1", name: "Label 1", color: "#f00" }]);
    fixture.detectChanges();

    const nameEl = fixture.nativeElement.querySelector(".driver-name");
    nameEl.remove();

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
  });

  it("should measure chip and container width accurately", () => {
    const chipW = measureChipWidth("Club");
    expect(chipW).toBeGreaterThan(15);
    expect(chipW).toBeLessThanOrEqual(85);

    const containerW = estimateChipsContainerWidth([
      { name: "Club" },
      { name: "Very Long Championship Label" },
    ]);
    expect(containerW).toBeGreaterThan(chipW);
    expect(containerW).toBeLessThanOrEqual(85);

    expect(estimateChipsContainerWidth([])).toBe(0);
  });

  it("should not oscillate back to chips in beside mode at the failed details width", () => {
    host.labels.set([{ entity_id: "l1", name: "Club", color: "#f00" }]);
    host.driverName.set("Short");
    host.driverNickname.set("Short");
    fixture.detectChanges();

    const detailsEl = fixture.nativeElement.querySelector(".driver-details");
    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    const nameEl = fixture.nativeElement.querySelector(".driver-name");
    const metaEl = fixture.nativeElement.querySelector(".driver-meta");

    Object.defineProperty(detailsEl, "clientWidth", {
      value: 100,
      configurable: true,
    });
    Object.defineProperty(chipsEl, "offsetWidth", {
      value: 8,
      configurable: true,
    });
    Object.defineProperty(nameEl, "clientWidth", {
      value: 60,
      configurable: true,
    });
    Object.defineProperty(nameEl, "scrollWidth", {
      value: 120,
      configurable: true,
    });
    Object.defineProperty(metaEl, "clientWidth", {
      value: 60,
      configurable: true,
    });
    Object.defineProperty(metaEl, "scrollWidth", {
      value: 30,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();

    // Even if Range measures small text, staying at the same details width stays in dots mode.
    spyOn(document, "createRange").and.returnValue({
      selectNodeContents: () => {},
      getBoundingClientRect: () => ({ width: 20 }) as DOMRect,
    } as unknown as Range);
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();

    // Expanding past failedDetailsWidth allows switching back to chips.
    Object.defineProperty(detailsEl, "clientWidth", {
      value: 150,
      configurable: true,
    });
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
  });
});

@Component({
  standalone: true,
  imports: [DriverLabelsOverflowDirective],
  template: `
    <div style="width: 180px;">
      <span
        class="driver-labels-chips"
        style="display: flex; flex-direction: row; flex-wrap: nowrap; gap: 4px; max-width: 100%; overflow: hidden;"
        [appDriverLabelsOverflow]="labels()"
        labelLayout="row"
        #overflow="appDriverLabelsOverflow"
        [class.dots-mode]="overflow.isDotsMode()"
      >
        @for (label of labels(); track label.entity_id) {
          @if (!overflow.isDotsMode()) {
            <span class="driver-label-chip">{{ label.name }}</span>
          } @else {
            <span class="driver-label-chip driver-label-dot"></span>
          }
        }
      </span>
    </div>
  `,
})
class RowTestHostComponent {
  labels = signal<DriverLabel[]>([]);
}

describe("DriverLabelsOverflowDirective (row layout)", () => {
  let fixture: ComponentFixture<RowTestHostComponent>;
  let host: RowTestHostComponent;
  let directive: DriverLabelsOverflowDirective;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RowTestHostComponent, DriverLabelsOverflowDirective],
    }).compileComponents();

    fixture = TestBed.createComponent(RowTestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();

    directive = fixture.debugElement
      .query(By.directive(DriverLabelsOverflowDirective))
      .injector.get(DriverLabelsOverflowDirective);
  });

  afterEach(() => {
    fixture.destroy();
  });

  it("should keep chips mode when 1 or 2 labels fit in the row", () => {
    host.labels.set([{ entity_id: "l1", name: "Club", color: "#f00" }]);
    fixture.detectChanges();

    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    Object.defineProperty(chipsEl, "clientWidth", {
      value: 150,
      configurable: true,
    });
    Object.defineProperty(chipsEl, "scrollWidth", {
      value: 60,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
  });

  it("should switch to dots mode when > 2 labels are present", () => {
    host.labels.set([
      { entity_id: "l1", name: "A", color: "#f00" },
      { entity_id: "l2", name: "B", color: "#0f0" },
      { entity_id: "l3", name: "C", color: "#00f" },
    ]);
    fixture.detectChanges();
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();
  });

  it("should switch to dots mode when row chips container overflows horizontally", () => {
    host.labels.set([
      { entity_id: "l1", name: "Championship", color: "#f00" },
      { entity_id: "l2", name: "Formula Pro", color: "#0f0" },
    ]);
    fixture.detectChanges();

    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    Object.defineProperty(chipsEl, "clientWidth", {
      value: 90,
      configurable: true,
    });
    Object.defineProperty(chipsEl, "scrollWidth", {
      value: 165,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();
  });

  it("should switch to dots mode when a single chip overflows its width", () => {
    host.labels.set([
      { entity_id: "l1", name: "Extremely Long Label Name", color: "#f00" },
    ]);
    fixture.detectChanges();

    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    const chipEl = fixture.nativeElement.querySelector(".driver-label-chip");
    Object.defineProperty(chipsEl, "clientWidth", {
      value: 100,
      configurable: true,
    });
    Object.defineProperty(chipsEl, "scrollWidth", {
      value: 100,
      configurable: true,
    });
    Object.defineProperty(chipEl, "clientWidth", {
      value: 100,
      configurable: true,
    });
    Object.defineProperty(chipEl, "scrollWidth", {
      value: 160,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();
  });

  it("should switch back to chips mode when row width becomes sufficient", () => {
    const labels = [
      { entity_id: "l1", name: "Club", color: "#f00" },
      { entity_id: "l2", name: "Pro", color: "#0f0" },
    ];
    host.labels.set(labels);
    fixture.detectChanges();
    directive.isDotsMode.set(true);

    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    const needed = estimateChipsRowWidth(labels);
    Object.defineProperty(chipsEl, "clientWidth", {
      value: needed + 20,
      configurable: true,
    });

    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
    expect(estimateChipsRowWidth([])).toBe(0);
  });

  it("should not oscillate back to chips at the same row width even if canvas estimate is smaller", () => {
    const labels = [
      { entity_id: "l1", name: "Club", color: "#f00" },
      { entity_id: "l2", name: "Pro", color: "#0f0" },
    ];
    host.labels.set(labels);
    fixture.detectChanges();

    const chipsEl = fixture.nativeElement.querySelector(".driver-labels-chips");
    const needed = estimateChipsRowWidth(labels);
    const tightWidth = needed + 10;
    Object.defineProperty(chipsEl, "clientWidth", {
      value: tightWidth,
      configurable: true,
    });
    Object.defineProperty(chipsEl, "scrollWidth", {
      value: tightWidth + 12,
      configurable: true,
    });

    // Overflow detected in DOM -> switches to dots mode and latches failed width.
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();

    // Subsequent check at the exact same width must stay in dots mode.
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeTrue();

    // Expanding past failedRowWidth allows restoring chips mode.
    Object.defineProperty(chipsEl, "clientWidth", {
      value: tightWidth + 20,
      configurable: true,
    });
    directive.checkOverflow();
    expect(directive.isDotsMode()).toBeFalse();
  });
});
