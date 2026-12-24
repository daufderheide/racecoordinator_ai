import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";

import { mainMenuPlace, MainMenuService } from "./main-menu.service";

describe("MainMenuService", () => {
  let service: MainMenuService;
  let router: { url: string; navigate: jasmine.Spy };

  beforeEach(() => {
    router = { url: "/driver-editor?id=d1", navigate: jasmine.createSpy() };
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: router }],
    });
    service = TestBed.inject(MainMenuService);
  });

  it("opens a page directly when no Race Day Setup page is open", () => {
    service.run("teams");
    expect(router.navigate).toHaveBeenCalledWith(["/team-editor"]);
  });

  it("does nothing when the page is already open", () => {
    service.run("drivers");
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it("passes the page to return to for the Layout Editor", () => {
    service.run("layout-editor");
    expect(router.navigate).toHaveBeenCalledWith(["/layout-editor"], {
      queryParams: { returnUrl: "/driver-editor" },
    });
  });

  it("goes to Race Day Setup first for actions that need it, then hands them over", () => {
    service.run("server");
    expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
    expect(service.takePending()).toBe("server");
    expect(service.takePending()).toBeNull();
  });

  it("lets the registered page handle every action while it is open", () => {
    const handler = jasmine.createSpy("handler");
    const unregister = service.register(handler);
    service.run("drivers");
    expect(handler).toHaveBeenCalledWith("drivers");
    expect(router.navigate).not.toHaveBeenCalled();
    unregister();
    service.run("teams");
    expect(handler).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(["/team-editor"]);
  });

  it("only unregisters its own handler", () => {
    const first = jasmine.createSpy("first");
    const second = jasmine.createSpy("second");
    const unregisterFirst = service.register(first);
    service.register(second);
    unregisterFirst();
    service.run("about");
    expect(second).toHaveBeenCalledWith("about");
  });

  it("knows which menu each page belongs to", () => {
    expect(mainMenuPlace("/track-editor?id=t1")?.menu).toBe("setup");
    expect(mainMenuPlace("/car-editor")?.action).toBe("cars");
    expect(mainMenuPlace("/layout-editor#x")?.menu).toBe("customize");
    expect(mainMenuPlace("/ui-editor")?.menu).toBe("settings");
    expect(mainMenuPlace("/ui-editor")?.action).toBe("customize-ui");
    expect(mainMenuPlace("/unknown")).toBeNull();
  });
});
