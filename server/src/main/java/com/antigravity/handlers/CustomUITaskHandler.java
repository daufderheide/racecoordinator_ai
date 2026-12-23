package com.antigravity.handlers;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomUI;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.util.GlobalIds;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class CustomUITaskHandler {
  private static final Logger logger = LoggerFactory.getLogger(CustomUITaskHandler.class);

  private final DatabaseContext databaseContext;
  private final SqliteRepository<CustomUI> customUIRepository;

  public CustomUITaskHandler(DatabaseContext databaseContext, Javalin app) {
    this.databaseContext = databaseContext;
    this.customUIRepository = new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);

    app.get("/api/custom-ui", this::listCustomUIs, Role.VIEWER);
    app.get("/api/custom-ui/{id}", this::getCustomUI, Role.VIEWER);
    app.post("/api/custom-ui", this::createCustomUI, Role.VIEWER);
    app.put("/api/custom-ui/{id}", this::updateCustomUI, Role.VIEWER);
    app.delete("/api/custom-ui/{id}", this::deleteCustomUI, Role.VIEWER);
    app.post("/api/custom-ui/{id}/duplicate", this::duplicateCustomUI, Role.VIEWER);
  }

  public synchronized void ensureDefaultCustomUIs() {
    try {
      databaseContext.ensureTable("custom_uis");
      List<CustomUI> uis = customUIRepository.findAll();
      Set<String> foundIds = new HashSet<>();
      for (CustomUI ui : uis) {
        normalizeCustomUi(ui, foundIds);
      }

      for (String factoryId : CustomUI.DEFAULT_FACTORY_UI_IDS) {
        if (!foundIds.contains(factoryId)
            && !databaseContext.isDefaultArtifactDeleted("custom_ui", factoryId)) {
          CustomUI factoryUi = CustomUI.createFactoryUi(factoryId);
          if (factoryUi != null) {
            customUIRepository.save(factoryUi);
            logger.info("Created factory custom UI with ID {}", factoryId);
          }
        }
      }
    } catch (Exception e) {
      logger.error("Failed to ensure default custom UIs", e);
    }
  }

  private void normalizeCustomUi(CustomUI ui, Set<String> foundIds) {
    boolean updated = false;
    String entityId = ui.getEntityId();
    String name = ui.getName();

    if ("2".equals(entityId)
        && !foundIds.contains(CustomUI.FUEL_UI_ID)
        && (ui.isDefault() || "Fuel UI".equalsIgnoreCase(name))) {
      customUIRepository.delete("2");
      entityId = CustomUI.FUEL_UI_ID;
      name = CustomUI.FUEL_UI_NAME;
      foundIds.add(CustomUI.FUEL_UI_ID);
      updated = true;
    }

    if (entityId != null && CustomUI.DEFAULT_FACTORY_UI_IDS.contains(entityId)) {
      foundIds.add(entityId);
    }
    if (CustomUI.DEFAULT_UI_ID.equals(entityId)
        && CustomUI.isLegacyDefaultName(name)
        && !CustomUI.DEFAULT_UI_NAME.equals(name)) {
      name = CustomUI.DEFAULT_UI_NAME;
      updated = true;
    } else if (CustomUI.PRACTICE_UI_ID.equals(entityId)
        && CustomUI.isLegacyPracticeName(name)
        && !CustomUI.PRACTICE_UI_NAME.equals(name)) {
      name = CustomUI.PRACTICE_UI_NAME;
      updated = true;
    } else if (CustomUI.FUEL_UI_ID.equals(entityId)
        && CustomUI.isLegacyFuelName(name)
        && !CustomUI.FUEL_UI_NAME.equals(name)) {
      name = CustomUI.FUEL_UI_NAME;
      updated = true;
    } else if (CustomUI.DRIVER_STATION_UI_ID.equals(entityId)
        && CustomUI.isLegacyDriverStationName(name)
        && !CustomUI.DRIVER_STATION_UI_NAME.equals(name)) {
      name = CustomUI.DRIVER_STATION_UI_NAME;
      updated = true;
    }

    String layoutJson = ui.getLayoutJson();
    String columnsJson = ui.getColumnsJson();
    String columnLayoutsJson = ui.getColumnLayoutsJson();
    String columnVisibilityJson = ui.getColumnVisibilityJson();
    String columnWidthsJson = ui.getColumnWidthsJson();
    String columnAnchorsJson = ui.getColumnAnchorsJson();
    String upgradedLayoutJson = upgradeDefaultResultsLayout(entityId, ui, layoutJson);
    if (upgradedLayoutJson != null && !upgradedLayoutJson.equals(layoutJson)) {
      layoutJson = upgradedLayoutJson;
      if (CustomUI.PRACTICE_UI_ID.equals(entityId)) {
        CustomUI factoryPractice = CustomUI.createPractice();
        columnsJson = factoryPractice.getColumnsJson();
        columnLayoutsJson = factoryPractice.getColumnLayoutsJson();
        columnVisibilityJson = factoryPractice.getColumnVisibilityJson();
        columnWidthsJson = factoryPractice.getColumnWidthsJson();
        columnAnchorsJson = factoryPractice.getColumnAnchorsJson();
      }
      updated = true;
    }

    if (updated) {
      CustomUI migrated =
          new CustomUI(
              name,
              ui.isDefault(),
              layoutJson,
              columnsJson,
              columnLayoutsJson,
              columnVisibilityJson,
              columnWidthsJson,
              columnAnchorsJson,
              ui.getDriverAudioOverrides(),
              entityId,
              ui.getId());
      customUIRepository.save(migrated);
      logger.info("Normalized custom UI '{}' ({})", migrated.getName(), entityId);
    }
  }

  private String upgradeDefaultResultsLayout(String entityId, CustomUI ui, String layoutJson) {
    if ((!ui.isDefault() && !CustomUI.isDefaultResultsUiId(entityId)) || layoutJson == null) {
      return layoutJson;
    }
    String result = layoutJson;
    if (CustomUI.PRACTICE_UI_ID.equals(entityId)) {
      result = CustomUI.ensurePracticeLayoutUpdated(result, ui.getColumnsJson());
    } else if (CustomUI.RACE_RESULTS_UI_ID.equals(entityId)) {
      result = CustomUI.ensureRaceResultsLayoutUpdated(result);
    } else if (CustomUI.HEAT_RESULTS_UI_ID.equals(entityId)) {
      result = CustomUI.ensureHeatResultsLayoutUpdated(result);
    } else if (CustomUI.DRIVER_RESULTS_UI_ID.equals(entityId)) {
      result = CustomUI.ensureDriverResultsLayoutUpdated(result);
    } else if (CustomUI.PREDICTION_RESULTS_UI_ID.equals(entityId)) {
      result = CustomUI.ensurePredictionResultsLayoutUpdated(result);
    } else if (CustomUI.ELO_RANKINGS_UI_ID.equals(entityId)) {
      result = CustomUI.ensureEloRankingsLayoutUpdated(result);
    } else if (CustomUI.SEASON_RESULTS_UI_ID.equals(entityId)) {
      result = CustomUI.ensureSeasonResultsLayoutUpdated(result);
    }
    if (CustomUI.isDefaultResultsUiId(entityId)) {
      result = CustomUI.ensureResultsExpandWithContent(result, entityId);
      result = CustomUI.ensureResultsFixedHeader(result, entityId);
    }
    return result;
  }

  <T> T getBody(Context ctx, Class<T> clazz) {
    try {
      return DatabaseHandlerUtils.bodyAsClassWithId(ctx.body(), clazz);
    } catch (Exception e) {
      throw new RuntimeException("Error parsing request body: " + e.getMessage(), e);
    }
  }

  void setStatus(Context ctx, int status) {
    ctx.status(status);
  }

  void setResult(Context ctx, String result) {
    ctx.result(result);
  }

  void setJson(Context ctx, Object obj) {
    ctx.json(obj);
  }

  String getPathParam(Context ctx, String key) {
    return ctx.pathParam(key);
  }

  void listCustomUIs(Context ctx) {
    try {
      ensureDefaultCustomUIs();
      List<CustomUI> uis = customUIRepository.findAll();
      setJson(ctx, uis);
    } catch (Exception e) {
      e.printStackTrace();
      setStatus(ctx, 500);
      setResult(ctx, "Error listing custom UIs: " + e.getMessage());
    }
  }

  void getCustomUI(Context ctx) {
    try {
      String id = getPathParam(ctx, "id");
      CustomUI ui = customUIRepository.findByEntityId(id);
      if (ui == null) {
        setStatus(ctx, 404);
        setResult(ctx, "Custom UI not found");
        return;
      }
      setJson(ctx, ui);
    } catch (Exception e) {
      e.printStackTrace();
      setStatus(ctx, 500);
      setResult(ctx, "Error retrieving custom UI: " + e.getMessage());
    }
  }

  void createCustomUI(Context ctx) {
    try {
      CustomUI ui = getBody(ctx, CustomUI.class);
      for (CustomUI existing : customUIRepository.findAll()) {
        if (existing.getName() != null && existing.getName().equalsIgnoreCase(ui.getName())) {
          setStatus(ctx, 409);
          setResult(ctx, "Custom UI name already exists");
          return;
        }
      }

      if (ui.getEntityId() == null
          || ui.getEntityId().isEmpty()
          || "new".equals(ui.getEntityId())) {
        String nextId = GlobalIds.newUid();
        CustomUI factoryDefaults = CustomUI.createDefault();
        String layoutJson =
            ui.getLayoutJson() != null && !ui.getLayoutJson().trim().isEmpty()
                ? ui.getLayoutJson()
                : factoryDefaults.getLayoutJson();
        String columnsJson =
            ui.getColumnsJson() != null && !ui.getColumnsJson().trim().isEmpty()
                ? ui.getColumnsJson()
                : factoryDefaults.getColumnsJson();
        String columnLayoutsJson =
            ui.getColumnLayoutsJson() != null && !ui.getColumnLayoutsJson().trim().isEmpty()
                ? ui.getColumnLayoutsJson()
                : factoryDefaults.getColumnLayoutsJson();
        String columnVisibilityJson =
            ui.getColumnVisibilityJson() != null && !ui.getColumnVisibilityJson().trim().isEmpty()
                ? ui.getColumnVisibilityJson()
                : factoryDefaults.getColumnVisibilityJson();
        String columnWidthsJson =
            ui.getColumnWidthsJson() != null && !ui.getColumnWidthsJson().trim().isEmpty()
                ? ui.getColumnWidthsJson()
                : factoryDefaults.getColumnWidthsJson();
        String columnAnchorsJson =
            ui.getColumnAnchorsJson() != null && !ui.getColumnAnchorsJson().trim().isEmpty()
                ? ui.getColumnAnchorsJson()
                : factoryDefaults.getColumnAnchorsJson();
        ui =
            new CustomUI(
                ui.getName(),
                false,
                layoutJson,
                columnsJson,
                columnLayoutsJson,
                columnVisibilityJson,
                columnWidthsJson,
                columnAnchorsJson,
                ui.getDriverAudioOverrides(),
                nextId,
                null);
      }

      customUIRepository.save(ui);
      if (CustomUI.DEFAULT_UI_ID.equals(ui.getEntityId())
          || CustomUI.isLegacyDefaultName(ui.getName())) {
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.DEFAULT_UI_ID);
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.DEFAULT_UI_NAME);
      } else if (CustomUI.PRACTICE_UI_ID.equals(ui.getEntityId())
          || CustomUI.isLegacyPracticeName(ui.getName())) {
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.PRACTICE_UI_ID);
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.PRACTICE_UI_NAME);
      } else if (CustomUI.FUEL_UI_ID.equals(ui.getEntityId())
          || CustomUI.isLegacyFuelName(ui.getName())) {
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.FUEL_UI_ID);
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.FUEL_UI_NAME);
      } else if (CustomUI.DRIVER_STATION_UI_ID.equals(ui.getEntityId())
          || CustomUI.isLegacyDriverStationName(ui.getName())) {
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.DRIVER_STATION_UI_ID);
        databaseContext.clearDefaultArtifactDeleted("custom_ui", CustomUI.DRIVER_STATION_UI_NAME);
      }
      if (ui.getEntityId() != null) {
        databaseContext.clearDefaultArtifactDeleted("custom_ui", ui.getEntityId());
      }
      if (ui.getName() != null) {
        databaseContext.clearDefaultArtifactDeleted("custom_ui", ui.getName());
      }
      setStatus(ctx, 201);
      setJson(ctx, ui);
    } catch (Exception e) {
      e.printStackTrace();
      setStatus(ctx, 500);
      setResult(ctx, "Error creating custom UI: " + e.getMessage());
    }
  }

  void updateCustomUI(Context ctx) {
    try {
      String id = getPathParam(ctx, "id");
      CustomUI ui = getBody(ctx, CustomUI.class);

      for (CustomUI existing : customUIRepository.findAll()) {
        if (!id.equals(existing.getEntityId())
            && existing.getName() != null
            && existing.getName().equalsIgnoreCase(ui.getName())) {
          setStatus(ctx, 409);
          setResult(ctx, "Custom UI name already exists");
          return;
        }
      }

      CustomUI current = customUIRepository.findByEntityId(id);
      if (current == null) {
        setStatus(ctx, 404);
        setResult(ctx, "Custom UI not found");
        return;
      }

      ui =
          new CustomUI(
              ui.getName() != null && !ui.getName().trim().isEmpty()
                  ? ui.getName()
                  : current.getName(),
              current.isDefault(),
              ui.getLayoutJson(),
              ui.getColumnsJson(),
              ui.getColumnLayoutsJson(),
              ui.getColumnVisibilityJson(),
              ui.getColumnWidthsJson(),
              ui.getColumnAnchorsJson(),
              ui.getDriverAudioOverrides(),
              id,
              null);

      customUIRepository.replace(id, ui);
      setJson(ctx, ui);
    } catch (Exception e) {
      e.printStackTrace();
      setStatus(ctx, 500);
      setResult(ctx, "Error updating custom UI: " + e.getMessage());
    }
  }

  void deleteCustomUI(Context ctx) {
    try {
      String id = getPathParam(ctx, "id");
      CustomUI ui = customUIRepository.findByEntityId(id);
      if (ui == null) {
        setStatus(ctx, 404);
        setResult(ctx, "Custom UI not found");
        return;
      }
      customUIRepository.delete(id);
      if (CustomUI.DEFAULT_FACTORY_UI_IDS.contains(id) || "2".equals(id) || ui.isDefault()) {
        databaseContext.markDefaultArtifactDeleted("custom_ui", id);
        if (CustomUI.DEFAULT_UI_ID.equals(id) || CustomUI.isLegacyDefaultName(ui.getName())) {
          databaseContext.markDefaultArtifactDeleted("custom_ui", CustomUI.DEFAULT_UI_ID);
        }
        if (CustomUI.PRACTICE_UI_ID.equals(id) || CustomUI.isLegacyPracticeName(ui.getName())) {
          databaseContext.markDefaultArtifactDeleted("custom_ui", CustomUI.PRACTICE_UI_ID);
        }
        if (CustomUI.FUEL_UI_ID.equals(id)
            || "2".equals(id)
            || CustomUI.isLegacyFuelName(ui.getName())) {
          databaseContext.markDefaultArtifactDeleted("custom_ui", CustomUI.FUEL_UI_ID);
        }
        if (CustomUI.DRIVER_STATION_UI_ID.equals(id)
            || CustomUI.isLegacyDriverStationName(ui.getName())) {
          databaseContext.markDefaultArtifactDeleted("custom_ui", CustomUI.DRIVER_STATION_UI_ID);
        }
      }
      setStatus(ctx, 204);
    } catch (Exception e) {
      e.printStackTrace();
      setStatus(ctx, 500);
      setResult(ctx, "Error deleting custom UI: " + e.getMessage());
    }
  }

  void duplicateCustomUI(Context ctx) {
    try {
      String id = getPathParam(ctx, "id");
      CustomUI source = customUIRepository.findByEntityId(id);
      if (source == null) {
        setStatus(ctx, 404);
        setResult(ctx, "Custom UI not found");
        return;
      }

      String newName = ctx.queryParam("name");
      if (newName != null) {
        newName = newName.trim();
      }
      if (newName != null && newName.isEmpty()) {
        newName = null;
      }
      if (newName == null || newName.isEmpty()) {
        newName = source.getName() + " (Copy)";
      }

      List<CustomUI> allUIs = customUIRepository.findAll();
      boolean exists = true;
      String testName = newName;
      int suffix = 2;
      while (exists) {
        exists = false;
        for (CustomUI t : allUIs) {
          if (t.getName() != null && t.getName().equalsIgnoreCase(testName)) {
            exists = true;
            testName = newName + " " + suffix;
            suffix++;
            break;
          }
        }
      }
      newName = testName;

      String nextId = GlobalIds.newUid();
      CustomUI copy =
          new CustomUI(
              newName,
              false,
              source.getLayoutJson(),
              source.getColumnsJson(),
              source.getColumnLayoutsJson(),
              source.getColumnVisibilityJson(),
              source.getColumnWidthsJson(),
              source.getColumnAnchorsJson(),
              source.getDriverAudioOverrides(),
              nextId,
              null);
      customUIRepository.save(copy);
      setStatus(ctx, 201);
      setJson(ctx, copy);
    } catch (Exception e) {
      e.printStackTrace();
      setStatus(ctx, 500);
      setResult(ctx, "Error duplicating custom UI: " + e.getMessage());
    }
  }
}
