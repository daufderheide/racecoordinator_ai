import { catchError, firstValueFrom, of } from "rxjs";
import { FormatConflictChoice } from "@app/components/shared/format-conflict-modal/format-conflict-modal.component";
import { Theme } from "@app/models/theme";
import { saveFileAs } from "@app/utils/file-download.utils";

export interface ThemeExportImportHost {
  editingTheme: Theme | null;
  allThemes: Theme[];
  assets: any[];
  soundAssets: any[];
  defaultThemeNames: { [id: string]: string };
  isEditMode: boolean;
  isSaving: boolean;
  isAutoSaving: boolean;
  showImportModal: boolean;
  importModalTitle: string;
  importModalMessage: string;
  importModalParams: any;
  showImportConflictModal: boolean;
  importConflictExistingName: string;
  importConflictSuggestedName: string;
  pendingImportFile: File | null;
  dataService: any;
  themeService: any;
  translationService: any;
  logger: any;
  cdr: any;
  isDirtyState(): boolean;
  isConfigValid(): boolean;
  saveCurrentTheme(isAutoSave?: boolean): Promise<any>;
  selectThemeById(id: string, updateUrl?: boolean): void;
}

export class ThemeEditorExportHelper {
  static async exportTheme(host: ThemeExportImportHost): Promise<void> {
    if (!host.editingTheme?.entity_id || host.isSaving) {
      return;
    }

    if (host.isEditMode && host.isDirtyState()) {
      if (!host.isConfigValid()) {
        alert(host.translationService.translate("THM_ERROR_NAME_INVALID"));
        return;
      }
      await host.saveCurrentTheme(true);
    }

    const themeId = host.editingTheme.entity_id;
    const rawName = (host.editingTheme.name || "theme").trim();
    const sanitized = rawName.replace(/[^a-zA-Z0-9_-]/g, "_");
    const suggestedName = `${sanitized || "theme"}_theme.zip`;

    try {
      const blob = await firstValueFrom(
        host.dataService.exportThemeBlob(themeId),
      );
      await saveFileAs({
        suggestedName,
        data: blob as Blob,
        mimeType: "application/zip",
        description: "Theme Package Files",
        extension: ".zip",
      });
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        host.logger.error("Failed to export theme", err);
        showThemeModal(
          host,
          "THM_EXPORT_ERROR_TITLE",
          "THM_EXPORT_ERROR_MSG",
          {},
        );
      }
    }
  }

  static triggerImport(fileInput?: HTMLInputElement): void {
    if (fileInput) {
      fileInput.value = "";
      fileInput.click();
    }
  }

  static async handleFileSelected(
    host: ThemeExportImportHost,
    event: Event,
  ): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (input) {
      input.value = "";
    }
    if (!file) {
      return;
    }

    host.isSaving = true;
    host.cdr?.markForCheck?.();
    try {
      const imported: Theme = await firstValueFrom(
        host.dataService.importTheme(file),
      );
      await refreshAfterImport(host, imported);
    } catch (err: any) {
      if (err?.status === 409 && err.error?.conflict) {
        host.pendingImportFile = file;
        host.importConflictExistingName = err.error.existing_name || "";
        host.importConflictSuggestedName = err.error.suggested_name || "";
        host.showImportConflictModal = true;
        host.cdr?.markForCheck?.();
        return;
      }
      host.logger.error("Failed to import theme", err);
      const detail =
        typeof err?.error === "string"
          ? err.error
          : err?.error?.message || err?.message;
      showThemeModal(
        host,
        "THM_IMPORT_ERROR_TITLE",
        detail || "THM_IMPORT_ERROR_MSG",
        {},
      );
    } finally {
      host.isSaving = false;
      host.cdr?.markForCheck?.();
    }
  }

  static async resolveConflict(
    host: ThemeExportImportHost,
    choice: FormatConflictChoice,
  ): Promise<void> {
    host.showImportConflictModal = false;
    const file = host.pendingImportFile;
    host.pendingImportFile = null;

    if (choice === "USE_MINE" || !file) {
      host.cdr?.markForCheck?.();
      return;
    }

    const resolution = choice === "REPLACE_MINE" ? "OVERWRITE" : "AUTO_RENAME";
    host.isSaving = true;
    host.cdr?.markForCheck?.();
    try {
      const imported: Theme = await firstValueFrom(
        host.dataService.importTheme(file, resolution),
      );
      await refreshAfterImport(host, imported);
    } catch (err: any) {
      host.logger.error("Failed to resolve theme import conflict", err);
      const detail =
        typeof err?.error === "string"
          ? err.error
          : err?.error?.message || err?.message;
      showThemeModal(
        host,
        "THM_IMPORT_ERROR_TITLE",
        detail || "THM_IMPORT_ERROR_MSG",
        {},
      );
    } finally {
      host.isSaving = false;
      host.cdr?.markForCheck?.();
    }
  }
}

async function refreshAfterImport(
  host: ThemeExportImportHost,
  imported: Theme,
): Promise<void> {
  const [themes, rawAssets] = await Promise.all([
    firstValueFrom(host.dataService.getThemes().pipe(catchError(() => of([])))),
    firstValueFrom(
      host.dataService.listAssets().pipe(catchError(() => of([]))),
    ),
  ]);

  const assetList: any[] = Array.isArray(rawAssets) ? rawAssets : [];
  host.assets = assetList.filter(
    (a: any) =>
      a.type === "image" ||
      a.type === "audio" ||
      a.type === "sound" ||
      a.type === "image_set" ||
      a.type === "audio_set",
  );
  host.soundAssets = assetList.filter(
    (a: any) =>
      a.type === "audio" || a.type === "sound" || a.type === "audio_set",
  );

  if (Array.isArray(themes) && themes.length > 0) {
    host.allThemes = themes;
    for (const t of themes) {
      if (t?.entity_id) {
        host.defaultThemeNames[t.entity_id] = t.name;
      }
    }
  } else if (imported) {
    const idx = host.allThemes.findIndex(
      (t) => t.entity_id === imported.entity_id,
    );
    if (idx >= 0) {
      host.allThemes[idx] = imported;
    } else {
      host.allThemes = [...host.allThemes, imported];
    }
    if (imported.entity_id) {
      host.defaultThemeNames[imported.entity_id] = imported.name;
    }
  }

  await host.themeService?.initialize?.();
  host.isEditMode = false;

  if (imported?.entity_id) {
    host.selectThemeById(imported.entity_id, true);
  }

  showThemeModal(host, "THM_IMPORT_SUCCESS_TITLE", "THM_IMPORT_SUCCESS_MSG", {
    name: imported?.name || "",
  });
}

function showThemeModal(
  host: ThemeExportImportHost,
  title: string,
  message: string,
  params: any,
): void {
  host.importModalTitle = title;
  host.importModalMessage = message;
  host.importModalParams = params;
  host.showImportModal = true;
  host.cdr?.markForCheck?.();
}
