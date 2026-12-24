import { TranslationService } from "@app/services/translation.service";

import { AssetView } from "./asset-manager.utils";
import {
  AssetLibraryList,
  LIBRARY_FILTERS,
  libraryFilterId,
} from "./asset-manager-library.helper";

describe("asset-manager-library.helper", () => {
  let prefix: string;
  let t: TranslationService;

  const asset = (type: AssetView["type"], id: string = type): AssetView =>
    ({ id, name: id, type, size: "", url: "" }) as AssetView;

  beforeEach(() => {
    prefix = "";
    t = {
      translate: (k: string) => `${prefix}${k}`,
    } as unknown as TranslationService;
  });

  it("lists the filters in order, starting with all", () => {
    expect(LIBRARY_FILTERS.map((f) => f.id)).toEqual([
      "all",
      "image",
      "image_set",
      "audio",
      "audio_set",
      "custom_rotation",
    ]);
  });

  it("maps sound onto the audio entry and leaves others alone", () => {
    expect(libraryFilterId("sound")).toBe("audio");
    expect(libraryFilterId("audio")).toBe("audio");
    expect(libraryFilterId("image")).toBe("image");
    expect(libraryFilterId("all")).toBe("all");
  });

  it("shows each filter with its count, sounds and audio together", () => {
    const list = new AssetLibraryList(t);
    const items = list.items([
      asset("image", "i1"),
      asset("image", "i2"),
      asset("sound", "s1"),
      asset("audio", "a1"),
      asset("audio_set", "as1"),
      asset("csv", "c1"),
    ]);
    expect(items).toEqual([
      { id: "all", name: "AM_LIB_ALL (6)" },
      { id: "image", name: "AM_LIB_IMAGES (2)" },
      { id: "image_set", name: "AM_LIB_IMAGE_SETS (0)" },
      { id: "audio", name: "AM_LIB_SOUNDS (2)" },
      { id: "audio_set", name: "AM_LIB_AUDIO_SETS (1)" },
      { id: "custom_rotation", name: "AM_LIB_CUSTOM_ROTATIONS (0)" },
    ]);
  });

  it("shows zero counts for an empty library", () => {
    const items = new AssetLibraryList(t).items([]);
    expect(items.length).toBe(LIBRARY_FILTERS.length);
    expect(items.every((i) => i.name.endsWith("(0)"))).toBeTrue();
  });

  it("keeps the same array while counts and language stay the same", () => {
    const list = new AssetLibraryList(t);
    const first = list.items([asset("image")]);
    expect(list.items([asset("image", "other")])).toBe(first);
  });

  it("rebuilds the list when a count changes", () => {
    const list = new AssetLibraryList(t);
    const first = list.items([asset("image")]);
    const next = list.items([asset("image"), asset("image", "i2")]);
    expect(next).not.toBe(first);
    expect(next[1].name).toBe("AM_LIB_IMAGES (2)");
  });

  it("rebuilds the list when the language changes", () => {
    const list = new AssetLibraryList(t);
    const first = list.items([]);
    prefix = "nl:";
    const next = list.items([]);
    expect(next).not.toBe(first);
    expect(next[0].name).toBe("nl:AM_LIB_ALL (0)");
  });

  it("names a filter for the band above the grid", () => {
    const list = new AssetLibraryList(t);
    expect(list.label("image")).toBe("AM_LIB_IMAGES");
    expect(list.label("sound")).toBe("AM_LIB_SOUNDS");
    expect(list.label("custom_rotation")).toBe("AM_LIB_CUSTOM_ROTATIONS");
  });

  it("falls back to all for a filter without a list entry", () => {
    expect(new AssetLibraryList(t).label("csv" as never)).toBe("AM_LIB_ALL");
  });
});
