import { ActivatedRoute, Router } from "@angular/router";
import { EditorSavedItem } from "@app/components/shared/editor-saved-list/editor-saved-list.component";
import {
  CardNavGroup,
  EditorCardNav,
} from "@app/components/shared/editor-section-nav/editor-card-nav";
import { IAssetMessage, ITrackModel } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";

import { LocalRotation } from "./rotation-export.utils";

/** The card with the track select and the two driver pools. */
export const ROTATION_SETUP_CARD_ID = "rotation-setup-section";
const ROTATION_CARD_PREFIX = "rotation-card-";

/** Element id of the card of the rotation at this index. */
export function rotationCardId(index: number): string {
  return `${ROTATION_CARD_PREFIX}${index}`;
}

/** Index of the rotation whose card has this id, or -1 for any other card. */
export function rotationIndexFromCardId(id: string): number {
  if (!id.startsWith(ROTATION_CARD_PREFIX)) return -1;
  const rest = id.slice(ROTATION_CARD_PREFIX.length);
  return /^\d+$/.test(rest) ? Number(rest) : -1;
}

/** Menu label and card title of a rotation, such as "8 drivers". */
export function rotationTitle(
  rotation: LocalRotation,
  t: TranslationService,
): string {
  return t.translate("AM_ROT_DRIVERS_COUNT", {
    count: rotation.numDrivers ?? 0,
  });
}

/** The menu: "Setup" (track and pools), then one entry per rotation. */
export function buildRotationNavGroups(
  rotations: LocalRotation[],
  t: TranslationService,
): CardNavGroup[] {
  return [
    {
      id: "rotation-group-setup",
      labelKey: "AM_ROT_GROUP_SETUP",
      sections: [{ id: ROTATION_SETUP_CARD_ID, titleKey: "AM_ROT_CARD_SETUP" }],
    },
    {
      id: "rotation-group-rotations",
      labelKey: "AM_LABEL_ROTATIONS",
      sections: rotations.map((r, i) => ({
        id: rotationCardId(i),
        titleKey: "AM_LABEL_ROTATIONS",
        title: rotationTitle(r, t),
      })),
    },
  ];
}

/** "The Heights · 4 lanes · drag drivers from the pool below". */
export function rotationSetupSummary(
  track: ITrackModel | undefined,
  numLanes: number,
  t: TranslationService,
): string {
  return [
    track?.name,
    t.translate("AM_ROT_SUM_LANES", { count: numLanes }),
    t.translate("AM_ROT_SUM_DRAG_HINT"),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** "8 drivers · Club night · 8 heats · lanes equal". */
export function rotationCardSummary(
  rotation: LocalRotation,
  isEqual: boolean,
  t: TranslationService,
): string {
  return [
    rotationTitle(rotation, t),
    (rotation.description || "").trim(),
    t.translate("RE_SUM_HEATS", { count: (rotation.heats || []).length }),
    t.translate(
      isEqual ? "AM_ROT_SUM_LANES_EQUAL" : "AM_ROT_SUM_LANES_UNEQUAL",
    ),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** All custom rotation sets, for the "Saved Rotation Sets" list. */
export function savedRotationItems(assets: IAssetMessage[]): EditorSavedItem[] {
  return assets
    .filter(
      (a) =>
        a.model?.entityId &&
        (a.type === "custom_rotation" || (a.customRotations?.length ?? 0) > 0),
    )
    .map((a) => ({ id: a.model!.entityId!, name: a.name || "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Puts a just-saved set into the list of all assets (new, or renamed). */
export function upsertSavedAsset(
  assets: IAssetMessage[],
  saved: IAssetMessage,
): IAssetMessage[] {
  const id = saved.model?.entityId;
  if (!id) return assets;
  const rest = assets.filter((a) => a.model?.entityId !== id);
  return [...rest, { ...saved, type: saved.type || "custom_rotation" }];
}

/**
 * Keeps the section menu in step with the rotations: rebuilt only when the
 * number of rotations, their driver counts or the language changes.
 */
export class RotationNavSync {
  private signature = "";

  constructor(
    private readonly nav: EditorCardNav,
    private readonly t: TranslationService,
  ) {}

  sync(rotations: LocalRotation[]): void {
    const sig = `${this.t.translate("AM_LABEL_ROTATIONS")}|${rotations
      .map((r) => r.numDrivers ?? 0)
      .join(",")}`;
    if (sig === this.signature) return;
    this.signature = sig;
    this.nav.setGroups(buildRotationNavGroups(rotations, this.t));
  }
}

/**
 * The card layout of the Rotation Editor: the section menu (one entry per rotation),
 * the "Saved Rotation Sets" list and the cards' summary lines.
 */
export class RotationEditorCards {
  readonly nav: EditorCardNav;
  /** All custom rotation sets, for the "Saved Rotation Sets" list. */
  savedItems: EditorSavedItem[] = [];
  readonly cardId = rotationCardId;
  private readonly navSync: RotationNavSync;

  constructor(
    private readonly t: TranslationService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {
    this.nav = new EditorCardNav({
      groups: buildRotationNavGroups([], t),
      container: ".rotation-sections-wrapper",
      storageKey: "custom_rotation_editor_cards",
      translation: t,
    });
    this.navSync = new RotationNavSync(this.nav, t);
  }

  /** The menu's groups, rebuilt when rotations come, go or change driver count. */
  groups(rotations: LocalRotation[]) {
    this.navSync.sync(rotations);
    return this.nav.groups;
  }

  setupSummary(track: ITrackModel | undefined, numLanes: number): string {
    return rotationSetupSummary(track, numLanes, this.t);
  }

  title(rotation: LocalRotation): string {
    return rotationTitle(rotation, this.t);
  }

  summary(rotation: LocalRotation, isEqual: boolean): string {
    return rotationCardSummary(rotation, isEqual, this.t);
  }

  setAssets(assets: IAssetMessage[]): void {
    this.savedItems = savedRotationItems(assets);
  }

  /** Puts a just-saved set into the list of all assets and returns the new list. */
  upsert(assets: IAssetMessage[], saved: IAssetMessage): IAssetMessage[] {
    const next = upsertSavedAsset(assets, saved);
    this.setAssets(next);
    return next;
  }

  /**
   * A menu entry: a closed rotation opens first, so its heats show, then the page scrolls
   * to its card. The caller refreshes the drop-list connections afterwards.
   */
  openFromNav(id: string, rotations: LocalRotation[]): void {
    const rotation = rotations[rotationIndexFromCardId(id)];
    if (rotation) rotation.isExpanded = true;
    this.nav.openSection(id);
  }

  /** A rotation card opened or closed; the caller refreshes the drop-list connections. */
  setExpanded(rotation: LocalRotation, open: boolean): void {
    rotation.isExpanded = open;
  }

  /** Opens another saved set the way the Asset Manager does; unsaved changes are asked about. */
  openSet(id: string): void {
    const q = this.route.snapshot.queryParamMap;
    this.router.navigate(["/custom-rotation-editor"], {
      queryParams: { id, from: q.get("from"), returnUrl: q.get("returnUrl") },
    });
  }
}
