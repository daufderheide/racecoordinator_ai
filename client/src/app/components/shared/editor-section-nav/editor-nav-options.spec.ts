import {
  buildEditorNavOptions,
  EditorOptionDef,
  toEditorNavOption,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { TranslationService } from "@app/services/translation.service";

describe("editor-nav-options", () => {
  const t = {
    translate: (key: string) => `t(${key})`,
  } as unknown as TranslationService;

  it("maps a single option with alt label, hint, and combined keywords", () => {
    const def: EditorOptionDef = {
      id: "opt-1",
      sectionId: "sec-1",
      labelKey: "KEY_A",
      altLabelKey: "KEY_B",
      hintKey: "HINT_1",
      keywordKeys: ["KW_1", "KW_2"],
      extraKeywords: "extra",
    };

    expect(toEditorNavOption(def, t)).toEqual({
      id: "opt-1",
      sectionId: "sec-1",
      label: "t(KEY_A) / t(KEY_B)",
      hint: "t(HINT_1)",
      keywords: "t(KW_1) t(KW_2) extra",
    });
  });

  it("omits hint and keywords when none are provided", () => {
    const opts = buildEditorNavOptions(
      [{ id: "opt-2", sectionId: "sec-2", labelKey: "KEY_ONLY" }],
      t,
    );
    expect(opts).toEqual([
      {
        id: "opt-2",
        sectionId: "sec-2",
        label: "t(KEY_ONLY)",
        hint: undefined,
        keywords: undefined,
      },
    ]);
  });
});
