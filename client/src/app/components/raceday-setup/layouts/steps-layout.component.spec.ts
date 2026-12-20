import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import { StepsLayoutComponent } from "./steps-layout.component";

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

const all = (f: ComponentFixture<unknown>, css: string): HTMLElement[] =>
  Array.from(f.nativeElement.querySelectorAll(css));

describe("StepsLayoutComponent", () => {
  const ann = driver("a", "Ann", "Rocket");
  const bob = driver("b", "Bob", "Brick");
  const cat = driver("c", "Cat", "Comet");
  let host: any;
  let fixture: ComponentFixture<StepsLayoutComponent>;
  let component: StepsLayoutComponent;

  function render(over: Record<string, unknown> = {}) {
    host = makeHost(over);
    fixture = TestBed.createComponent(StepsLayoutComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("host", host);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [StepsLayoutComponent],
      providers: [{ provide: TranslationService, useValue: translations }],
    });
  });

  describe("step 1: drivers", () => {
    it("lists only the drivers by nickname, falling back to name when empty", () => {
      const team = driver("t1", "Alpha Team", "");
      render({ selectedParticipants: [ann, bob, cat, team] });
      const rows = all(fixture, ".rdl-lanes .rdl-lane");
      expect(
        rows.map((r) => [
          r.querySelector(".rdl-lane-n")!.textContent!.trim(),
          r.querySelector(".rdl-name")!.textContent!.trim(),
        ]),
      ).toEqual([
        ["1", "Rocket"],
        ["2", "Brick"],
        ["3", "Comet"],
        ["4", "Alpha Team"],
      ]);
      expect(
        fixture.nativeElement.querySelector("#rdl-step-drivers .rdl-sub")
          .textContent,
      ).toContain("RDL_LANES_FILLED count=4 lanes=4");
    });

    it("says so when nobody is racing yet", () => {
      render();
      expect(all(fixture, ".rdl-lanes .rdl-lane").length).toBe(0);
      expect(
        fixture.nativeElement.querySelector("#rdl-no-drivers").textContent,
      ).toContain("RDL_CHECK_NO_DRIVERS");
    });

    it("uses two columns from 7 drivers, filled in seed order", () => {
      const many = (n: number) =>
        Array.from({ length: n }, (_, i) => driver(`d${i}`, `D${i}`));
      render({ selectedParticipants: many(6) });
      expect(component.columns()).toBe(1);
      expect(component.gridRows()).toBe("repeat(6, auto)");

      render({ selectedParticipants: many(7) });
      expect(component.columns()).toBe(2);
      expect(component.gridRows()).toBe("repeat(4, auto)");
      const box = all(fixture, ".rdl-lane").map((r) =>
        r.getBoundingClientRect(),
      );
      // Seed 2 sits under seed 1; seed 5 starts the second column.
      expect(box[1].top).toBeGreaterThan(box[0].top);
      expect(box[1].left).toBe(box[0].left);
      expect(box[4].top).toBe(box[0].top);
      expect(box[4].left).toBeGreaterThan(box[0].left);
    });

    it("falls back to one column when two columns would clip driver names", async () => {
      const drivers = Array.from({ length: 8 }, (_, i) =>
        driver(`d${i}`, `Christopher Driver ${i}`),
      );
      render({
        selectedParticipants: drivers,
        showCarPick: () => true,
        carSummary: (p: any) => (p.entity_id === "d0" ? "Car B / Car C" : ""),
      });

      const racingPanel = fixture.nativeElement.querySelector(
        "#rdl-step-drivers",
      ) as HTMLElement;
      racingPanel.style.width = "520px";
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();

      expect(component.columns()).toBe(1);
      expect(component.gridRows()).toBe("repeat(8, auto)");
      const names = all(fixture, ".rdl-lane .rdl-name");
      for (const name of names) {
        expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth + 1);
      }

      // Widening the panel restores two columns once every name fits.
      racingPanel.style.width = "1100px";
      component.fitColumns();
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();

      expect(component.columns()).toBe(2);
      expect(component.gridRows()).toBe("repeat(4, auto)");
    });

    it("keeps two columns when icon-only car picker leaves room for names", async () => {
      const drivers = Array.from({ length: 8 }, (_, i) =>
        driver(`d${i}`, `Ann ${i}`),
      );
      render({
        selectedParticipants: drivers,
        showCarPick: () => true,
        carSummary: () => "",
      });

      const racingPanel = fixture.nativeElement.querySelector(
        "#rdl-step-drivers",
      ) as HTMLElement;
      racingPanel.style.width = "600px";
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();

      expect(component.columns()).toBe(2);
    });

    it("re-evaluates two columns when a long-named driver is removed", async () => {
      const longDriver = driver("d0", "Very Long Driver Name That Clips");
      const shortDrivers = Array.from({ length: 7 }, (_, i) =>
        driver(`d${i + 1}`, `D${i + 1}`),
      );
      render({
        selectedParticipants: [longDriver, ...shortDrivers],
      });

      const racingPanel = fixture.nativeElement.querySelector(
        "#rdl-step-drivers",
      ) as HTMLElement;
      racingPanel.style.width = "480px";
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.columns()).toBe(1);

      host.selectedParticipants = shortDrivers;
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();
      expect(component.columns()).toBe(2);
    });

    it("shows each seed's real first heat and lane, in the lane's colour", () => {
      render({
        selectedRace: { entity_id: "r", name: "R", track_entity_id: "t" },
        tracks: [
          {
            entity_id: "t",
            name: "Oval",
            lanes: [
              { background_color: "#ff0000" },
              { background_color: "#0000ff" },
            ],
          },
        ],
        selectedParticipants: [ann, bob, cat],
        firstHeats: { 1: { heat: 2, lane: 2 }, 3: { heat: 1, lane: 1 } },
      });
      const rows = all(fixture, ".rdl-lane");
      const badge = rows[0].querySelector(".rdl-first") as HTMLElement;
      expect(badge.textContent).toContain("RDL_FIRST_HEAT heat=2");
      expect(badge.title).toContain("RDL_FIRST_HEAT_TOOLTIP heat=2 lane=2");
      const lane = badge.querySelector(".rdl-first-lane") as HTMLElement;
      expect(lane.textContent!.trim()).toBe("2");
      expect(lane.style.backgroundColor).toBe("rgb(0, 0, 255)");
      // No heat known for this seed: no badge, rather than a guess.
      expect(rows[1].querySelector(".rdl-first")).toBeNull();
      expect(rows[2].querySelector(".rdl-first")).not.toBeNull();
    });

    it("adds a tapped driver from the list", () => {
      render({ unselectedParticipants: [ann, bob] });
      const pool = all(fixture, ".rdl-pool .rdl-drv");
      expect(pool.length).toBe(2);
      pool[1].click();
      fixture.detectChanges();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(bob, false);
      expect(all(fixture, ".rdl-pool .rdl-drv").length).toBe(1);
      expect(all(fixture, ".rdl-lane")[0].textContent).toContain("Brick");
    });

    it("shows nickname prominently with name underneath on available driver cards", () => {
      const noNick = driver("d0", "Plain Driver", "");
      const sameNick = driver("d1", "Twin", "Twin");
      render({ unselectedParticipants: [ann, noNick, sameNick] });

      const cards = all(fixture, ".rdl-pool .rdl-drv");
      expect(cards.length).toBe(3);

      expect(cards[0].querySelector(".rdl-name")!.textContent!.trim()).toBe(
        "Rocket",
      );
      expect(cards[0].querySelector(".rdl-nick")!.textContent!.trim()).toBe(
        "Ann",
      );
      expect(cards[0].getAttribute("title")).toBe("Ann (Rocket)");

      expect(cards[1].querySelector(".rdl-name")!.textContent!.trim()).toBe(
        "Plain Driver",
      );
      expect(cards[1].querySelector(".rdl-nick")!.textContent!.trim()).toBe("");
      expect(cards[1].getAttribute("title")).toBe("Plain Driver");

      expect(cards[2].querySelector(".rdl-name")!.textContent!.trim()).toBe(
        "Twin",
      );
      expect(cards[2].querySelector(".rdl-nick")!.textContent!.trim()).toBe("");
      expect(cards[2].getAttribute("title")).toBe("Twin");
    });

    it("removes a driver with the lane's close button", () => {
      render({ selectedParticipants: [ann, bob] });
      all(fixture, ".rdl-lane .rdl-x")[0].click();
      fixture.detectChanges();
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(ann, true);
      expect(all(fixture, ".rdl-lane").length).toBe(1);
      expect(all(fixture, ".rdl-pool .rdl-drv").length).toBe(1);
    });

    it("opens the driver to edit from a lane, without removing them", () => {
      const editParticipant = jasmine.createSpy("editParticipant");
      render({ selectedParticipants: [ann, bob], editParticipant });
      all(fixture, ".rdl-lane .rdl-edit-p")[1].click();
      expect(editParticipant).toHaveBeenCalledWith(bob);
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
    });

    it("opens the driver to edit from a tile, without adding them", () => {
      const editParticipant = jasmine.createSpy("editParticipant");
      render({ unselectedParticipants: [ann, bob], editParticipant });
      all(fixture, ".rdl-pool .rdl-drv .rdl-edit-p")[0].click();
      expect(editParticipant).toHaveBeenCalledWith(ann);
      expect(host.toggleParticipantSelection).not.toHaveBeenCalled();
    });

    it("says everyone is racing when the list is empty", () => {
      render({ selectedParticipants: [ann] });
      expect(
        fixture.nativeElement.querySelector(".rdl-empty-note").textContent,
      ).toContain("RDL_EVERYONE_RACING");
    });

    it("filters the list by the search", () => {
      render({ unselectedParticipants: [ann, bob, cat] });
      component.search = "com";
      fixture.detectChanges();
      const pool = all(fixture, ".rdl-pool .rdl-drv");
      expect(pool.length).toBe(1);
      expect(pool[0].textContent).toContain("Cat");
    });

    it("places find a driver on the left and labels on the right", () => {
      render({
        driverLabels: [{ entity_id: "l1", name: "Pro", color: "#f00" }],
      });
      const row = fixture.nativeElement.querySelector(".rdl-filter-row");
      expect(row).not.toBeNull();
      const children = Array.from(row.children) as HTMLElement[];
      expect(children.length).toBe(2);
      expect(children[0].id).toBe("rdl-driver-search");
      expect(children[1].tagName.toLowerCase()).toBe("app-rdl-label-filter");
    });

    it("shows the car button only when car picking is on", () => {
      render({ selectedParticipants: [ann] });
      expect(fixture.nativeElement.querySelector(".rdl-car")).toBeNull();

      render({
        selectedParticipants: [ann, bob],
        showCarPick: () => true,
        carSummary: (p: any) => (p === ann ? "Ferrari" : ""),
      });
      const cars = all(fixture, ".rdl-car");
      expect(cars[0].textContent).toContain("Ferrari");
      expect(cars[0].getAttribute("aria-label")).toBeNull();
      expect(cars[1].classList).toContain("none");
      expect(cars[1].textContent?.trim()).toBe("directions_car");
      expect(cars[1].getAttribute("aria-label")).toBe("RDL_PICK_CAR");
      expect(cars[1].getAttribute("title")).toBe("RDS_CAR_PICK_TOOLTIP");
      cars[0].click();
      expect(host.openCarPick).toHaveBeenCalledWith(ann, jasmine.any(Event));
    });

    it("wires lane drag and drop to the page", () => {
      render({ selectedParticipants: [ann, bob] });
      const lanes = all(fixture, ".rdl-lane");
      const start = new DragEvent("dragstart", {
        dataTransfer: new DataTransfer(),
      });
      lanes[0].dispatchEvent(start);
      const over = new DragEvent("dragover", { cancelable: true });
      lanes[1].dispatchEvent(over);
      fixture.detectChanges();
      expect(lanes[1].classList).toContain("rdl-drop-over");
      lanes[1].dispatchEvent(new DragEvent("drop", { cancelable: true }));
      expect(host.swapParticipants).toHaveBeenCalledWith(0, 1);
    });

    it("adds a driver dragged from the list onto a lane", () => {
      render({ selectedParticipants: [ann], unselectedParticipants: [bob] });
      fixture.nativeElement
        .querySelector(".rdl-pool .rdl-drv")
        .dispatchEvent(
          new DragEvent("dragstart", { dataTransfer: new DataTransfer() }),
        );
      all(fixture, ".rdl-lane")[0].dispatchEvent(
        new DragEvent("drop", { cancelable: true }),
      );
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(bob, false);
      expect(host.moveParticipant).toHaveBeenCalledWith(1, 0);
    });

    it("removes a driver whose lane is dragged onto the list", () => {
      render({ selectedParticipants: [ann] });
      all(fixture, ".rdl-lane")[0].dispatchEvent(
        new DragEvent("dragstart", { dataTransfer: new DataTransfer() }),
      );
      const pool = fixture.nativeElement.querySelector(".rdl-pool");
      pool.dispatchEvent(new DragEvent("dragover", { cancelable: true }));
      fixture.detectChanges();
      expect(pool.classList).toContain("rdl-list-drop");
      pool.dispatchEvent(new DragEvent("drop", { cancelable: true }));
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(ann, true);
    });

    it("renders driver labels as a third row with names when they fit in lanes and pool", async () => {
      const labelA = { entity_id: "l1", name: "Pro", color: "#ef4444" };
      const labelB = { entity_id: "l2", name: "Club", color: "#22c55e" };
      const laneDrv = { ...ann, labelIds: ["l1"] };
      const poolDrv = { ...bob, labelIds: ["l2"] };

      render({
        selectedParticipants: [laneDrv],
        unselectedParticipants: [poolDrv],
        allDrivers: [laneDrv, poolDrv],
        driverLabels: [labelA, labelB],
      });

      const laneChips = fixture.nativeElement.querySelectorAll(
        ".rdl-lane-who .driver-labels-chips .driver-label-chip",
      );
      expect(laneChips.length).toBe(1);
      expect(laneChips[0].textContent?.trim()).toBe("Pro");
      expect(laneChips[0].classList).not.toContain("driver-label-dot");

      const panel = fixture.nativeElement.querySelector(
        "#rdl-step-drivers",
      ) as HTMLElement;
      panel.style.height = "700px";
      fixture.detectChanges();

      const laneEl = fixture.nativeElement.querySelector(
        ".rdl-lane",
      ) as HTMLElement;
      const laneBox = laneEl.getBoundingClientRect();
      const chipBox = laneChips[0].getBoundingClientRect();
      expect(chipBox.bottom).toBeLessThanOrEqual(laneBox.bottom - 9);

      // Verify labels stay inside lane framing and adjacent rows never overlap when scrolling.
      const fourteen = Array.from({ length: 14 }, (_, i) => ({
        ...driver(`d${i}`, `Driver ${i}`, `Nick ${i}`),
        labelIds: i === 0 || i >= 11 ? ["l1"] : [],
      }));
      host.selectedParticipants = fourteen;
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();

      const scrolledLanes = all(fixture, ".rdl-lane");
      const lastLane = scrolledLanes[13];
      const prevLane = scrolledLanes[12];
      const lastChip = lastLane.querySelector(
        ".driver-label-chip",
      ) as HTMLElement;
      expect(lastChip.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        lastLane.getBoundingClientRect().bottom - 9,
      );
      expect(
        scrolledLanes[1].getBoundingClientRect().top,
      ).toBeGreaterThanOrEqual(
        scrolledLanes[0].getBoundingClientRect().bottom + 4,
      );
      expect(lastLane.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        prevLane.getBoundingClientRect().bottom + 4,
      );

      // Verify 1-column overflowed scrolling also keeps labeled rows non-overlapping.
      const listEl = fixture.nativeElement.querySelector(
        "#rdl-racing-list",
      ) as HTMLElement;
      listEl.style.width = "220px";
      host.selectedParticipants = Array.from({ length: 14 }, (_, i) => ({
        ...driver(`w${i}`, `Driver ${i}`, `Long Driver Nickname ${i}`),
        labelIds: i === 0 || i >= 11 ? ["l1"] : [],
      }));
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();

      expect(fixture.componentInstance.columns()).toBe(1);
      const oneColLanes = all(fixture, ".rdl-lane");
      for (let i = 1; i < oneColLanes.length; i++) {
        expect(
          oneColLanes[i].getBoundingClientRect().top,
        ).toBeGreaterThanOrEqual(
          oneColLanes[i - 1].getBoundingClientRect().bottom + 4,
        );
      }

      const poolChips = fixture.nativeElement.querySelectorAll(
        ".rdl-pool .rdl-drv .driver-labels-chips .driver-label-chip",
      );
      expect(poolChips.length).toBe(1);
      expect(poolChips[0].textContent?.trim()).toBe("Club");
      expect(poolChips[0].classList).not.toContain("driver-label-dot");
    });

    it("abbreviates labels to dots when more than two labels are assigned", () => {
      const labels = [
        { entity_id: "l1", name: "Pro", color: "#ef4444" },
        { entity_id: "l2", name: "Club", color: "#22c55e" },
        { entity_id: "l3", name: "VIP", color: "#3b82f6" },
      ];
      const poolDrv = { ...bob, labelIds: ["l1", "l2", "l3"] };

      render({
        selectedParticipants: [],
        unselectedParticipants: [poolDrv],
        allDrivers: [poolDrv],
        driverLabels: labels,
      });

      const chipsContainer = fixture.nativeElement.querySelector(
        ".rdl-pool .rdl-drv .driver-labels-chips",
      );
      expect(chipsContainer?.classList).toContain("dots-mode");
      const dots = chipsContainer.querySelectorAll(".driver-label-dot");
      expect(dots.length).toBe(3);
      expect(dots[0].getAttribute("title")).toBe("Pro");
      expect(dots[2].getAttribute("title")).toBe("VIP");
    });
  });

  describe("step 3: race", () => {
    it("offers Edit only when a race is picked", () => {
      render();
      expect(fixture.nativeElement.querySelector(".rdl-edit-link")).toBeNull();
      render({ selectedRace: { entity_id: "r", name: "Sprint" } });
      fixture.nativeElement.querySelector(".rdl-edit-link").click();
      expect(host.editSelectedRace).toHaveBeenCalled();
    });

    it("includes the race picker, race facts, and Start / Demo below in column 3 without a season details column", () => {
      render({ unselectedParticipants: [ann, bob] });
      const stepsEl = fixture.nativeElement.querySelector(
        ".rdl-steps",
      ) as HTMLElement;
      stepsEl.style.width = "1360px";
      stepsEl.style.height = "680px";
      fixture.detectChanges();

      const avail = fixture.nativeElement.querySelector(
        "#rdl-step-available",
      ) as HTMLElement;
      const racing = fixture.nativeElement.querySelector(
        "#rdl-step-drivers",
      ) as HTMLElement;
      const racePanel = fixture.nativeElement.querySelector(
        "#rdl-step-race",
      ) as HTMLElement;
      const start = fixture.nativeElement.querySelector(
        "#race-controls",
      ) as HTMLElement;
      const ready = fixture.nativeElement.querySelector(
        "#rdl-step-ready",
      ) as HTMLElement;

      expect(avail.querySelector(".rdl-step")!.textContent!.trim()).toBe("1");
      expect(racing.querySelector(".rdl-step")!.textContent!.trim()).toBe("2");
      expect(racePanel.querySelector(".rdl-step")!.textContent!.trim()).toBe(
        "3",
      );
      expect(ready.querySelector(".rdl-step")!.textContent!.trim()).toBe("4");

      expect(racePanel.querySelector("app-rdl-race-picker")).not.toBeNull();
      expect(racePanel.textContent).toContain("RDL_WHAT_HAPPENS");
      expect(
        racePanel.querySelector("app-rdl-race-facts")!.textContent,
      ).toContain("RDL_PICK_A_RACE");
      expect(racePanel.nextElementSibling).toBe(start);
      expect(start.querySelector("#start-race-btn")).not.toBeNull();

      // 4 columns left-to-right; columns 1, 2, and 4 reach the bottom edge.
      const availBox = avail.getBoundingClientRect();
      const racingBox = racing.getBoundingClientRect();
      const raceBox = racePanel.getBoundingClientRect();
      const readyBox = ready.getBoundingClientRect();
      expect(racingBox.left).toBeGreaterThan(availBox.right);
      expect(raceBox.left).toBeGreaterThan(racingBox.right);
      expect(readyBox.left).toBeGreaterThan(raceBox.right);
      expect(availBox.bottom).toBeCloseTo(readyBox.bottom, 1);
      expect(racingBox.bottom).toBeCloseTo(readyBox.bottom, 1);
    });

    it("renders all 4 quick-start races and all 8 race facts without vertical overflow at 760px height", () => {
      render({
        selectedParticipants: [ann, bob, cat],
        quickStartRaces: [
          { entity_id: "r1", name: "Sprint 20" },
          { entity_id: "r2", name: "Enduro 50" },
          { entity_id: "r3", name: "Qualifier" },
          { entity_id: "r4", name: "Practice" },
        ],
        selectedRace: {
          entity_id: "r1",
          name: "Sprint 20",
          track_entity_id: "t1",
          heat_scoring: { finish_method: "Lap" },
          fuel_options: { enabled: true },
          auto_start_warmup_time: 5,
        },
        selectedSeason: {
          entity_id: "s1",
          name: "Sample Season",
          drops: 1,
          races: [{}, {}],
        },
        tracks: [{ entity_id: "t1", lanes: [{}, {}, {}, {}] }],
        heatCount: 4,
        getHeatRotationTypeDisplay: () => "Round Robin",
        getHeatRankingDisplay: () => "Total Laps",
        getFinishValueDisplay: () => "20",
      });
      const hostEl = fixture.nativeElement as HTMLElement;
      hostEl.style.width = "1360px";
      hostEl.style.height = "760px";
      fixture.detectChanges();

      const cards = all(fixture, "#rdl-step-race .rdl-fmt");
      expect(cards.length).toBe(4);
      cards.forEach((card) => {
        expect(card.offsetHeight).toBeGreaterThan(0);
      });

      const factsHost = fixture.nativeElement.querySelector(
        "#rdl-step-race app-rdl-race-facts",
      ) as HTMLElement;
      expect(factsHost.querySelectorAll("li").length).toBe(8);
      expect(factsHost.scrollHeight).toBeLessThanOrEqual(
        factsHost.clientHeight,
      );
    });
  });

  describe("step 4: ready checklist and standings", () => {
    const states = () =>
      all(fixture, ".rdl-check li").map((li) => ({
        state: li.querySelector(".material-icons")!.className,
        text: li.textContent!.trim(),
      }));

    it("flags missing drivers and race", () => {
      render();
      const items = states();
      expect(items.length).toBe(3);
      expect(items[0].state).toContain("bad");
      expect(items[0].text).toContain("RDL_CHECK_NO_DRIVERS");
      expect(items[0].text).toContain("cancel");
      expect(items[1].state).toContain("bad");
      expect(items[1].text).toContain("RDL_PICK_A_RACE");
      expect(items[2].state).toContain("warn");
      expect(items[2].text).toContain("RDL_CHECK_NO_SEASON");
      expect(items[2].text).toContain("error");
    });

    it("shows the picked season", () => {
      render({ selectedSeason: { entity_id: "s", name: "Winter" } });
      const season = states().find((i) => i.text.includes("SEASON"))!;
      expect(season.state).toContain("ok");
      expect(season.text).toContain("RDL_CHECK_SEASON name=Winter");
    });

    it("shows a picked event, its race count and the driver limit", () => {
      render({
        selectedParticipants: [ann, bob, cat],
        isEventMode: true,
        selectedEvent: {
          name: "Club",
          races: [{ raceId: "r1" }, { raceId: "r2" }],
        },
        getEventDriverLimitWarning: () => "only 2 in the final",
      });
      const items = states();
      expect(items[1].state).toContain("ok");
      expect(items[1].text).toContain("RDL_CHECK_EVENT count=2 name=Club");
      expect(items[2].state).toContain("warn");
      expect(items[2].text).toContain("only 2 in the final");
    });

    it("flags an event without races", () => {
      render({
        isEventMode: true,
        selectedEvent: { name: "Empty", races: [] },
      });
      expect(states()[1].state).toContain("bad");
    });

    it("ticks drivers, race and track when ready", () => {
      render({
        selectedParticipants: [ann, bob],
        selectedRace: { entity_id: "r", name: "Sprint", track_entity_id: "t" },
        tracks: [{ entity_id: "t", name: "Oval", lanes: [{}, {}, {}] }],
      });
      const items = states();
      expect(items.map((i) => i.state.includes("ok"))).toEqual([
        true,
        true,
        true,
        false,
      ]);
      expect(items[0].text).toContain("RDL_CHECK_DRIVERS count=2");
      expect(items[1].text).toContain("RDL_CHECK_RACE name=Sprint");
      expect(items[2].text).toContain("RDL_CHECK_TRACK lanes=3 name=Oval");
      expect(items[0].text).toContain("check_circle");
    });

    it("warns about drivers without a car", () => {
      render({
        selectedParticipants: [ann, bob, cat],
        showCarPick: () => true,
        carSummary: (p: any) => (p === ann ? "Ferrari" : ""),
      });
      const last = states().pop()!;
      expect(last.state).toContain("warn");
      expect(last.text).toContain("RDL_CHECK_CARS_MISSING count=2");
      expect(last.text).toContain("error");
    });

    it("ticks cars when everyone has one", () => {
      render({
        selectedParticipants: [ann],
        showCarPick: () => true,
        carSummary: () => "Ferrari",
      });
      expect(states().pop()!.text).toContain("RDL_CHECK_CARS_ALL");
    });

    it("skips the car line with no drivers", () => {
      render({ showCarPick: () => true });
      expect(component.checklist().length).toBe(3);
    });

    it("has the checklist, statistics title, and standings inside step 4", () => {
      render();
      const readyPanel = fixture.nativeElement.querySelector("#rdl-step-ready");
      const label = readyPanel.querySelector("#rdl-statistics-label");
      expect(readyPanel.querySelector(".rdl-check")).not.toBeNull();
      expect(label).not.toBeNull();
      expect(label.classList).toContain("rdl-label");
      expect(label.textContent.trim()).toBe("RDL_STATISTICS");
      expect(label.nextElementSibling).toBe(
        readyPanel.querySelector("app-rdl-standings"),
      );
      expect(readyPanel.querySelector("app-rdl-standings")).not.toBeNull();
      expect(
        fixture.nativeElement.querySelector("#rdl-tab-projections"),
      ).not.toBeNull();
    });

    it("shows pre-race projections when the Projections tab is selected", () => {
      localStorage.removeItem("rcai.raceday.rankTab");
      render({
        selectedParticipants: [ann, bob],
        selectedRace: { entity_id: "r1", name: "Sprint" },
        setPreRaceProjectionsActive: jasmine.createSpy(
          "setPreRaceProjectionsActive",
        ),
        preRacePrediction: {
          heat_index: 0,
          completed_laps: 0,
          win_probabilities: { a: 0.65, b: 0.35 },
          podium_probabilities: { a: 1.0, b: 1.0 },
          projected_standings: [
            {
              driver_id: "a",
              driver_name: "Ann",
              projected_rank: 1,
              projected_laps: 20,
              projected_time_seconds: 80.5,
              win_probability: 0.65,
              podium_probability: 1.0,
              historical_laps: 30,
              total_simulations: 1000,
            },
            {
              driver_id: "b",
              driver_name: "Bob",
              projected_rank: 2,
              projected_laps: 20,
              projected_time_seconds: 85.0,
              win_probability: 0.35,
              podium_probability: 1.0,
              historical_laps: 30,
              total_simulations: 1000,
            },
          ],
          heat_forecasts: [],
        },
      });

      fixture.nativeElement.querySelector("#rdl-tab-projections").click();
      fixture.detectChanges();

      expect(host.setPreRaceProjectionsActive).toHaveBeenCalledWith(true);
      const summary = fixture.nativeElement.querySelector(
        "app-projection-summary",
      );
      expect(summary).not.toBeNull();
      expect(summary.textContent).toContain("Ann");
      expect(summary.textContent).toContain("65%");
      localStorage.removeItem("rcai.raceday.rankTab");
    });

    it("expands driver cards to avoid truncating names unless wider than a full row", () => {
      render({
        unselectedParticipants: [
          driver("d1", "Fernando Alonso", "El Nano"),
          driver("d2", "Lightning McQueen", "Lightning"),
          driver("d3", "Michael Schumacher", "Schumi"),
          driver(
            "d4",
            "This is an extraordinarily long driver name that definitely will not fit on an entire row by itself without truncation",
            "This is an extraordinarily long driver nickname that also exceeds one full row width",
          ),
        ],
      });

      const availPanel = fixture.nativeElement.querySelector(
        "#rdl-step-available",
      ) as HTMLElement;
      availPanel.style.width = "520px";
      fixture.detectChanges();

      const pool = fixture.nativeElement.querySelector(
        ".rdl-pool",
      ) as HTMLElement;
      const poolWidth = pool.clientWidth;
      const cards = all(fixture, ".rdl-pool .rdl-drv");
      expect(cards.length).toBe(4);

      for (let i = 0; i < 3; i++) {
        const card = cards[i];
        const name = card.querySelector(".rdl-name") as HTMLElement;
        const nick = card.querySelector(".rdl-nick") as HTMLElement;
        const plus = card.querySelector(".rdl-plus") as HTMLElement;
        expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth + 1);
        expect(nick.scrollWidth).toBeLessThanOrEqual(nick.clientWidth + 1);
        expect(plus.getBoundingClientRect().right).toBeLessThanOrEqual(
          card.getBoundingClientRect().right + 0.5,
        );
      }

      // First row should hold fewer than 3 cards since the medium names need extra room.
      expect(cards[0].getBoundingClientRect().top).toBe(
        cards[1].getBoundingClientRect().top,
      );
      expect(cards[2].getBoundingClientRect().top).toBeGreaterThan(
        cards[0].getBoundingClientRect().bottom,
      );

      // The ultra-long driver takes a full row by itself before truncating.
      const longCard = cards[3];
      const longRect = longCard.getBoundingClientRect();
      const longPlus = longCard.querySelector(".rdl-plus") as HTMLElement;
      const longName = longCard.querySelector(".rdl-name") as HTMLElement;
      expect(longRect.top).toBeGreaterThan(
        cards[2].getBoundingClientRect().bottom,
      );
      expect(longRect.width).toBeCloseTo(poolWidth, 1);
      expect(longName.scrollWidth).toBeGreaterThan(longName.clientWidth);
      expect(longPlus.getBoundingClientRect().right).toBeLessThanOrEqual(
        longRect.right + 0.5,
      );
    });
  });
});
