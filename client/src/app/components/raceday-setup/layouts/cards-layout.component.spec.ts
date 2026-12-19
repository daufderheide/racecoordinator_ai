import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import { CardsLayoutComponent } from "./cards-layout.component";
import { RACE_CARD_IMAGES } from "./raceday-layout";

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

const race = (id: string, extra: Record<string, unknown> = {}) =>
  ({ entity_id: id, name: "Race " + id, ...extra }) as any;

function makeHost(over: Record<string, unknown> = {}): any {
  const host: any = {
    selectedParticipants: [],
    unselectedParticipants: [],
    races: [race("r1"), race("r2"), race("r3")],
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
  host.selectRace = jasmine.createSpy("selectRace").and.callFake((r: any) => {
    host.selectedRace = r;
  });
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
  tracks: [{ entity_id: "t", name: "Oval", lanes: [{}, {}] }],
};

const all = (f: ComponentFixture<unknown>, css: string): HTMLElement[] =>
  Array.from(f.nativeElement.querySelectorAll(css));

describe("CardsLayoutComponent", () => {
  const ann = driver("a", "Ann", "Rocket");
  const bob = driver("b", "Bob", "Brick");
  const cat = driver("c", "Cat", "Comet");
  let host: any;
  let fixture: ComponentFixture<CardsLayoutComponent>;
  let component: CardsLayoutComponent;

  function render(over: Record<string, unknown> = {}) {
    host = makeHost(over);
    fixture = TestBed.createComponent(CardsLayoutComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("host", host);
    fixture.detectChanges();
  }

  const q = (css: string) =>
    fixture.nativeElement.querySelector(css) as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CardsLayoutComponent],
      providers: [{ provide: TranslationService, useValue: translations }],
    });
  });

  describe("the billboard", () => {
    it("asks to pick a race when none is selected", () => {
      render();
      expect(q(".rdl-hero-name").textContent).toContain("RDL_PICK_A_RACE");
      expect(q(".rdl-hero-sub")).toBeNull();
      expect(q(".rdl-hero-nav small").textContent!.trim()).toBe("1 / 3");
    });

    it("shows the race, its track, lanes and Edit", () => {
      render({
        ...twoLaneTrack,
        selectedRace: race("r2", { track_entity_id: "t" }),
      });
      expect(q(".rdl-hero-name").textContent).toContain("Race r2");
      const sub = q(".rdl-hero-sub").textContent!;
      expect(sub).toContain("Oval");
      expect(sub).toContain("RDL_LANES_N n=2");
      q(".rdl-hero-sub .rdl-edit-link").click();
      expect(host.editSelectedRace).toHaveBeenCalled();
    });

    it("uses the picture of the race's place in the list", () => {
      render({ selectedRace: race("r2") });
      expect(component.index()).toBe(1);
      expect(component.image()).toBe(RACE_CARD_IMAGES[1]);
      expect(q(".rdl-hero").style.backgroundImage).toContain(
        RACE_CARD_IMAGES[1],
      );
      expect(q(".rdl-hero-nav small").textContent!.trim()).toBe("2 / 3");
    });

    it("steps through the races with the arrows, wrapping around", () => {
      render({ selectedRace: race("r1") });
      const [prev, next] = all(fixture, ".rdl-hero-nav button");
      prev.click();
      expect(host.selectRace).toHaveBeenCalledWith(host.races[2]);
      next.click();
      expect(host.selectRace).toHaveBeenCalledWith(host.races[0]);
      next.click();
      expect(host.selectRace).toHaveBeenCalledWith(host.races[1]);
    });

    it("does nothing on the arrows without races", () => {
      render({ races: [] });
      component.step(1);
      expect(host.selectRace).not.toHaveBeenCalled();
    });

    it("shows the race facts as pills, without the track line", () => {
      render({
        selectedRace: race("r1", {
          heat_scoring: { finish_method: "TIME" },
          fuel_options: { enabled: true },
        }),
        getFinishValueDisplay: () => "3:00",
      });
      const pills = all(fixture, ".rdl-pills > span").map((s) => s.textContent);
      expect(pills.length).toBe(3);
      expect(pills[0]).toContain("RDL_FACT_FINISH_TIME value=3:00");
      expect(pills[1]).toContain("RDL_FACT_FUEL");
      expect(pills[2]).toContain("RDL_FACT_HANDS_FREE_OFF");
      expect(pills.join()).not.toContain("RDL_FACT_TRACK");
    });

    it("keeps at most four pills", () => {
      render({
        selectedRace: race("r1", {
          heat_scoring: { finish_method: "LAP" },
          fuel_options: { enabled: true },
        }),
        getHeatRotationTypeDisplay: () => "Rotate",
        getHeatRankingDisplay: () => "Laps",
        selectedParticipants: [
          ann,
          bob,
          cat,
          driver("d", "Dan"),
          driver("e", "Eve"),
        ],
      });
      expect(all(fixture, ".rdl-pills > span").length).toBe(4);
    });

    it("says which season the race counts for", () => {
      render();
      expect(q(".rdl-hero-season")).toBeNull();
      render({ selectedSeason: { entity_id: "s1", name: "Winter" } });
      expect(q(".rdl-hero-season").textContent).toContain(
        "RDL_COUNTS_FOR name=Winter",
      );
    });
  });

  describe("the line-up", () => {
    it("shows a card per lane, empty lanes marked", () => {
      render({ selectedParticipants: [ann] });
      const cards = all(fixture, ".rdl-line .rdl-card");
      expect(cards.length).toBe(4);
      expect(cards[0].textContent).toContain("RDL_LANE_N n=1");
      expect(cards[0].textContent).toContain("Ann");
      expect(cards[0].textContent).toContain("Rocket");
      expect(cards[2].classList).toContain("empty");
      expect(cards[2].textContent).toContain("RDL_LANE_N n=3");
      expect(cards[2].textContent).toContain("RDL_EMPTY_LANE");
      expect(q(".rdl-line").style.getPropertyValue("--n")).toBe("4");
    });

    it("shows the driver's ELO when they have one", () => {
      render({
        selectedParticipants: [ann, bob],
        eloRankings: [{ id: "a", live_rating: 1600.4, live_position: 2 }],
      });
      const cards = all(fixture, ".rdl-line .rdl-card");
      expect(cards[0].querySelector(".rdl-card-stat")!.textContent).toContain(
        "1600",
      );
      expect(cards[0].querySelector(".rdl-card-stat")!.textContent).toContain(
        "#2",
      );
      expect(cards[1].querySelector(".rdl-card-stat")).toBeNull();
    });

    it("removes a driver with the card's close button", () => {
      render({ selectedParticipants: [ann, bob] });
      all(fixture, ".rdl-line .rdl-card-x")[0].click();
      fixture.detectChanges();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(ann, true);
      expect(all(fixture, ".rdl-line .rdl-card:not(.empty)").length).toBe(1);
    });

    it("has a car button when car picking is on", () => {
      render({
        selectedParticipants: [ann],
        showCarPick: () => true,
        carSummary: () => "Porsche",
      });
      const car = q(".rdl-line .rdl-car");
      expect(car.textContent).toContain("Porsche");
      expect(car.classList).not.toContain("none");
      car.click();
      expect(host.openCarPick).toHaveBeenCalledWith(ann, jasmine.any(Event));
    });

    it("has Start beside the line-up", () => {
      render({
        selectedParticipants: [ann],
        selectedRace: { entity_id: "r", name: "Sprint" },
      });
      const start = q(".rdl-card-go #start-race-btn") as HTMLButtonElement;
      expect(start.disabled).toBeFalse();
      start.click();
      expect(host.startRace).toHaveBeenCalledWith(false);
    });
  });

  describe("the garage", () => {
    it("lists the other drivers and adds a tapped one", () => {
      render({
        unselectedParticipants: [ann, bob],
        eloRankings: [{ id: "b", live_rating: 1400, live_position: 5 }],
      });
      const shelf = all(fixture, ".rdl-shelf .rdl-card");
      expect(shelf.length).toBe(2);
      expect(shelf[0].textContent).toContain("RDL_GARAGE_TAG");
      expect(shelf[1].querySelector(".rdl-card-stat")!.textContent).toContain(
        "1400",
      );
      shelf[1].click();
      fixture.detectChanges();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(bob, false);
      expect(all(fixture, ".rdl-line .rdl-card")[0].textContent).toContain(
        "Bob",
      );
    });

    it("shows drivers for the next heats first; tapping takes them out", () => {
      render({
        ...twoLaneTrack,
        selectedRace: race("r1", { track_entity_id: "t" }),
        selectedParticipants: [ann, bob, cat],
        unselectedParticipants: [driver("d", "Dan")],
      });
      const shelf = all(fixture, ".rdl-shelf .rdl-card");
      expect(shelf.length).toBe(2);
      expect(shelf[0].classList).toContain("next");
      expect(shelf[0].textContent).toContain("RDL_NEXT_HEATS");
      expect(shelf[0].textContent).toContain("Cat");
      shelf[0].click();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(cat, true);
    });

    it("filters by the search", () => {
      render({ unselectedParticipants: [ann, bob, cat] });
      component.search = "ann";
      fixture.detectChanges();
      const shelf = all(fixture, ".rdl-shelf .rdl-card");
      expect(shelf.length).toBe(1);
      expect(shelf[0].textContent).toContain("Ann");
    });

    it("places find a driver on the left and labels on the right", () => {
      render({
        driverLabels: [{ entity_id: "l1", name: "Pro", color: "#f00" }],
      });
      const row = q(".rdl-garage .rdl-filter-row");
      expect(row).not.toBeNull();
      const children = Array.from(row.children) as HTMLElement[];
      expect(children.length).toBe(2);
      expect(children[0].id).toBe("rdl-driver-search");
      expect(children[1].tagName.toLowerCase()).toBe("app-rdl-label-filter");
    });

    it("says everyone is racing when nobody is left", () => {
      render({ selectedParticipants: [ann] });
      expect(q(".rdl-shelf .rdl-empty-note").textContent).toContain(
        "RDL_EVERYONE_RACING",
      );
    });

    it("has no 'everyone racing' note while drivers wait for next heats", () => {
      render({
        ...twoLaneTrack,
        selectedRace: race("r1", { track_entity_id: "t" }),
        selectedParticipants: [ann, bob, cat],
      });
      expect(q(".rdl-shelf .rdl-empty-note")).toBeNull();
    });
  });

  describe("drag and drop", () => {
    const dragStart = () =>
      new DragEvent("dragstart", { dataTransfer: new DataTransfer() });
    const drop = () => new DragEvent("drop", { cancelable: true });

    it("puts a garage driver on a dropped lane", () => {
      render({ selectedParticipants: [ann], unselectedParticipants: [bob] });
      all(fixture, ".rdl-shelf .rdl-card")[0].dispatchEvent(dragStart());
      const lane = all(fixture, ".rdl-line .rdl-card")[0];
      lane.dispatchEvent(new DragEvent("dragover", { cancelable: true }));
      fixture.detectChanges();
      expect(lane.classList).toContain("rdl-drop-over");
      lane.dispatchEvent(drop());
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(bob, false);
      expect(host.moveParticipant).toHaveBeenCalledWith(1, 0);
    });

    it("swaps two lanes", () => {
      render({ selectedParticipants: [ann, bob] });
      const cards = all(fixture, ".rdl-line .rdl-card");
      cards[0].dispatchEvent(dragStart());
      cards[1].dispatchEvent(drop());
      expect(host.swapParticipants).toHaveBeenCalledWith(0, 1);
    });

    it("brings a next-heats driver onto a lane", () => {
      render({
        ...twoLaneTrack,
        selectedRace: race("r1", { track_entity_id: "t" }),
        selectedParticipants: [ann, bob, cat],
      });
      all(fixture, ".rdl-shelf .rdl-card.next")[0].dispatchEvent(dragStart());
      all(fixture, ".rdl-line .rdl-card")[0].dispatchEvent(drop());
      expect(host.swapParticipants).toHaveBeenCalledWith(2, 0);
    });

    it("takes a lane's driver out when dropped on the garage", () => {
      render({ selectedParticipants: [ann, bob] });
      all(fixture, ".rdl-line .rdl-card")[1].dispatchEvent(dragStart());
      const shelf = q(".rdl-shelf");
      shelf.dispatchEvent(new DragEvent("dragover", { cancelable: true }));
      fixture.detectChanges();
      expect(shelf.classList).toContain("rdl-list-drop");
      shelf.dispatchEvent(drop());
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(bob, true);
    });
  });

  it("has the race picker and standings below", () => {
    render();
    expect(q(".rdl-cards-more app-rdl-race-picker")).not.toBeNull();
    expect(q(".rdl-cards-standings app-rdl-standings")).not.toBeNull();
  });
});
