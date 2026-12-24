import { EditorSavedItem } from "@app/components/shared/editor-saved-list/editor-saved-list.component";
import { TranslationService } from "@app/services/translation.service";

import { AssetView, getAssetCountByType } from "./asset-manager.utils";
import { AssetFilterType } from "./asset-manager-storage.helper";

/** The entries of the "Library" list in the left column, one per asset filter. */
export const LIBRARY_FILTERS: { id: AssetFilterType; labelKey: string }[] = [
  { id: "all", labelKey: "AM_LIB_ALL" },
  { id: "image", labelKey: "AM_LIB_IMAGES" },
  { id: "image_set", labelKey: "AM_LIB_IMAGE_SETS" },
  { id: "audio", labelKey: "AM_LIB_SOUNDS" },
  { id: "audio_set", labelKey: "AM_LIB_AUDIO_SETS" },
  { id: "custom_rotation", labelKey: "AM_LIB_CUSTOM_ROTATIONS" },
];

/** The list entry of a filter: "sound" and "audio" are the same entry. */
export function libraryFilterId(filter: AssetFilterType): AssetFilterType {
  return filter === "sound" ? "audio" : filter;
}

/**
 * The "Library" list: each asset type with its count, such as "Images (12)". The list is
 * rebuilt only when a count or the language changes, so the bound array stays the same.
 */
export class AssetLibraryList {
  private cache?: { key: string; items: EditorSavedItem[] };

  constructor(private readonly t: TranslationService) {}

  items(assets: AssetView[]): EditorSavedItem[] {
    const counts = LIBRARY_FILTERS.map((f) =>
      f.id === "all" ? assets.length : getAssetCountByType(assets, f.id),
    );
    const key = `${this.t.translate("AM_LIB_ALL")}|${counts.join(",")}`;
    if (this.cache?.key !== key) {
      this.cache = {
        key,
        items: LIBRARY_FILTERS.map((f, i) => ({
          id: f.id,
          name: `${this.t.translate(f.labelKey)} (${counts[i]})`,
        })),
      };
    }
    return this.cache.items;
  }

  /** The name of a filter, for the band above the asset grid. */
  label(filter: AssetFilterType): string {
    const id = libraryFilterId(filter);
    const entry =
      LIBRARY_FILTERS.find((f) => f.id === id) ?? LIBRARY_FILTERS[0];
    return this.t.translate(entry.labelKey);
  }
}
