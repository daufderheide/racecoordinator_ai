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
    getOverallRankingDisplay: () => "",
    getLayoutDisplay: () => "",
    formatEnumDisplay: () => "",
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

  /** Gives the racing list a fixed window and lets it settle. */
  async function sizeRacing(width: number, height: number) {
    const panel = fixture.nativeElement.querySelector(
      "#rdl-step-drivers",
    ) as HTMLElement;
    panel.style.width = `${width}px`;
    panel.style.height = `${height}px`;
    panel.style.boxSizing = "border-box";
    for (let i = 0; i < 3; i++) {
      component.fitColumns();
      fixture.detectChanges();
      await Promise.resolve();
    }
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
      ).toContain("RDL_DRIVER_COUNT count=4");

      host.selectedParticipants = [ann];
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector("#rdl-step-drivers .rdl-sub")
          .textContent,
      ).toContain("RDL_DRIVER_COUNT_ONE count=1");
    });

    it("centers a larger prompt in the racing list when nobody is racing yet", () => {
      render();
      const hostEl = fixture.nativeElement as HTMLElement;
      hostEl.style.width = "1360px";
      hostEl.style.height = "680px";
      fixture.detectChanges();

      expect(all(fixture, ".rdl-lanes .rdl-lane").length).toBe(0);
      const list = fixture.nativeElement.querySelector(
        "#rdl-racing-list",
      ) as HTMLElement;
      const fit = fixture.nativeElement.querySelector(
        ".rdl-lanes-fit",
      ) as HTMLElement;
      const msg = fixture.nativeElement.querySelector(
        "#rdl-no-drivers",
      ) as HTMLElement;

      expect(list.classList).toContain("empty");
      expect(msg.textContent).toContain("RDL_CHECK_NO_DRIVERS");
      expect(parseFloat(getComputedStyle(msg).fontSize)).toBeGreaterThanOrEqual(
        18,
      );

      const fitBox = fit.getBoundingClientRect();
      const msgBox = msg.getBoundingClientRect();
      expect((msgBox.left + msgBox.right) / 2).toBeCloseTo(
        (fitBox.left + fitBox.right) / 2,
        0,
      );
      expect((msgBox.top + msgBox.bottom) / 2).toBeCloseTo(
        (fitBox.top + fitBox.bottom) / 2,
        0,
      );
    });

    const many = (n: number, name = "D") =>
      Array.from({ length: n }, (_, i) => driver(`d${i}`, `${name}${i}`));

    it("always lays out selected drivers in a single column in seed order regardless of width or height", async () => {
      render({ selectedParticipants: many(8) });
      for (const [w, h] of [
        [520, 480],
        [520, 220],
        [800, 260],
      ]) {
        await sizeRacing(w, h);
        const list = fixture.nativeElement.querySelector(
          "#rdl-racing-list",
        ) as HTMLElement;
        expect(list.classList).not.toContain("two");
        const box = all(fixture, ".rdl-lane").map((r) =>
          r.getBoundingClientRect(),
        );
        for (let i = 1; i < box.length; i++) {
          expect(box[i].left).toBe(box[0].left);
          expect(box[i].top).toBeGreaterThan(box[i - 1].top);
        }
      }
    });

    it("keeps single-column layout stable across driver count, labels, long names, and repeated fit checks", async () => {
      const labelA = { entity_id: "l1", name: "Pro Class", color: "#ef4444" };
      const labelB = {
        entity_id: "l2",
        name: "Club Member",
        color: "#22c55e",
      };
      const makeLabeled = (n: number) =>
        Array.from({ length: n }, (_, i) => ({
          ...driver(`c${i}`, `Very Long Driver Name ${i}`),
          labelIds: ["l1", "l2"],
        }));

      render({
        selectedParticipants: makeLabeled(2),
        allDrivers: makeLabeled(15),
        driverLabels: [labelA, labelB],
      });

      await sizeRacing(800, 460);
      for (const count of [2, 11, 12, 13]) {
        host.selectedParticipants = makeLabeled(count);
        fixture.detectChanges();
        await Promise.resolve();
        fixture.detectChanges();
        const rects = all(fixture, ".rdl-lane").map((r) =>
          r.getBoundingClientRect(),
        );
        expect(rects.length).toBe(count);
        for (let i = 1; i < rects.length; i++) {
          expect(rects[i].left).toBe(rects[0].left);
          expect(rects[i].top).toBeGreaterThanOrEqual(rects[i - 1].bottom);
        }
      }
    });

    it("does not schedule fit checks on idle ngAfterViewChecked calls", async () => {
      render({ selectedParticipants: [ann, bob] });
      await Promise.resolve();
      fixture.detectChanges();
      await Promise.resolve();
      const fitSpy = spyOn(component, "fitColumns").and.callThrough();

      // Idle check with unchanged layout key and container dimensions.
      fixture.detectChanges();
      await Promise.resolve();
      expect(fitSpy).not.toHaveBeenCalled();
    });

    it("reserves double-digit heat width even when all heats are single digits", async () => {
      const origTranslate = translations.translate;
      translations.translate = (
        key: string,
        params?: Record<string, unknown>,
      ) => {
        if (key === "RDL_FIRST_HEAT") return `Heat ${params?.["heat"]}`;
        return origTranslate(key, params);
      };
      try {
        const drivers = Array.from({ length: 12 }, (_, i) =>
          driver(`dd${i}`, `Driver ${21 + i}`),
        );
        const singleDigitHeats: Record<number, { heat: number; lane: number }> =
          {};
        for (let i = 1; i <= 12; i++) {
          singleDigitHeats[i] = {
            heat: i <= 4 ? 1 : 13 - i,
            lane: ((i - 1) % 4) + 1,
          };
        }

        render({
          selectedParticipants: drivers,
          firstHeats: singleDigitHeats,
        });
        await sizeRacing(640, 240);
        const widthBeforeTen = component.firstHeatWidth();
        expect(widthBeforeTen).toBeGreaterThan(0);

        // Adding a 13th driver that introduces Heat 10 must not widen firstHeatWidth.
        host.selectedParticipants = [...drivers, driver("dd12", "Driver 33")];
        host.firstHeats = {
          ...singleDigitHeats,
          5: { heat: 10, lane: 1 },
          13: { heat: 2, lane: 1 },
        };
        fixture.detectChanges();
        await Promise.resolve();
        fixture.detectChanges();
        expect(component.firstHeatWidth()).toBe(widthBeforeTen);
      } finally {
        translations.translate = origTranslate;
      }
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

    it("aligns car icons and lane badges across rows", async () => {
      const origTranslate = translations.translate;
      translations.translate = (
        key: string,
        params?: Record<string, unknown>,
      ) => {
        if (key === "RDL_FIRST_HEAT") return `Heat ${params?.["heat"]}`;
        return origTranslate(key, params);
      };
      const style = document.createElement("style");
      style.textContent =
        ".material-icons { width: 17px !important; max-width: 17px !important; overflow: hidden !important; display: inline-block !important; }";
      document.head.appendChild(style);
      try {
        render({
          selectedRace: { entity_id: "r", name: "R", track_entity_id: "t" },
          tracks: [
            {
              entity_id: "t",
              name: "Oval",
              lanes: Array(12).fill({ background_color: "#2563eb" }),
            },
          ],
          showCarPick: () => true,
          selectedParticipants: many(6),
          firstHeats: {
            1: { heat: 1, lane: 1 },
            2: { heat: 10, lane: 1 },
            3: { heat: 2, lane: 12 },
            // Seed 4 intentionally has no firstHeat entry to verify spacer alignment
            5: { heat: 3, lane: 4 },
            6: { heat: 12, lane: 10 },
          },
        });

        await sizeRacing(560, 480);
        const carsOneCol = all(fixture, ".rdl-car").map((c) =>
          c.getBoundingClientRect(),
        );
        const baseLeft = Math.round(carsOneCol[0].left);
        for (const rect of carsOneCol) {
          expect(Math.round(rect.left)).toBe(baseLeft);
        }
        const badgesOneCol = all(fixture, ".rdl-first-lane").map((b) =>
          b.getBoundingClientRect(),
        );
        for (const rect of badgesOneCol) {
          expect(Math.round(rect.left)).toBe(Math.round(badgesOneCol[0].left));
          expect(Math.round(rect.width)).toBe(
            Math.round(badgesOneCol[0].width),
          );
        }
      } finally {
        translations.translate = origTranslate;
        style.remove();
      }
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

    it("centers a larger prompt in the available list when everyone is racing", () => {
      render({ selectedParticipants: [ann] });
      const hostEl = fixture.nativeElement as HTMLElement;
      hostEl.style.width = "1360px";
      hostEl.style.height = "680px";
      fixture.detectChanges();

      expect(all(fixture, ".rdl-pool .rdl-drv").length).toBe(0);
      const pool = fixture.nativeElement.querySelector(
        "#rdl-driver-pool",
      ) as HTMLElement;
      const msg = fixture.nativeElement.querySelector(
        "#rdl-everyone-racing",
      ) as HTMLElement;

      expect(pool.classList).toContain("empty");
      expect(msg.textContent).toContain("RDL_EVERYONE_RACING");
      expect(parseFloat(getComputedStyle(msg).fontSize)).toBeGreaterThanOrEqual(
        18,
      );
      expect(getComputedStyle(msg).fontWeight).toBe("500");
      expect(getComputedStyle(msg).textAlign).toBe("center");

      const poolBox = pool.getBoundingClientRect();
      const msgBox = msg.getBoundingClientRect();
      expect((msgBox.left + msgBox.right) / 2).toBeCloseTo(
        (poolBox.left + poolBox.right) / 2,
        0,
      );
      expect((msgBox.top + msgBox.bottom) / 2).toBeCloseTo(
        (poolBox.top + poolBox.bottom) / 2,
        0,
      );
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
      const cam = driver("d3", "Cam");
      render({ selectedParticipants: [ann, bob, cam] });
      const lanes = all(fixture, ".rdl-lane");
      const rect = lanes[2].getBoundingClientRect();
      const start = new DragEvent("dragstart", {
        dataTransfer: new DataTransfer(),
      });
      lanes[0].dispatchEvent(start);
      const over = new DragEvent("dragover", {
        clientX: rect.left + 5,
        clientY: rect.top + 2,
        cancelable: true,
      });
      lanes[2].dispatchEvent(over);
      fixture.detectChanges();
      expect(lanes[2].classList).toContain("rdl-drop-before");
      lanes[2].dispatchEvent(
        new DragEvent("drop", {
          clientX: rect.left + 5,
          clientY: rect.top + 2,
          cancelable: true,
        }),
      );
      expect(host.moveParticipant).toHaveBeenCalledWith(0, 1);

      // Alt-drop swaps two lanes
      lanes[0].dispatchEvent(
        new DragEvent("dragstart", { dataTransfer: new DataTransfer() }),
      );
      lanes[2].dispatchEvent(
        new DragEvent("dragover", { altKey: true, cancelable: true }),
      );
      fixture.detectChanges();
      expect(lanes[2].classList).toContain("rdl-drop-over");
      lanes[2].dispatchEvent(
        new DragEvent("drop", { altKey: true, cancelable: true }),
      );
      expect(host.swapParticipants).toHaveBeenCalledWith(0, 2);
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

    it("inserts at the hovered gap instead of jumping to the bottom when dragging between lanes", () => {
      const cam = driver("d3", "Cam");
      const dan = driver("d4", "Dan");
      render({
        selectedParticipants: [ann, bob, cam],
        unselectedParticipants: [dan],
      });
      const panel = fixture.nativeElement.querySelector(
        "#rdl-step-drivers",
      ) as HTMLElement;
      panel.style.height = "500px";
      fixture.detectChanges();

      const lanes = all(fixture, ".rdl-lane");
      const r0 = lanes[0].getBoundingClientRect();
      const r1 = lanes[1].getBoundingClientRect();
      const r2 = lanes[2].getBoundingClientRect();
      const gapY = (r0.bottom + r1.top) / 2;
      const list = fixture.nativeElement.querySelector(
        "#rdl-racing-list",
      ) as HTMLElement;
      const box = fixture.nativeElement.querySelector(
        ".rdl-lanes-fit",
      ) as HTMLElement;

      fixture.nativeElement
        .querySelector(".rdl-pool .rdl-drv")
        .dispatchEvent(
          new DragEvent("dragstart", { dataTransfer: new DataTransfer() }),
        );

      // Leave lane 0 into the gap between lane 0 and lane 1: must stay between 0 and 1
      const leaveToGap = new DragEvent("dragleave", {
        clientX: r0.left + 10,
        clientY: gapY,
        cancelable: true,
        bubbles: true,
      });
      Object.defineProperty(leaveToGap, "relatedTarget", { value: list });
      lanes[0].dispatchEvent(leaveToGap);
      list.dispatchEvent(
        new DragEvent("dragover", {
          clientX: r0.left + 10,
          clientY: gapY,
          cancelable: true,
          bubbles: true,
        }),
      );
      fixture.detectChanges();

      expect(lanes[2].classList).not.toContain("rdl-drop-after");
      expect(
        lanes[0].classList.contains("rdl-drop-after") ||
          lanes[1].classList.contains("rdl-drop-before"),
      ).toBeTrue();

      // Dropping in that gap inserts at index 1 (between Ann and Bob)
      list.dispatchEvent(
        new DragEvent("drop", {
          clientX: r0.left + 10,
          clientY: gapY,
          cancelable: true,
          bubbles: true,
        }),
      );
      expect(host.toggleParticipantSelection).toHaveBeenCalledWith(dan, false);
      expect(host.moveParticipant).toHaveBeenCalledWith(3, 1);

      // Dragging below the last lane in the scroll box targets the bottom
      host.moveParticipant.calls.reset();
      fixture.nativeElement
        .querySelector(".rdl-pool .rdl-drv")
        .dispatchEvent(
          new DragEvent("dragstart", { dataTransfer: new DataTransfer() }),
        );
      box.dispatchEvent(
        new DragEvent("dragover", {
          clientX: r2.left + 10,
          clientY: r2.bottom + 20,
          cancelable: true,
        }),
      );
      fixture.detectChanges();
      expect(lanes[2].classList).toContain("rdl-drop-after");

      // Leaving the scroll box clears the bottom highlight
      box.dispatchEvent(
        new DragEvent("dragleave", {
          clientX: -10,
          clientY: -10,
          cancelable: true,
        }),
      );
      fixture.detectChanges();
      expect(lanes[2].classList).not.toContain("rdl-drop-after");
    });

    it("scrolls the dropped driver into view when dropped at the bottom or top of a scrollable list", async () => {
      const twelve = many(12);
      const newcomer = driver("d12", "Newcomer");
      render({
        selectedParticipants: twelve,
        unselectedParticipants: [newcomer],
        moveParticipant: jasmine
          .createSpy("moveParticipant")
          .and.callFake((from: number, to: number) => {
            const list = [...host.selectedParticipants];
            const [item] = list.splice(from, 1);
            list.splice(to, 0, item);
            host.selectedParticipants = list;
          }),
      });
      await sizeRacing(400, 200);

      const box = fixture.nativeElement.querySelector(
        ".rdl-lanes-fit",
      ) as HTMLElement;
      expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);

      // Scroll to the bottom, then drop a driver from the pool below the last lane
      box.scrollTop = box.scrollHeight - box.clientHeight;
      const lastRect = all(fixture, ".rdl-lane")[11].getBoundingClientRect();
      fixture.nativeElement
        .querySelector(".rdl-pool .rdl-drv")
        .dispatchEvent(
          new DragEvent("dragstart", { dataTransfer: new DataTransfer() }),
        );
      box.dispatchEvent(
        new DragEvent("drop", {
          clientX: lastRect.left + 10,
          clientY: lastRect.bottom + 10,
          cancelable: true,
        }),
      );
      fixture.detectChanges();

      const boxRect = box.getBoundingClientRect();
      const addedBottomRect = all(
        fixture,
        ".rdl-lane",
      )[12].getBoundingClientRect();
      expect(addedBottomRect.bottom).toBeLessThanOrEqual(boxRect.bottom + 1);
      expect(addedBottomRect.top).toBeGreaterThanOrEqual(boxRect.top - 1);

      // Scroll down slightly so lane 0 is clipped at the top, then drop lane 12 to the top
      box.scrollTop = 20;
      const firstLane = all(fixture, ".rdl-lane")[0];
      const firstRect = firstLane.getBoundingClientRect();
      all(fixture, ".rdl-lane")[12].dispatchEvent(
        new DragEvent("dragstart", { dataTransfer: new DataTransfer() }),
      );
      firstLane.dispatchEvent(
        new DragEvent("drop", {
          clientX: firstRect.left + 10,
          clientY: firstRect.top + 2,
          cancelable: true,
        }),
      );
      fixture.detectChanges();

      const updatedBoxRect = box.getBoundingClientRect();
      const movedTopRect = all(fixture, ".rdl-lane")[0].getBoundingClientRect();
      expect(movedTopRect.top).toBeGreaterThanOrEqual(updatedBoxRect.top - 1);
      expect(movedTopRect.bottom).toBeLessThanOrEqual(
        updatedBoxRect.bottom + 1,
      );
    });

    it("offsets the racing scrollbar to the right without overriding app scrollbar styling", () => {
      render({ selectedParticipants: [ann, bob] });
      const box = fixture.nativeElement.querySelector(
        ".rdl-lanes-fit",
      ) as HTMLElement;
      const styles = getComputedStyle(box);
      expect(styles.marginRight).toBe("-10px");
      expect(styles.paddingRight).toBe("10px");
      expect(styles.scrollbarWidth).not.toBe("thin");
    });

    it("offsets the available driver scrollbar to the right without overriding app scrollbar styling", () => {
      render({ unselectedParticipants: [ann, bob] });
      const pool = fixture.nativeElement.querySelector(
        "#rdl-driver-pool",
      ) as HTMLElement;
      const styles = getComputedStyle(pool);
      expect(styles.marginRight).toBe("-10px");
      expect(styles.paddingRight).toBe("10px");
      expect(styles.scrollbarWidth).not.toBe("thin");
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
      panel.style.width = "250px";
      host.selectedParticipants = Array.from({ length: 14 }, (_, i) => ({
        ...driver(`w${i}`, `Driver ${i}`, `Long Driver Nickname ${i}`),
        labelIds: i === 0 || i >= 11 ? ["l1"] : [],
      }));
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();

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

  describe("available drivers", () => {
    it("lines the tiles up in equal columns, whatever the names", () => {
      render({
        unselectedParticipants: [
          driver("d1", "Al", "Al"),
          driver("d2", "Fernando Alonso", "El Nano"),
          driver("d3", "Michael Schumacher", "The Flying Regenmeister"),
          driver("d4", "Bo", "Bo"),
          driver("d5", "Cy", "Cy"),
        ],
      });
      const panel = fixture.nativeElement.querySelector(
        "#rdl-step-available",
      ) as HTMLElement;
      panel.style.width = "470px";
      component.fitColumns();
      fixture.detectChanges();
      const box = all(fixture, ".rdl-drv").map((c) =>
        c.getBoundingClientRect(),
      );
      const lefts = [...new Set(box.map((b) => Math.round(b.left)))];
      expect(lefts.length).toBe(2);
      for (const b of box) expect(b.width).toBeCloseTo(box[0].width, 0);

      // The long name uses a second line and shows completely.
      const name = all(fixture, ".rdl-drv .rdl-name")[2];
      expect(name.offsetHeight).toBeGreaterThan(
        all(fixture, ".rdl-drv .rdl-name")[0].offsetHeight,
      );
      expect(name.scrollHeight).toBeLessThanOrEqual(name.clientHeight + 1);
    });

    it("fills the first half down column 1 and the second half down column 2", () => {
      render({
        unselectedParticipants: [
          driver("d1", "Driver A", "A"),
          driver("d2", "Driver B", "B"),
          driver("d3", "Driver C", "C"),
          driver("d4", "Driver D", "D"),
          driver("d5", "Driver E", "E"),
          driver("d6", "Driver F", "F"),
        ],
      });
      const panel = fixture.nativeElement.querySelector(
        "#rdl-step-available",
      ) as HTMLElement;
      panel.style.width = "470px";
      component.fitColumns();
      fixture.detectChanges();

      const rects = all(fixture, ".rdl-drv").map((el) =>
        el.getBoundingClientRect(),
      );
      // Column 1: A (0), B (1), C (2) top-to-bottom on the left
      expect(Math.round(rects[0].left)).toBe(Math.round(rects[1].left));
      expect(Math.round(rects[1].left)).toBe(Math.round(rects[2].left));
      expect(rects[0].top).toBeLessThan(rects[1].top);
      expect(rects[1].top).toBeLessThan(rects[2].top);

      // Column 2: D (3), E (4), F (5) top-to-bottom on the right
      expect(Math.round(rects[3].left)).toBe(Math.round(rects[4].left));
      expect(Math.round(rects[4].left)).toBe(Math.round(rects[5].left));
      expect(rects[3].left).toBeGreaterThan(rects[0].right);
      expect(rects[3].top).toBeLessThan(rects[4].top);
      expect(rects[4].top).toBeLessThan(rects[5].top);

      // Rows align horizontally: A/D, B/E, C/F
      expect(Math.round(rects[0].top)).toBe(Math.round(rects[3].top));
      expect(Math.round(rects[1].top)).toBe(Math.round(rects[4].top));
      expect(Math.round(rects[2].top)).toBe(Math.round(rects[5].top));
    });
  });

  describe("step 3: the race, the season, Start", () => {
    it("has three columns, with Start / Demo below step 3", () => {
      render({ unselectedParticipants: [ann, bob] });
      const hostEl = fixture.nativeElement as HTMLElement;
      hostEl.style.width = "1360px";
      hostEl.style.height = "680px";
      fixture.detectChanges();
      const rect = (id: string) =>
        fixture.nativeElement.querySelector(id).getBoundingClientRect();
      expect(
        all(fixture, ".rdl-step").map((s) => s.textContent!.trim()),
      ).toEqual(["1", "2", "3"]);
      const [avail, racing, race, start] = [
        "#rdl-step-available",
        "#rdl-step-drivers",
        "#rdl-step-race",
        "#race-controls",
      ].map(rect);
      expect(racing.left).toBeGreaterThan(avail.right);
      // (On a narrow test window step 3 sits below the lists instead.)
      if (window.innerWidth > 1200) {
        expect(race.left).toBeGreaterThan(racing.right);
        expect(start.bottom).toBeCloseTo(avail.bottom, 0);
      }
      expect(start.top).toBeGreaterThanOrEqual(race.bottom);
      expect(start.left).toBeCloseTo(race.left, 0);
      expect(racing.bottom).toBeCloseTo(avail.bottom, 0);
    });

    it("places the season selector to the right of the race selector with edit buttons for both", () => {
      render({
        selectedRace: { entity_id: "r", name: "Sprint" },
        selectedSeason: { entity_id: "s", name: "Winter" },
      });
      const hostEl = fixture.nativeElement as HTMLElement;
      hostEl.style.width = "1360px";
      hostEl.style.height = "680px";
      fixture.detectChanges();

      const panel = fixture.nativeElement.querySelector("#rdl-step-race");
      const raceBox = panel.querySelector("#rdl-race-box");
      const seasonBox = panel.querySelector("#rdl-season-box");
      const raceSelect = raceBox.querySelector(
        "app-custom-select[aria-labelledby='rdl-race-select-label']",
      ) as HTMLElement;
      const seasonSelect = raceBox.querySelector(
        "app-custom-select[aria-labelledby='rdl-season-select-label']",
      ) as HTMLElement;

      expect(raceBox.nextElementSibling).toBe(seasonBox);
      expect(raceBox.querySelector(".rdl-details")).not.toBeNull();
      expect(raceBox.querySelector("app-rdl-season-select")).not.toBeNull();
      expect(seasonBox.querySelector("app-rdl-season-select")).toBeNull();
      const statsLabel = seasonBox.querySelector("#rdl-statistics-label");
      expect(statsLabel).not.toBeNull();
      expect(statsLabel.classList).toContain("rdl-label");
      expect(statsLabel.textContent.trim()).toBe("RDL_STATISTICS");
      expect(statsLabel.nextElementSibling).toBe(
        seasonBox.querySelector("app-rdl-standings"),
      );
      expect(seasonBox.querySelector("app-rdl-standings")).not.toBeNull();

      const raceRect = raceSelect.getBoundingClientRect();
      const seasonRect = seasonSelect.getBoundingClientRect();
      expect(seasonRect.left).toBeGreaterThan(raceRect.right);
      expect(seasonRect.top).toBeCloseTo(raceRect.top, 0);

      raceBox.querySelector("#rdl-edit-race").click();
      expect(host.editSelectedRace).toHaveBeenCalled();
      raceBox.querySelector("#rdl-edit-season").click();
      expect(host.editSelectedSeason).toHaveBeenCalled();
    });

    it("shows pre-race projections when the Projections tab is selected", () => {
      localStorage.removeItem("rc2.raceday.rankTab");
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
      localStorage.removeItem("rc2.raceday.rankTab");
    });

    it("has no notes when nothing deserves a look", () => {
      render({ selectedParticipants: [ann] });
      expect(component.notes()).toEqual([]);
      render({ showCarPick: () => true });
      expect(component.notes()).toEqual([]);
      render({
        showCarPick: () => true,
        carSummary: () => "Porsche",
        selectedParticipants: [ann],
      });
      expect(component.notes()).toEqual([]);
    });

    it("does not note drivers without a car above Start", () => {
      render({
        showCarPick: () => true,
        carSummary: (p: any) => (p === ann ? "Porsche" : ""),
        selectedParticipants: [ann, bob, cat],
      });
      expect(component.notes()).toEqual([]);
      expect(all(fixture, ".rdl-finish .rdl-note").length).toBe(0);
    });

    it("notes an event's driver limit, but nothing while a race runs", () => {
      const over = {
        isEventMode: true,
        selectedEvent: { name: "Cup", races: [{ raceId: "r" }] },
        getEventDriverLimitWarning: () => "Only 4 can race",
      };
      render(over);
      expect(component.notes()).toEqual(["Only 4 can race"]);
      render({ ...over, isRaceRunning: true });
      expect(component.notes()).toEqual([]);
    });
  });
});
