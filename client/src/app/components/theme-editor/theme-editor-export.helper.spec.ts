import { of, throwError } from "rxjs";

import {
  ThemeEditorExportHelper,
  ThemeExportImportHost,
} from "./theme-editor-export.helper";

describe("ThemeEditorExportHelper", () => {
  let mockHost: ThemeExportImportHost;
  let mockDataService: any;
  let mockThemeService: any;

  beforeEach(() => {
    mockDataService = {
      exportThemeBlob: jasmine
        .createSpy("exportThemeBlob")
        .and.returnValue(
          of(new Blob(["ZIP_BYTES"], { type: "application/zip" })),
        ),
      importTheme: jasmine
        .createSpy("importTheme")
        .and.returnValue(
          of({ entity_id: "thm-imported", name: "Imported Theme" }),
        ),
      getThemes: jasmine
        .createSpy("getThemes")
        .and.returnValue(
          of([{ entity_id: "thm-imported", name: "Imported Theme" }]),
        ),
      listAssets: jasmine.createSpy("listAssets").and.returnValue(
        of([
          { entity_id: "a1", type: "image", name: "Flag 1" },
          { entity_id: "a2", type: "audio", name: "Beep" },
          { entity_id: "a3", type: "audio_set", name: "Countdown" },
        ]),
      ),
    };

    mockThemeService = {
      initialize: jasmine
        .createSpy("initialize")
        .and.returnValue(Promise.resolve()),
    };

    mockHost = {
      editingTheme: {
        entity_id: "thm-1",
        name: "Classic Theme",
        is_default: false,
        slots: {},
        audio_slots: {},
      },
      allThemes: [],
      assets: [],
      soundAssets: [],
      defaultThemeNames: {},
      isEditMode: false,
      isSaving: false,
      isAutoSaving: false,
      showImportModal: false,
      importModalTitle: "",
      importModalMessage: "",
      importModalParams: {},
      showImportConflictModal: false,
      importConflictExistingName: "",
      importConflictSuggestedName: "",
      pendingImportFile: null,
      dataService: mockDataService,
      themeService: mockThemeService,
      translationService: {
        translate: jasmine
          .createSpy("translate")
          .and.callFake((k: string) => k),
      },
      logger: {
        error: jasmine.createSpy("error"),
        warn: jasmine.createSpy("warn"),
        info: jasmine.createSpy("info"),
      },
      cdr: {
        markForCheck: jasmine.createSpy("markForCheck"),
        detectChanges: jasmine.createSpy("detectChanges"),
      },
      isDirtyState: jasmine.createSpy("isDirtyState").and.returnValue(false),
      isConfigValid: jasmine.createSpy("isConfigValid").and.returnValue(true),
      saveCurrentTheme: jasmine
        .createSpy("saveCurrentTheme")
        .and.returnValue(Promise.resolve()),
      selectThemeById: jasmine.createSpy("selectThemeById"),
    };
  });

  describe("exportTheme", () => {
    it("should do nothing when editingTheme or entity_id is missing or saving", async () => {
      mockHost.editingTheme = null;
      await ThemeEditorExportHelper.exportTheme(mockHost);
      expect(mockDataService.exportThemeBlob).not.toHaveBeenCalled();

      mockHost.editingTheme = {
        entity_id: "thm-1",
        name: "T",
        is_default: false,
        slots: {},
        audio_slots: {},
      };
      mockHost.isSaving = true;
      await ThemeEditorExportHelper.exportTheme(mockHost);
      expect(mockDataService.exportThemeBlob).not.toHaveBeenCalled();
    });

    it("should save dirty valid edits before exporting", async () => {
      mockHost.isEditMode = true;
      (mockHost.isDirtyState as jasmine.Spy).and.returnValue(true);

      await ThemeEditorExportHelper.exportTheme(mockHost);

      expect(mockHost.saveCurrentTheme).toHaveBeenCalledWith(true);
      expect(mockDataService.exportThemeBlob).toHaveBeenCalledWith("thm-1");
    });

    it("should alert and abort export when dirty and invalid", async () => {
      mockHost.isEditMode = true;
      (mockHost.isDirtyState as jasmine.Spy).and.returnValue(true);
      (mockHost.isConfigValid as jasmine.Spy).and.returnValue(false);
      const alertSpy = spyOn(window, "alert");

      await ThemeEditorExportHelper.exportTheme(mockHost);

      expect(alertSpy).toHaveBeenCalledWith("THM_ERROR_NAME_INVALID");
      expect(mockDataService.exportThemeBlob).not.toHaveBeenCalled();
    });

    it("should show error modal when exportThemeBlob fails", async () => {
      mockDataService.exportThemeBlob.and.returnValue(
        throwError(() => new Error("Export error")),
      );

      await ThemeEditorExportHelper.exportTheme(mockHost);

      expect(mockHost.logger.error).toHaveBeenCalled();
      expect(mockHost.showImportModal).toBeTrue();
      expect(mockHost.importModalTitle).toBe("THM_EXPORT_ERROR_TITLE");
      expect(mockHost.importModalMessage).toBe("THM_EXPORT_ERROR_MSG");
    });
  });

  describe("triggerImport", () => {
    it("should clear value and click input", () => {
      const mockInput = {
        value: "old.zip",
        click: jasmine.createSpy("click"),
      } as any;
      ThemeEditorExportHelper.triggerImport(mockInput);
      expect(mockInput.value).toBe("");
      expect(mockInput.click).toHaveBeenCalled();
    });
  });

  describe("handleFileSelected", () => {
    it("should import theme, refresh assets and themes, and select imported theme", async () => {
      const file = new File(["zip"], "classic_theme.zip", {
        type: "application/zip",
      });
      const input = { files: [file], value: "classic_theme.zip" };
      const event = { target: input } as any;

      await ThemeEditorExportHelper.handleFileSelected(mockHost, event);

      expect(input.value).toBe("");
      expect(mockDataService.importTheme).toHaveBeenCalledWith(file);
      expect(mockDataService.listAssets).toHaveBeenCalled();
      expect(mockDataService.getThemes).toHaveBeenCalled();
      expect(mockThemeService.initialize).toHaveBeenCalled();
      expect(mockHost.assets.length).toBe(3);
      expect(mockHost.soundAssets.length).toBe(2);
      expect(mockHost.selectThemeById).toHaveBeenCalledWith(
        "thm-imported",
        true,
      );
      expect(mockHost.showImportModal).toBeTrue();
      expect(mockHost.importModalTitle).toBe("THM_IMPORT_SUCCESS_TITLE");
      expect(mockHost.importModalParams).toEqual({ name: "Imported Theme" });
    });

    it("should open conflict modal on HTTP 409 conflict", async () => {
      const file = new File(["zip"], "conflict.zip", {
        type: "application/zip",
      });
      mockDataService.importTheme.and.returnValue(
        throwError(() => ({
          status: 409,
          error: {
            conflict: true,
            existing_name: "Classic Theme",
            suggested_name: "Classic Theme (1)",
          },
        })),
      );

      await ThemeEditorExportHelper.handleFileSelected(mockHost, {
        target: { files: [file], value: "conflict.zip" },
      } as any);

      expect(mockHost.showImportConflictModal).toBeTrue();
      expect(mockHost.pendingImportFile).toBe(file);
      expect(mockHost.importConflictExistingName).toBe("Classic Theme");
      expect(mockHost.importConflictSuggestedName).toBe("Classic Theme (1)");
      expect(mockHost.showImportModal).toBeFalse();
    });

    it("should display error modal on non-conflict failure", async () => {
      const file = new File(["bad"], "bad.zip");
      mockDataService.importTheme.and.returnValue(
        throwError(() => ({ status: 400, error: "Invalid theme zip" })),
      );

      await ThemeEditorExportHelper.handleFileSelected(mockHost, {
        target: { files: [file], value: "bad.zip" },
      } as any);

      expect(mockHost.showImportModal).toBeTrue();
      expect(mockHost.importModalTitle).toBe("THM_IMPORT_ERROR_TITLE");
      expect(mockHost.importModalMessage).toBe("Invalid theme zip");
    });
  });

  describe("resolveConflict", () => {
    it("should do nothing when USE_MINE is chosen", async () => {
      mockHost.showImportConflictModal = true;
      mockHost.pendingImportFile = new File(["zip"], "c.zip");

      await ThemeEditorExportHelper.resolveConflict(mockHost, "USE_MINE");

      expect(mockHost.showImportConflictModal).toBeFalse();
      expect(mockHost.pendingImportFile).toBeNull();
      expect(mockDataService.importTheme).not.toHaveBeenCalled();
    });

    it("should call importTheme with AUTO_RENAME on SAVE_COPY", async () => {
      const file = new File(["zip"], "c.zip");
      mockHost.pendingImportFile = file;

      await ThemeEditorExportHelper.resolveConflict(mockHost, "SAVE_COPY");

      expect(mockDataService.importTheme).toHaveBeenCalledWith(
        file,
        "AUTO_RENAME",
      );
      expect(mockHost.selectThemeById).toHaveBeenCalledWith(
        "thm-imported",
        true,
      );
    });

    it("should call importTheme with OVERWRITE on REPLACE_MINE", async () => {
      const file = new File(["zip"], "c.zip");
      mockHost.pendingImportFile = file;

      await ThemeEditorExportHelper.resolveConflict(mockHost, "REPLACE_MINE");

      expect(mockDataService.importTheme).toHaveBeenCalledWith(
        file,
        "OVERWRITE",
      );
      expect(mockHost.selectThemeById).toHaveBeenCalledWith(
        "thm-imported",
        true,
      );
    });
  });
});
