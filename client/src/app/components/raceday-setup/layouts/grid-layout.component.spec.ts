import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import { GridLayoutComponent } from "./grid-layout.component";

const translations = {
  translate: (key: string, params?: Record<string, unknown>) =>
    params
      ? `${key} ${Object.keys(params)
          .sort()
          .map((k) => `${k}=${params[k]}`)
          .join(" ")}`
      : key,
};

const driver = (id: string, name: string, nickname = "") =>
  ({ entity_id: id, name, nickname }) as any;

function makeHost(over: Record<string, unknown> = {}): any {
  const host: any = {
    selectedParticipants: [],
    unselectedParticipants: [],
    races: [],
    quickStartRaces: [],
    selectedRace: undefined,
    seasons: [],
    selectedSeason: undefined,
    seasonStandings: [],
    eloRankings: [],
    tracks: [],
    isRaceRunning: false,
    isEventMode: false,
    getParticipantAvatarUrl: () => "avatar.png",
    getLocalizedName: (p: any) => p.name,
    getLocalizedNickname: (p: any) => p.nickname,
    carSummary: () => "",
    openCarPick: jasmine.createSpy("openCarPick"),
    selectRace: jasmine.createSpy("selectRace"),
    selectSeason: jasmine.createSpy("selectSeason"),
    startRace: jasmine.createSpy("startRace"),
    joinRace: jasmine.createSpy("joinRace"),
    promptEndRace: jasmine.createSpy("promptEndRace"),
    editSelectedRace: jasmine.createSpy("editSelectedRace"),
    editSelectedSeason: jasmine.createSpy("editSelectedSeason"),
    openEloExplorer: jasmine.createSpy("openEloExplorer"),
    getTrackName: () => "Oval",
    getHeatRotationTypeDisplay: () => "",
    getHeatRankingDisplay: () => "",
    getFinishValueDisplay: () => "",
    isPracticeRace: () => false,
    saveSettings: jasmine.createSpy("saveSettings"),
    showCarPick: () => false,
    moveParticipant: jasmine.createSpy("moveParticipant"),
    swapParticipants: jasmine.createSpy("swapParticipants"),
    ...over,
  };
  host.toggleParticipantSelection = jasmine
    .createSpy("toggle")
    .and.callFake((p: any, isSelected: boolean) => {
      if (isSelected) {
        host.selectedParticipants = host.selectedParticipants.filter(
          (x: any) => x !== p,
        );
        host.unselectedParticipants = [...host.unselectedParticipants, p];
      } else {
        host.unselectedParticipants = host.unselectedParticipants.filter(
          (x: any) => x !== p,
        );
        host.selectedParticipants = [...host.selectedParticipants, p];
      }
    });
  return host;
}

const twoLaneTrack = {
  selectedRace: { entity_id: "r", name: "Sprint", track_entity_id: "t" },
  tracks: [{ entity_id: "t", name: "Oval", lanes: [{}, {}] }],
};

const all = (f: ComponentFixture<unknown>, css: string): HTMLElement[] =>
  Array.from(f.nativeElement.querySelectorAll(css));

describe("GridLayoutComponent", () => {
  const ann = driver("a", "Ann", "Rocket");
  const bob = driver("b", "Bob", "Brick");
  const cat = driver("c", "Cat", "Comet");
  let host: any;
  let fixture: ComponentFixture<GridLayoutComponent>;
  let component: GridLayoutComponent;

  function render(over: Record<string, unknown> = {}) {
    host = makeHost(over);
    fixture = TestBed.createComponent(GridLayoutComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("host", host);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GridLayoutComponent],
      providers: [{ provide: TranslationService, useValue: translations }],
    });
  });

  afterEach(() => fixture?.destroy());

  describe("the starting grid", () => {
    it("shows one box per lane, empty ones as drop targets", () => {
      render({ selectedParticipants: [ann] });
      const slots = all(fixture, ".rdl-slot");
      expect(slots.length).toBe(4);
      expect(slots[0].textContent).toContain("P1");
      expect(slots[0].textContent).toContain("RDL_LANE_N n=1");
      expect(slots[0].textContent).toContain("Ann");
      expect(slots[3].classList).toContain("empty");
      expect(slots[3].textContent).toContain("P4");
      expect(slots[3].textContent).toContain("RDL_DROP_HERE");
    });

    it("follows the track's lane count", () => {
      render(twoLaneTrack);
      expect(all(fixture, ".rdl-slot").length).toBe(2);
      expect(
        fixture.nativeElement.querySelector("#rdl-grid .rdl-sub").textContent,
      ).toContain("RDL_LANES_FILLED count=0 lanes=2");
    });

    it("puts drivers beyond the lanes in the pits", () => {
      render({ ...twoLaneTrack, selectedParticipants: [ann, bob, cat] });
      expect(all(fixture, ".rdl-slot:not(.empty)").length).toBe(2);
      const pits = all(fixture, ".rdl-pits .rdl-chip");
      expect(pits.length).toBe(1);
      expect(pits[0].textContent).toContain("Cat");
      pits[0].click();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(cat, true);
    });

    it("hides the pits when everyone fits", () => {
      render({ selectedParticipants: [ann] });
      expect(fixture.nativeElement.querySelector(".rdl-pits")).toBeNull();
    });

    it("shows the nickname, or the car button when car picking is on", () => {
      render({ selectedParticipants: [ann] });
      expect(all(fixture, ".rdl-slot")[0].textContent).toContain("Rocket");
      expect(fixture.nativeElement.querySelector(".rdl-car")).toBeNull();

      render({
        selectedParticipants: [ann],
        showCarPick: () => true,
        carSummary: () => "",
      });
      const car = fixture.nativeElement.querySelector(
        ".rdl-car",
      ) as HTMLElement;
      expect(car.classList).toContain("none");
      expect(car.textContent).toContain("RDL_PICK_CAR");
      car.click();
      expect(host.openCarPick).toHaveBeenCalledWith(ann, jasmine.any(Event));
    });

    it("removes a driver with the box's close button", () => {
      render({ selectedParticipants: [ann, bob] });
      all(fixture, ".rdl-slot .rdl-x")[1].click();
      fixture.detectChanges();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(bob, true);
      expect(all(fixture, ".rdl-slot:not(.empty)").length).toBe(1);
      expect(all(fixture, "#rdl-paddock .rdl-drv").length).toBe(1);
    });
  });

  describe("grid status", () => {
    const statusText = () =>
      fixture.nativeElement.querySelector(".rdl-gstate") as HTMLElement;

    it("is not ready with an empty grid", () => {
      render();
      expect(statusText().textContent).toContain("RDL_GRID_EMPTY");
      expect(statusText().classList).not.toContain("ready");
    });

    it("counts the empty lanes", () => {
      render({ selectedParticipants: [ann] });
      expect(statusText().textContent).toContain(
        "RDL_GRID_EMPTY_LANES count=3",
      );
      expect(statusText().classList).toContain("ready");
    });

    it("is ready when every lane is filled", () => {
      render({ ...twoLaneTrack, selectedParticipants: [ann, bob, cat] });
      expect(component.status()).toEqual({
        ready: true,
        text: "RDL_GRID_READY",
      });
    });
  });

  describe("the paddock", () => {
    it("adds a tapped driver to the grid", () => {
      render({ unselectedParticipants: [ann, bob] });
      all(fixture, "#rdl-paddock .rdl-drv")[0].click();
      fixture.detectChanges();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(ann, false);
      expect(all(fixture, ".rdl-slot")[0].textContent).toContain("Ann");
      expect(all(fixture, "#rdl-paddock .rdl-drv").length).toBe(1);
    });

    it("filters by the search", () => {
      render({ unselectedParticipants: [ann, bob] });
      component.search = "brick";
      fixture.detectChanges();
      const list = all(fixture, "#rdl-paddock .rdl-drv");
      expect(list.length).toBe(1);
      expect(list[0].textContent).toContain("Bob");
    });

    it("places find a driver on the left and labels on the right", () => {
      render({
        driverLabels: [{ entity_id: "l1", name: "Pro", color: "#f00" }],
      });
      const row = fixture.nativeElement.querySelector(
        "#rdl-paddock .rdl-filter-row",
      );
      expect(row).not.toBeNull();
      const children = Array.from(row.children) as HTMLElement[];
      expect(children.length).toBe(2);
      expect(children[0].id).toBe("rdl-driver-search");
      expect(children[1].tagName.toLowerCase()).toBe("app-rdl-label-filter");
    });

    it("says everyone is on the grid when empty", () => {
      render({ selectedParticipants: [ann] });
      expect(
        fixture.nativeElement.querySelector("#rdl-paddock .rdl-empty-note")
          .textContent,
      ).toContain("RDL_EVERYONE_ON_GRID");
    });
  });

  describe("drag and drop", () => {
    const dragStart = () =>
      new DragEvent("dragstart", { dataTransfer: new DataTransfer() });

    it("adds a driver dragged from the paddock onto a box", () => {
      render({ selectedParticipants: [ann], unselectedParticipants: [bob] });
      fixture.nativeElement
        .querySelector("#rdl-paddock .rdl-drv")
        .dispatchEvent(dragStart());
      const target = all(fixture, ".rdl-slot")[0];
      target.dispatchEvent(new DragEvent("dragover", { cancelable: true }));
      fixture.detectChanges();
      expect(target.classList).toContain("over");
      expect(component.overSlot).toBe(0);
      target.dispatchEvent(new DragEvent("drop", { cancelable: true }));
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(bob, false);
      expect(host.moveParticipant).toHaveBeenCalledWith(1, 0);
      expect(component.overSlot).toBe(-1);
    });

    it("swaps two boxes", () => {
      render({ selectedParticipants: [ann, bob] });
      const slots = all(fixture, ".rdl-slot");
      slots[1].dispatchEvent(dragStart());
      slots[0].dispatchEvent(new DragEvent("drop", { cancelable: true }));
      expect(host.swapParticipants).toHaveBeenCalledWith(1, 0);
    });

    it("moves a driver to the end when dropped on an empty box", () => {
      render({ selectedParticipants: [ann, bob] });
      const slots = all(fixture, ".rdl-slot");
      slots[0].dispatchEvent(dragStart());
      slots[3].dispatchEvent(new DragEvent("drop", { cancelable: true }));
      expect(host.moveParticipant).toHaveBeenCalledWith(0, 1);
    });

    it("clears the highlight on leave and drag end", () => {
      render({ selectedParticipants: [ann, bob] });
      const slots = all(fixture, ".rdl-slot");
      slots[0].dispatchEvent(dragStart());
      slots[1].dispatchEvent(new DragEvent("dragover", { cancelable: true }));
      slots[1].dispatchEvent(new DragEvent("dragleave"));
      expect(component.overSlot).toBe(-1);
      slots[1].dispatchEvent(new DragEvent("dragover", { cancelable: true }));
      slots[0].dispatchEvent(new DragEvent("dragend"));
      expect(component.overSlot).toBe(-1);
      expect(component.drag.dragging).toBeFalse();
    });

    it("takes a driver out when a box is dragged onto the paddock", () => {
      render({ selectedParticipants: [ann] });
      all(fixture, ".rdl-slot")[0].dispatchEvent(dragStart());
      const pool = fixture.nativeElement.querySelector(
        "#rdl-paddock .rdl-pool",
      );
      pool.dispatchEvent(new DragEvent("drop", { cancelable: true }));
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(ann, true);
    });
  });

  describe("box height", () => {
    it("uses a fixed size before the area is measured", () => {
      render();
      // 4 lanes = 2 rows: floor(420 / 2.5) = 168, capped at 96.
      expect(component.boxHeight()).toBe(96);
      render({
        selectedRace: { entity_id: "r", track_entity_id: "t" },
        tracks: [{ entity_id: "t", lanes: new Array(16).fill({}) }],
      });
      // 8 rows: floor(420 / 8.5) = 49, raised to 58.
      expect(component.boxHeight()).toBe(58);
    });

    it("grows the boxes to fill the measured room", () => {
      render();
      (component as any).areaHeight.set(500);
      // 2 rows: units = 2 + 0.18 + 0.5 = 2.68; floor(494 / 2.68) = 184 -> 180.
      expect(component.boxHeight()).toBe(180);
      (component as any).areaHeight.set(300);
      // floor(294 / 2.68) = 109.
      expect(component.boxHeight()).toBe(109);
    });

    it("sets the height on the track for the CSS", () => {
      render();
      const track = fixture.nativeElement.querySelector(
        ".rdl-track",
      ) as HTMLElement;
      expect(track.style.getPropertyValue("--h")).toBe(
        component.boxHeight() + "px",
      );
    });

    it("stops watching the size when destroyed", () => {
      render();
      const observer = (component as any).resizeObserver as ResizeObserver;
      expect(observer).toBeTruthy();
      const spy = spyOn(observer, "disconnect").and.callThrough();
      fixture.destroy();
      expect(spy).toHaveBeenCalled();
    });
  });

  describe("race column", () => {
    it("offers Edit for the picked race", () => {
      render(twoLaneTrack);
      fixture.nativeElement
        .querySelector("#rdl-grid-race .rdl-edit-link")
        .click();
      expect(host.editSelectedRace).toHaveBeenCalled();
    });

    it("has no Edit without a race", () => {
      render();
      expect(
        fixture.nativeElement.querySelector("#rdl-grid-race .rdl-edit-link"),
      ).toBeNull();
    });

    it("shows the picker, Start and facts", () => {
      render();
      const col = fixture.nativeElement.querySelector("#rdl-grid-race");
      expect(col.querySelector("app-rdl-race-picker")).not.toBeNull();
      expect(col.querySelector("#start-race-btn")).not.toBeNull();
      expect(col.querySelector("app-rdl-race-facts")).not.toBeNull();
    });
  });
});
