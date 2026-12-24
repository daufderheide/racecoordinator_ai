import { TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import { EditorEmptyComponent } from "./editor-empty.component";

describe("EditorEmptyComponent", () => {
  it("says what is missing and asks for the first one on a click", () => {
    TestBed.configureTestingModule({
      imports: [EditorEmptyComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: { translate: (key: string) => key },
        },
      ],
    });
    const f = TestBed.createComponent(EditorEmptyComponent);
    f.componentRef.setInput("icon", "route");
    f.componentRef.setInput("textKey", "NOTHING_YET");
    f.componentRef.setInput("createKey", "NEW_ONE");
    const create = jasmine.createSpy("create");
    f.componentInstance.create.subscribe(create);
    f.detectChanges();

    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector(".material-icons")!.textContent).toBe("route");
    expect(el.textContent).toContain("NOTHING_YET");
    const button = el.querySelector("button")!;
    expect(button.textContent).toContain("NEW_ONE");
    expect(create).not.toHaveBeenCalled();
    button.click();
    expect(create).toHaveBeenCalledTimes(1);
  });
});
