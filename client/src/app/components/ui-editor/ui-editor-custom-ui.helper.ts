import { CustomUI } from "@app/models/custom-ui";
import { TranslationService } from "@app/services/translation.service";
import { naturalSortCompare } from "@app/utils/sorting.utils";

import { getCustomUiDisplayNameKey } from "./ui-editor-crud.helper";

export function sortCustomUisForDisplay(
  customUIs: CustomUI[],
  translationService?: TranslationService,
): CustomUI[] {
  const list = [...(customUIs || [])];
  list.sort((a, b) => {
    const nameA = translationService
      ? translationService.translate(
          getCustomUiDisplayNameKey(a, translationService),
        ) ||
        a.name ||
        ""
      : a.name || "";
    const nameB = translationService
      ? translationService.translate(
          getCustomUiDisplayNameKey(b, translationService),
        ) ||
        b.name ||
        ""
      : b.name || "";
    const cmp = naturalSortCompare(nameA, nameB);
    if (cmp !== 0) return cmp;
    return (a.entity_id || "").localeCompare(b.entity_id || "");
  });
  return list;
}
