import { ActivatedRoute, convertToParamMap, Router } from "@angular/router";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { EditorNavScroll } from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import { IAssetMessage, ITrackModel } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";

import {
  buildRotationNavGroups,
  ROTATION_SETUP_CARD_ID,
  rotationCardId,
  rotationCardSummary,
  RotationEditorCards,
  rotationIndexFromCardId,
  RotationNavSync,
  rotationSetupSummary,
  rotationTitle,
  savedRotationItems,
  upsertSavedAsset,
} from "./custom-rotation-editor-cards.helper";
import { LocalRotation } from "./rotation-export.utils";

describe("custom-rotation-editor-cards.helper", () => {
  const STORAGE_KEY = "custom_rotation_editor_cards";
  let prefix: string;
  let t: TranslationService;

  const rotation = (init: Partial<LocalRotation> = {}) => init as LocalRotation;
  const asset = (init: Record<string, unknown>) =>
    init as unknown as IAssetMessage;

  beforeEach(() => {
    prefix = "";
    t = {
      translate: (k: string, p?: Record<string, unknown>) =>
        `${prefix}${k}${p ? `(${Object.values(p).join("|")})` : ""}`,
    } as unknown as TranslationService;
    localStorage.removeItem(STORAGE_KEY);
  });

  afterEach(() => localStorage.removeItem(STORAGE_KEY));

  describe("card ids", () => {
    it("builds a card id from an index and back", () => {
      expect(rotationCardId(0)).toBe("rotation-card-0");
      expect(rotationCardId(12)).toBe("rotation-card-12");
      expect(rotationIndexFromCardId("rotation-card-12")).toBe(12);
      expect(rotationIndexFromCardId(rotationCardId(3))).toBe(3);
    });

    it("gives -1 for other cards and broken numbers", () => {
      expect(rotationIndexFromCardId(ROTATION_SETUP_CARD_ID)).toBe(-1);
      expect(rotationIndexFromCardId("rotation-card-")).toBe(-1);
      expect(rotationIndexFromCardId("rotation-card- 1")).toBe(-1);
      expect(rotationIndexFromCardId("rotation-card-x")).toBe(-1);
      expect(rotationIndexFromCardId("rotation-card-1.5")).toBe(-1);
      expect(rotationIndexFromCardId("card-1")).toBe(-1);
    });
  });

  it("titles a rotation by its driver count", () => {
    expect(rotationTitle(rotation({ numDrivers: 8 }), t)).toBe(
      "AM_ROT_DRIVERS_COUNT(8)",
    );
    expect(rotationTitle(rotation(), t)).toBe("AM_ROT_DRIVERS_COUNT(0)");
  });

  describe("buildRotationNavGroups", () => {
    it("has only the Setup card and an empty band without rotations", () => {
      expect(buildRotationNavGroups([], t)).toEqual([
        {
          id: "rotation-group-setup",
          labelKey: "AM_ROT_GROUP_SETUP",
          sections: [
            { id: ROTATION_SETUP_CARD_ID, titleKey: "AM_ROT_CARD_SETUP" },
          ],
        },
        {
          id: "rotation-group-rotations",
          labelKey: "AM_LABEL_ROTATIONS",
          sections: [],
        },
      ]);
    });

    it("adds one card per rotation with a literal title", () => {
      const groups = buildRotationNavGroups(
        [rotation({ numDrivers: 4 }), rotation({ numDrivers: 6 })],
        t,
      );
      expect(groups[1].sections).toEqual([
        {
          id: "rotation-card-0",
          titleKey: "AM_LABEL_ROTATIONS",
          title: "AM_ROT_DRIVERS_COUNT(4)",
        },
        {
          id: "rotation-card-1",
          titleKey: "AM_LABEL_ROTATIONS",
          title: "AM_ROT_DRIVERS_COUNT(6)",
        },
      ]);
    });
  });

  describe("rotationSetupSummary", () => {
    it("joins track, lanes and the drag hint", () => {
      expect(
        rotationSetupSummary({ name: "The Heights" } as ITrackModel, 4, t),
      ).toBe("The Heights · AM_ROT_SUM_LANES(4) · AM_ROT_SUM_DRAG_HINT");
    });

    it("leaves out a missing or unnamed track", () => {
      expect(rotationSetupSummary(undefined, 2, t)).toBe(
        "AM_ROT_SUM_LANES(2) · AM_ROT_SUM_DRAG_HINT",
      );
      expect(rotationSetupSummary({ name: "" } as ITrackModel, 2, t)).toBe(
        "AM_ROT_SUM_LANES(2) · AM_ROT_SUM_DRAG_HINT",
      );
    });
  });

  describe("rotationCardSummary", () => {
    it("joins drivers, description, heats and equality", () => {
      const r = rotation({
        numDrivers: 8,
        description: " Club night ",
        heats: [{}, {}, {}] as LocalRotation["heats"],
      });
      expect(rotationCardSummary(r, true, t)).toBe(
        "AM_ROT_DRIVERS_COUNT(8) · Club night · RE_SUM_HEATS(3) · AM_ROT_SUM_LANES_EQUAL",
      );
    });

    it("skips a blank description and counts no heats", () => {
      const r = rotation({ numDrivers: 2, description: "   " });
      expect(rotationCardSummary(r, false, t)).toBe(
        "AM_ROT_DRIVERS_COUNT(2) · RE_SUM_HEATS(0) · AM_ROT_SUM_LANES_UNEQUAL",
      );
    });
  });

  describe("savedRotationItems", () => {
    it("keeps custom rotation sets with an id, sorted by name", () => {
      const items = savedRotationItems([
        asset({
          name: "Zeta",
          type: "custom_rotation",
          model: { entityId: "z" },
        }),
        asset({
          name: "Alpha",
          customRotations: [{}],
          model: { entityId: "a" },
        }),
        asset({ name: "Image", type: "image", model: { entityId: "i" } }),
        asset({ name: "No id", type: "custom_rotation", model: {} }),
        asset({ name: "No model", type: "custom_rotation" }),
        asset({
          name: "Empty",
          type: "image",
          customRotations: [],
          model: { entityId: "e" },
        }),
      ]);
      expect(items).toEqual([
        { id: "a", name: "Alpha" },
        { id: "z", name: "Zeta" },
      ]);
    });

    it("uses an empty name when a set has none", () => {
      expect(
        savedRotationItems([
          asset({ type: "custom_rotation", model: { entityId: "x" } }),
        ]),
      ).toEqual([{ id: "x", name: "" }]);
    });
  });

  describe("upsertSavedAsset", () => {
    it("leaves the list alone for a set without id", () => {
      const assets = [asset({ model: { entityId: "a" } })];
      expect(upsertSavedAsset(assets, asset({ model: {} }))).toBe(assets);
    });

    it("adds a new set as a custom rotation", () => {
      const assets = [asset({ name: "A", model: { entityId: "a" } })];
      const next = upsertSavedAsset(
        assets,
        asset({ name: "B", model: { entityId: "b" } }),
      );
      expect(next.length).toBe(2);
      expect(next[1]).toEqual(
        jasmine.objectContaining({ name: "B", type: "custom_rotation" }),
      );
      expect(assets.length).toBe(1);
    });

    it("replaces a renamed set and keeps its type", () => {
      const assets = [
        asset({ name: "Old", type: "x", model: { entityId: "a" } }),
        asset({ name: "Other", model: { entityId: "o" } }),
      ];
      const next = upsertSavedAsset(
        assets,
        asset({
          name: "New",
          type: "custom_rotation",
          model: { entityId: "a" },
        }),
      );
      expect(next.map((a) => a.name)).toEqual(["Other", "New"]);
    });
  });

  describe("RotationNavSync", () => {
    let nav: EditorCardNav;
    let setGroups: jasmine.Spy;
    let sync: RotationNavSync;

    beforeEach(() => {
      nav = new EditorCardNav({
        groups: buildRotationNavGroups([], t),
        container: ".x",
        storageKey: STORAGE_KEY,
        translation: t,
      });
      setGroups = spyOn(nav, "setGroups").and.callThrough();
      sync = new RotationNavSync(nav, t);
    });

    it("rebuilds the groups on the first sync and not again while unchanged", () => {
      sync.sync([rotation({ numDrivers: 4 })]);
      sync.sync([rotation({ numDrivers: 4 })]);
      expect(setGroups).toHaveBeenCalledTimes(1);
      expect(nav.sectionIds()).toEqual([
        ROTATION_SETUP_CARD_ID,
        "rotation-card-0",
      ]);
    });

    it("rebuilds when a rotation is added or its driver count changes", () => {
      sync.sync([rotation({ numDrivers: 4 })]);
      sync.sync([rotation({ numDrivers: 6 })]);
      sync.sync([rotation({ numDrivers: 6 }), rotation({ numDrivers: 2 })]);
      expect(setGroups).toHaveBeenCalledTimes(3);
      expect(nav.groups[1].items.map((i) => i.label)).toEqual([
        "AM_ROT_DRIVERS_COUNT(6)",
        "AM_ROT_DRIVERS_COUNT(2)",
      ]);
    });

    it("rebuilds when the language changes", () => {
      sync.sync([]);
      prefix = "nl:";
      sync.sync([]);
      expect(setGroups).toHaveBeenCalledTimes(2);
    });
  });

  describe("RotationEditorCards", () => {
    let router: jasmine.SpyObj<Router>;
    let cards: RotationEditorCards;

    beforeEach(() => {
      router = jasmine.createSpyObj<Router>("Router", ["navigate"]);
      const route = {
        snapshot: {
          queryParamMap: convertToParamMap({
            from: "asset-manager",
            returnUrl: "/back",
          }),
        },
      } as unknown as ActivatedRoute;
      cards = new RotationEditorCards(t, router, route);
    });

    it("starts with only the Setup card", () => {
      expect(cards.nav.sectionIds()).toEqual([ROTATION_SETUP_CARD_ID]);
      expect(cards.savedItems).toEqual([]);
      expect(cards.cardId(2)).toBe("rotation-card-2");
    });

    it("returns the menu groups for the rotations", () => {
      const groups = cards.groups([rotation({ numDrivers: 3 })]);
      expect(groups.length).toBe(2);
      expect(groups[1].items).toEqual([
        { id: "rotation-card-0", label: "AM_ROT_DRIVERS_COUNT(3)" },
      ]);
      expect(cards.groups([rotation({ numDrivers: 3 })])).toBe(groups);
    });

    it("forwards the summaries and title", () => {
      const r = rotation({ numDrivers: 5 });
      expect(cards.title(r)).toBe("AM_ROT_DRIVERS_COUNT(5)");
      expect(cards.summary(r, true)).toBe(rotationCardSummary(r, true, t));
      expect(cards.setupSummary(undefined, 3)).toBe(
        rotationSetupSummary(undefined, 3, t),
      );
    });

    it("fills the saved list from the assets and after an upsert", () => {
      cards.setAssets([
        asset({ name: "B", type: "custom_rotation", model: { entityId: "b" } }),
      ]);
      expect(cards.savedItems).toEqual([{ id: "b", name: "B" }]);
      const next = cards.upsert(
        [
          asset({
            name: "B",
            type: "custom_rotation",
            model: { entityId: "b" },
          }),
        ],
        asset({ name: "A", model: { entityId: "a" } }),
      );
      expect(next.length).toBe(2);
      expect(cards.savedItems).toEqual([
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ]);
    });

    it("opens a closed rotation from the menu and scrolls to its card", () => {
      spyOn(EditorNavScroll, "scrollContainerTo");
      const openSection = spyOn(cards.nav, "openSection");
      const rotations = [rotation(), rotation({ isExpanded: false })];
      cards.openFromNav("rotation-card-1", rotations);
      expect(rotations[1].isExpanded).toBeTrue();
      expect(rotations[0].isExpanded).toBeUndefined();
      expect(openSection).toHaveBeenCalledWith("rotation-card-1");
    });

    it("only scrolls for the Setup card or a missing rotation", () => {
      const openSection = spyOn(cards.nav, "openSection");
      const rotations = [rotation()];
      cards.openFromNav(ROTATION_SETUP_CARD_ID, rotations);
      cards.openFromNav("rotation-card-5", rotations);
      expect(rotations[0].isExpanded).toBeUndefined();
      expect(openSection).toHaveBeenCalledTimes(2);
    });

    it("opens and closes a rotation card", () => {
      const r = rotation();
      cards.setExpanded(r, true);
      expect(r.isExpanded).toBeTrue();
      cards.setExpanded(r, false);
      expect(r.isExpanded).toBeFalse();
    });

    it("opens another set, keeping where the editor came from", () => {
      cards.openSet("set-1");
      expect(router.navigate).toHaveBeenCalledWith(
        ["/custom-rotation-editor"],
        {
          queryParams: {
            id: "set-1",
            from: "asset-manager",
            returnUrl: "/back",
          },
        },
      );
    });
  });
});
