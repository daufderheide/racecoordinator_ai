package com.antigravity.race;

import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.CustomRotationExportImportHelper;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.HeatRotationType;
import com.antigravity.proto.AssetMessage;
import com.antigravity.service.AssetService;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class RaceCustomRotationManager {
  private static final Logger logger = LoggerFactory.getLogger(RaceCustomRotationManager.class);

  private final Race race;
  private final List<CustomRotation> customRotations;
  private String customRotationAssetName;

  public RaceCustomRotationManager(
      Race race, List<CustomRotation> initialCustomRotations, String customRotationAssetName) {
    this.race = race;
    this.customRotations =
        initialCustomRotations != null
            ? new ArrayList<>(initialCustomRotations)
            : new ArrayList<>();
    this.customRotationAssetName = customRotationAssetName;
  }

  public void initCustomRotations() {
    com.antigravity.models.Race model = race.getRaceModel(); // fqn-collision
    if (model != null && model.getHeatRotationType() == HeatRotationType.Custom) {
      int numLanes =
          race.getTrack() != null && race.getTrack().getLanes() != null
              ? race.getTrack().getLanes().size()
              : 0;
      if (this.customRotations.isEmpty()) {
        List<CustomRotation> resolved =
            resolveCustomRotations(model.getCustomRotationAssetId(), numLanes);
        if (resolved == null && model.getCustomRotationAssetName() != null) {
          resolved = resolveCustomRotations(model.getCustomRotationAssetName(), numLanes);
        }
        if (resolved == null && numLanes > 0) {
          resolved = resolveCustomRotations(null, numLanes);
        }
        if (resolved != null) {
          this.customRotations.addAll(resolved);
        }
      } else if (this.customRotationAssetName == null) {
        String assetId = model.getCustomRotationAssetId();
        if (assetId == null || assetId.isEmpty()) {
          assetId = model.getCustomRotationAssetName();
        }
        resolveCustomRotations(assetId, numLanes);
      }
    }
  }

  public List<CustomRotation> getCustomRotations() {
    return customRotations;
  }

  public String getCustomRotationAssetName() {
    if (this.customRotationAssetName != null && !this.customRotationAssetName.isEmpty()) {
      return this.customRotationAssetName;
    }
    com.antigravity.models.Race model = race.getRaceModel(); // fqn-collision
    String assetId = model != null ? model.getCustomRotationAssetId() : null;
    DatabaseContext databaseContext = race.getDatabaseContext();
    if (databaseContext == null) {
      if (model != null && model.getCustomRotationAssetName() != null) {
        this.customRotationAssetName = model.getCustomRotationAssetName();
        return this.customRotationAssetName;
      }
      return null;
    }
    try {
      AssetService assetService =
          new AssetService(
              databaseContext,
              Paths.get(
                      databaseContext.getDataRoot(),
                      databaseContext.getCurrentDatabaseName(),
                      "assets")
                  .toString());
      AssetMessage asset = null;
      if (assetId != null && !assetId.isEmpty()) {
        asset = assetService.getAssetById(assetId);
        if (asset == null) {
          asset = assetService.getAssetByNameAndType(assetId, "custom_rotation");
        }
        if (asset == null) {
          asset = assetService.getAssetByName(assetId);
        }
      }
      if (asset == null && model != null && model.getCustomRotationAssetName() != null) {
        asset =
            assetService.getAssetByNameAndType(
                model.getCustomRotationAssetName(), "custom_rotation");
        if (asset == null) {
          asset = assetService.getAssetByName(model.getCustomRotationAssetName());
        }
      }
      if (asset == null && race.getTrack() != null && race.getTrack().getLanes() != null) {
        asset = assetService.getCustomRotationAssetForLanes(race.getTrack().getLanes().size());
      }
      if (asset != null && asset.getName() != null && !asset.getName().isEmpty()) {
        this.customRotationAssetName = asset.getName();
        return this.customRotationAssetName;
      }
    } catch (Exception e) {
      logger.warn("Failed to resolve custom rotation asset name for ID {}", assetId, e);
    }
    if (model != null && model.getCustomRotationAssetName() != null) {
      this.customRotationAssetName = model.getCustomRotationAssetName();
      return this.customRotationAssetName;
    }
    return null;
  }

  public void setCustomRotationAssetName(String customRotationAssetName) {
    this.customRotationAssetName = customRotationAssetName;
  }

  public Object getCustomRotationsDisplay() {
    String assetName = getCustomRotationAssetName();
    if (assetName != null && !assetName.isEmpty()) {
      return assetName;
    }
    com.antigravity.models.Race model = race.getRaceModel(); // fqn-collision
    if (model != null
        && model.getCustomRotations() != null
        && !model.getCustomRotations().isEmpty()) {
      return model.getCustomRotations();
    }
    return "[]";
  }

  public List<CustomRotation> resolveCustomRotations(String assetId, int numLanes) {
    DatabaseContext databaseContext = race.getDatabaseContext();
    if (databaseContext == null) {
      return null;
    }
    AssetService assetService =
        new AssetService(
            databaseContext,
            Paths.get(
                    databaseContext.getDataRoot(),
                    databaseContext.getCurrentDatabaseName(),
                    "assets")
                .toString());
    AssetMessage asset = null;
    if (assetId != null && !assetId.isEmpty()) {
      asset = assetService.getAssetById(assetId);
      if (asset == null) {
        asset = assetService.getAssetByNameAndType(assetId, "custom_rotation");
      }
      if (asset == null) {
        asset = assetService.getAssetByName(assetId);
      }
    }
    if (asset == null && numLanes > 0) {
      asset = assetService.getCustomRotationAssetForLanes(numLanes);
    }
    if (asset == null) {
      return null;
    }
    if (asset.getName() != null && !asset.getName().isEmpty()) {
      this.customRotationAssetName = asset.getName();
    }
    if (asset.getCustomRotationsCount() == 0) {
      return null;
    }
    return CustomRotationExportImportHelper.toModelRotations(asset.getCustomRotationsList());
  }
}
