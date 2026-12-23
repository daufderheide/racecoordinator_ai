import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import { EditorSectionComponent } from "./editor-section.component";

@Component({
  standalone: true,
  imports: [EditorSectionComponent],
  template: `
    <app-editor-section
      variant="card"
      sectionId="card-section"
      titleText="Groups"
      icon="workspaces"
      [summary]="summary"
      [switchable]="switchable"
      [(enabled)]="enabled"
      [(expanded)]="expanded"
      [switchLocked]="locked"
      [locked]="viewing"
      switchId="card-switch"
      (enabledToggled)="toggled = $event"
    >
      <div class="card-content">Body <input id="field" /></div>
      <div card-unlocked><input id="unlocked-field" /></div>
    </app-editor-section>
  `,
})
class CardHostComponent {
  summary = "Off · everyone races in one group";
  switchable = true;
  enabled = false;
  expanded = true;
  locked = false;
  viewing = false;
  toggled?: boolean;
}

describe("EditorSectionComponent (card)", () => {
  let fixture: ComponentFixture<CardHostComponent>;
  let host: CardHostComponent;
  const el = (sel: string) =>
    fixture.nativeElement.querySelector(sel) as HTMLElement | null;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardHostComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: { translate: (k: string) => k },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CardHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("shows the icon, title and summary in the header", () => {
    expect(el(".card-icon")?.textContent).toContain("workspaces");
    expect(el(".card-title")?.textContent).toContain("Groups");
    expect(el(".card-summary")?.textContent).toContain("everyone races");
  });

  it("keeps an optional feature that is off closed", () => {
    expect(el(".card-content")).toBeNull();
    expect(el("#card-section")?.classList).toContain("card-off");
    el(".card-header")!.click();
    fixture.detectChanges();
    expect(el(".card-content")).toBeNull();
  });

  it("turns the feature on and opens the card from the header switch", () => {
    host.expanded = false;
    fixture.detectChanges();
    const sw = el("#card-switch") as HTMLButtonElement;
    expect(sw.getAttribute("aria-checked")).toBe("false");
    sw.click();
    fixture.detectChanges();
    expect(host.toggled).toBeTrue();
    expect(host.enabled).toBeTrue();
    expect(host.expanded).toBeTrue();
    expect(el(".card-content")).not.toBeNull();
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });

  it("does not change a locked switch", () => {
    host.locked = true;
    fixture.detectChanges();
    const sw = el("#card-switch") as HTMLButtonElement;
    expect(sw.disabled).toBeTrue();
    sw.dispatchEvent(new MouseEvent("click"));
    fixture.detectChanges();
    expect(host.enabled).toBeFalse();
    expect(host.toggled).toBeUndefined();
  });

  it("folds and opens a card that is on from its header", () => {
    host.enabled = true;
    fixture.detectChanges();
    expect(el(".card-content")).not.toBeNull();
    el(".card-header")!.click();
    fixture.detectChanges();
    expect(el(".card-content")).toBeNull();
    expect(host.expanded).toBeFalse();
  });

  it("has no switch on a card that isn't optional", () => {
    host.switchable = false;
    fixture.detectChanges();
    expect(el("#card-switch")).toBeNull();
    expect(el(".card-content")).not.toBeNull();
  });

  it("locks every field in view mode, for the keyboard too, but still folds", () => {
    host.switchable = false;
    host.viewing = true;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const field = el("#field") as HTMLInputElement;
    expect(field.matches(":disabled")).toBeTrue();
    expect(el("#unlocked-field")!.matches(":disabled")).toBeFalse();
    field.focus();
    expect(document.activeElement).not.toBe(field);

    el(".card-header")!.click();
    fixture.detectChanges();
    expect(el("#field")).toBeNull();

    el(".card-header")!.click();
    host.viewing = false;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(el("#field")!.matches(":disabled")).toBeFalse();
  });
});
