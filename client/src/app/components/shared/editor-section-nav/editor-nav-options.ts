import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

/** Declarative definition of a searchable option in an editor's section menu. */
export interface EditorOptionDef {
  id: string;
  sectionId: string;
  labelKey: string;
  altLabelKey?: string;
  hintKey?: string;
  keywordKeys?: string[];
  extraKeywords?: string;
}

/** Maps one declarative option definition to a localized EditorNavOption. */
export function toEditorNavOption(
  def: EditorOptionDef,
  t: TranslationService,
): EditorNavOption {
  const label = def.altLabelKey
    ? `${t.translate(def.labelKey)} / ${t.translate(def.altLabelKey)}`
    : t.translate(def.labelKey);
  const hint = def.hintKey ? t.translate(def.hintKey) : undefined;
  const keywords = [
    ...(def.keywordKeys ?? []).map((k) => t.translate(k)),
    def.extraKeywords,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    id: def.id,
    sectionId: def.sectionId,
    label,
    hint,
    keywords: keywords || undefined,
  };
}

/** Builds a localized option catalog from declarative definitions. */
export function buildEditorNavOptions(
  defs: readonly EditorOptionDef[],
  t: TranslationService,
): EditorNavOption[] {
  return defs.map((def) => toEditorNavOption(def, t));
}
