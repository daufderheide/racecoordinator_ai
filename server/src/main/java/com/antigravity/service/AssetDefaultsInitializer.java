package com.antigravity.service;

import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.SaveAudioSetEntry;
import com.antigravity.proto.SaveImageSetEntry;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class AssetDefaultsInitializer {
  private static final Logger logger = LoggerFactory.getLogger(AssetDefaultsInitializer.class);

  private final AssetService assetService;

  public static class DefaultAsset {
    public final String id;
    public final String filename;
    public final String displayName;

    public DefaultAsset(String id, String filename, String displayName) {
      this.id = id;
      this.filename = filename;
      this.displayName = displayName;
    }
  }

  public static class FuelDefaultAsset extends DefaultAsset {
    public final int percentage;

    public FuelDefaultAsset(String id, String filename, String displayName, int percentage) {
      super(id, filename, displayName);
      this.percentage = percentage;
    }
  }

  /** The RC AI flag styles: file and id key, and the name shown in the asset list. */
  private static final String[][] FLAG_STYLES = {
    {"neon", "Neon"}, {"crossed", "Crossed"}, {"panel", "Panel"}
  };

  private static final String[][] FLAG_COLOURS = {
    {"green", "Green"},
    {"yellow", "Yellow"},
    {"red", "Red"},
    {"white", "White"},
    {"checkered", "Checkered"},
    {"black", "Black"},
    {"green_yellow", "Yellow Green"}
  };

  /** The RC AI fuel gauges: each is an image set with one picture per 10%. */
  private static final String[][] FUEL_GAUGE_STYLES = {
    {"dial", "Dial"}, {"tank", "Tank"}, {"ring", "Ring"}
  };

  static String fuelStyleAssetId(String style, int pct) {
    return "default_fuel_" + style + "_" + pct;
  }

  static String fuelStyleSetId(String style) {
    return "default_fuel_gauge_" + style;
  }

  private static final List<DefaultAsset> DEFAULT_IMAGE_ASSETS = new ArrayList<>();

  static {
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_black-blue", "black-blue.png", "Helmet Black-Blue"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_black-grey", "black-grey.png", "Helmet Black-Grey"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_black-purple", "black-purple.png", "Helmet Black-Purple"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_black-white", "black-white.png", "Helmet Black-White"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_black-white2", "black-white2.png", "Helmet Black-White2"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_black-yellow", "black-yellow.png", "Helmet Black-Yellow"));
    DEFAULT_IMAGE_ASSETS.add(new DefaultAsset("default_black", "black.png", "Helmet Black"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_blue-green", "blue-green.png", "Helmet Blue-Green"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_blue-green2", "blue-green2.png", "Helmet Blue-Green2"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset(
            "default_blue-purple-green", "blue-purple-green.png", "Helmet Blue-Purple-Green"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset(
            "default_blue-red-silver", "blue-red-silver.png", "Helmet Blue-Red-Silver"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_blue-white", "blue-white.png", "Helmet Blue-White"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset(
            "default_blue-yellow-red", "blue-yellow-red.png", "Helmet Blue-Yellow-Red"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_blue-yellow", "blue-yellow.png", "Helmet Blue-Yellow"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_green-white", "green-white.png", "Helmet Green-White"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset(
            "default_grey-black-gold", "grey-black-gold.png", "Helmet Grey-Black-Gold"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_grey-red-white", "grey-red-white.png", "Helmet Grey-Red-White"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_orange-blue", "orange-blue.png", "Helmet Orange-Blue"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_red-gold-blue", "red-gold-blue.png", "Helmet Red-Gold-Blue"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_red-orange", "red-orange.png", "Helmet Red-Orange"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_red-yellow", "red-yellow.png", "Helmet Red-Yellow"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_silver-green", "silver-green.png", "Helmet Silver-Green"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_silver-red", "silver-red.png", "Helmet Silver-Red"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset(
            "default_white-blue-yellow", "white-blue-yellow.png", "Helmet White-Blue-Yellow"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_white-blue", "white-blue.png", "Helmet White-Blue"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset(
            "default_white-red-yellow", "white-red-yellow.png", "Helmet White-Red-Yellow"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_flag_green", "flag_green.png", "Green Flag"));
    DEFAULT_IMAGE_ASSETS.add(new DefaultAsset("default_flag_red", "flag_red.png", "Red Flag"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_flag_yellow", "flag_yellow.png", "Yellow Flag"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset(
            "default_flag_green_yellow", "flag_green_yellow.png", "Yellow Green Flag"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_flag_black", "flag_black.png", "Black Flag"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_flag_white", "flag_white.png", "White Flag"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_flag_checkered", "flag_checkered.png", "Checkered Flag"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_start_red_on", "start_red_on.png", "Start Lamp Red"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_start_red_dim", "start_red_dim.png", "Start Lamp Dim"));
    DEFAULT_IMAGE_ASSETS.add(
        new DefaultAsset("default_start_green", "start_green.png", "Start Lamp Green"));
    for (String[] style : FLAG_STYLES) {
      for (String[] colour : FLAG_COLOURS) {
        String key = style[0] + "_" + colour[0];
        DEFAULT_IMAGE_ASSETS.add(
            new DefaultAsset(
                "default_flag_" + key,
                "flag_" + key + ".png",
                colour[1] + " Flag (" + style[1] + ")"));
      }
    }
    for (String[] style : FUEL_GAUGE_STYLES) {
      for (int pct = 100; pct >= 0; pct -= 10) {
        DEFAULT_IMAGE_ASSETS.add(
            new DefaultAsset(
                fuelStyleAssetId(style[0], pct),
                "fuel_" + style[0] + "_" + pct + ".png",
                "Fuel Gauge " + style[1] + " " + pct + "%"));
      }
    }
  }

  private static final List<FuelDefaultAsset> DEFAULT_FUEL_IMAGE_ASSETS = new ArrayList<>();

  static {
    DEFAULT_IMAGE_ASSETS.addAll(RaceImageDefaults.ASSETS);
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_100", "fuel_100.png", "Fuel Gauge 100%", 100));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_90", "fuel_90.png", "Fuel Gauge 90%", 90));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_80", "fuel_80.png", "Fuel Gauge 80%", 80));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_70", "fuel_70.png", "Fuel Gauge 70%", 70));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_60", "fuel_60.png", "Fuel Gauge 60%", 60));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_50", "fuel_50.png", "Fuel Gauge 50%", 50));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_40", "fuel_40.png", "Fuel Gauge 40%", 40));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_30", "fuel_30.png", "Fuel Gauge 30%", 30));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_20", "fuel_20.png", "Fuel Gauge 20%", 20));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_10", "fuel_10.png", "Fuel Gauge 10%", 10));
    DEFAULT_FUEL_IMAGE_ASSETS.add(
        new FuelDefaultAsset("default_fuel_0", "fuel_0.png", "Fuel Gauge 0%", 0));
  }

  private static final List<DefaultAsset> DEFAULT_AUDIO_ASSETS = new ArrayList<>();

  static {
    DEFAULT_AUDIO_ASSETS.add(new DefaultAsset("default_beep", "beep.wav", "Lap Beep"));
    DEFAULT_AUDIO_ASSETS.add(new DefaultAsset("default_chimes", "chimes.wav", "Lap Chimes"));
    DEFAULT_AUDIO_ASSETS.add(new DefaultAsset("default_driveby", "driveby.wav", "Lap Driveby"));
    DEFAULT_AUDIO_ASSETS.add(new DefaultAsset("default_penalty", "penalty.wav", "Penalty"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_yellow_flag", "audio/english/woman/w_yellowflag.wav", "Yellow Flag"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_countdown_go", "audio/english/woman/w_countdown_0.wav", "Countdown Go"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_countdown_1", "audio/english/woman/w_countdown_1.wav", "Countdown 1"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_countdown_2", "audio/english/woman/w_countdown_2.wav", "Countdown 2"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_countdown_3", "audio/english/woman/w_countdown_3.wav", "Countdown 3"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_countdown_4", "audio/english/woman/w_countdown_4.wav", "Countdown 4"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_countdown_5", "audio/english/woman/w_countdown_5.wav", "Countdown 5"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_300",
            "audio/english/woman/w_sl300.wav",
            "Seconds Left -- 5 Minutes"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_240",
            "audio/english/woman/w_sl240.wav",
            "Seconds Left -- 4 Minutes"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_180",
            "audio/english/woman/w_sl180.wav",
            "Seconds Left -- 3 Minutes"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_120",
            "audio/english/woman/w_sl120.wav",
            "Seconds Left -- 2 Minutes"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_60",
            "audio/english/woman/w_sl60.wav",
            "Seconds Left -- 1 Minute"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_30",
            "audio/english/woman/w_sl30.wav",
            "Seconds Left -- 30 Seconds"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_25",
            "audio/english/woman/w_sl25.wav",
            "Seconds Left -- 25 Seconds"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_20",
            "audio/english/woman/w_sl20.wav",
            "Seconds Left -- 20 Seconds"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_15",
            "audio/english/woman/w_sl15.wav",
            "Seconds Left -- 15 Seconds"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_10",
            "audio/english/woman/w_sl10.wav",
            "Seconds Left -- 10 Seconds"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_seconds_left_5",
            "audio/english/woman/w_sl5.wav",
            "Seconds Left -- 5 Seconds"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_heat_half", "audio/english/woman/w_heat_half.wav", "Seconds Left -- Halfway"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset("default_heat_over", "audio/english/woman/w_heatover.wav", "Heat Over"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset("default_race_over", "audio/english/woman/w_raceover.wav", "Race Over"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_record_lap", "audio/english/woman/w_recordlap.wav", "Overall Record Lap"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_record_lane_lap",
            "audio/english/woman/w_recordlanelap.wav",
            "Overall Lane Record Lap"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_best_race_lap", "audio/english/woman/w_bestlap.wav", "Race Best Lap"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_best_race_lane_lap",
            "audio/english/woman/w_bestlanelap.wav",
            "Race Lane Best Lap"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_best_heat_lap", "audio/english/woman/w_bestheatlap.wav", "Heat Best Lap"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_new_race_leader",
            "audio/english/woman/w_newraceleader.wav",
            "New Race Leader"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_new_heat_leader",
            "audio/english/woman/w_newheatleader.wav",
            "New Heat Leader"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset("default_pit_in", "audio/english/woman/w_pitin.wav", "Pit In"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset(
            "default_fuel_empty", "audio/english/woman/w_fuel_empty.wav", "Fuel Empty"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset("default_fuel_low", "audio/english/woman/w_fuel_low.wav", "Fuel Low"));
    DEFAULT_AUDIO_ASSETS.add(
        new DefaultAsset("default_fuel_full", "audio/english/woman/w_fuel_full.wav", "Fuel Full"));
  }

  private static final Map<String, String> RESOURCE_MAP = new HashMap<>();

  static {
    for (DefaultAsset asset : DEFAULT_IMAGE_ASSETS) {
      RESOURCE_MAP.put(asset.id.toLowerCase(), "/defaults/" + asset.filename);
      RESOURCE_MAP.put(asset.filename.toLowerCase(), "/defaults/" + asset.filename);
      String safeName = asset.displayName.replaceAll("[^a-zA-Z0-9.-]", "_");
      RESOURCE_MAP.put((asset.id + "_" + safeName).toLowerCase(), "/defaults/" + asset.filename);
    }
    for (FuelDefaultAsset asset : DEFAULT_FUEL_IMAGE_ASSETS) {
      RESOURCE_MAP.put(asset.id.toLowerCase(), "/defaults/" + asset.filename);
      RESOURCE_MAP.put(asset.filename.toLowerCase(), "/defaults/" + asset.filename);
      String safeName = asset.displayName.replaceAll("[^a-zA-Z0-9.-]", "_");
      RESOURCE_MAP.put((asset.id + "_" + safeName).toLowerCase(), "/defaults/" + asset.filename);
    }
    for (DefaultAsset asset : DEFAULT_AUDIO_ASSETS) {
      RESOURCE_MAP.put(asset.id.toLowerCase(), "/defaults/" + asset.filename);
      RESOURCE_MAP.put(asset.filename.toLowerCase(), "/defaults/" + asset.filename);
      String safeName = asset.displayName.replaceAll("[^a-zA-Z0-9.-]", "_");
      RESOURCE_MAP.put((asset.id + "_" + safeName).toLowerCase(), "/defaults/" + asset.filename);
    }

    registerHelmetColorAliases();
  }

  private static void registerHelmetColorAliases() {
    String[][] aliases = {
      {"yellow", "black-yellow.png"},
      {"red", "red-yellow.png"},
      {"blue", "blue-white.png"},
      {"green", "green-white.png"},
      {"black", "black.png"},
      {"white", "white-blue.png"},
      {"orange", "red-orange.png"},
      {"silver", "silver-green.png"}
    };
    for (String[] pair : aliases) {
      String color = pair[0];
      String res = "/defaults/" + pair[1];
      RESOURCE_MAP.put("helmet_" + color + ".png", res);
      RESOURCE_MAP.put("helmet_" + color, res);
      RESOURCE_MAP.put("helmet-" + color + ".png", res);
      RESOURCE_MAP.put("helmet-" + color, res);
      RESOURCE_MAP.put("assets/defaults/helmets/helmet_" + color + ".png", res);
    }
  }

  public static List<DefaultAsset> getDefaultImageAssets() {
    return Collections.unmodifiableList(DEFAULT_IMAGE_ASSETS);
  }

  public static List<DefaultAsset> getDefaultAudioAssets() {
    return Collections.unmodifiableList(DEFAULT_AUDIO_ASSETS);
  }

  public static List<FuelDefaultAsset> getDefaultFuelImageAssets() {
    return Collections.unmodifiableList(DEFAULT_FUEL_IMAGE_ASSETS);
  }

  public static List<DefaultAsset> getAllDefaultAssets() {
    List<DefaultAsset> all =
        new ArrayList<>(
            DEFAULT_IMAGE_ASSETS.size()
                + DEFAULT_AUDIO_ASSETS.size()
                + DEFAULT_FUEL_IMAGE_ASSETS.size());
    all.addAll(DEFAULT_IMAGE_ASSETS);
    all.addAll(DEFAULT_AUDIO_ASSETS);
    all.addAll(DEFAULT_FUEL_IMAGE_ASSETS);
    return Collections.unmodifiableList(all);
  }

  public static String getAssetTypeForDefault(DefaultAsset asset) {
    if (asset == null) {
      return "image";
    }
    for (DefaultAsset audio : DEFAULT_AUDIO_ASSETS) {
      if (audio.id.equals(asset.id)) {
        return "audio";
      }
    }
    return "image";
  }

  public static String getDefaultResourcePath(String nameOrId) {
    if (nameOrId == null || nameOrId.trim().isEmpty()) {
      return null;
    }
    String key = nameOrId.trim().toLowerCase(Locale.ROOT);
    if (RESOURCE_MAP.containsKey(key)) {
      return RESOURCE_MAP.get(key);
    }
    if (key.contains("/") || key.contains("\\")) {
      String fn = key.substring(Math.max(key.lastIndexOf('/'), key.lastIndexOf('\\')) + 1);
      if (RESOURCE_MAP.containsKey(fn)) {
        return RESOURCE_MAP.get(fn);
      }
    }
    String directPath = "/defaults/" + nameOrId.trim();
    if (AssetDefaultsInitializer.class.getResource(directPath) != null) {
      return directPath;
    }
    return null;
  }

  public static String getDefaultFilename(String nameOrId) {
    if (nameOrId == null || nameOrId.trim().isEmpty()) {
      return null;
    }
    String key = nameOrId.trim().toLowerCase(Locale.ROOT);
    if (key.contains("/") || key.contains("\\")) {
      key = key.substring(Math.max(key.lastIndexOf('/'), key.lastIndexOf('\\')) + 1);
    }
    for (DefaultAsset asset : DEFAULT_IMAGE_ASSETS) {
      String safeName = asset.displayName.replaceAll("[^a-zA-Z0-9.-]", "_");
      if (asset.id.equalsIgnoreCase(key)
          || asset.filename.equalsIgnoreCase(key)
          || asset.displayName.equalsIgnoreCase(key)
          || asset.filename.equalsIgnoreCase(key + ".png")
          || (asset.id + "_" + safeName).equalsIgnoreCase(key)) {
        return asset.id + "_" + safeName;
      }
    }
    for (FuelDefaultAsset asset : DEFAULT_FUEL_IMAGE_ASSETS) {
      String safeName = asset.displayName.replaceAll("[^a-zA-Z0-9.-]", "_");
      if (asset.id.equalsIgnoreCase(key)
          || asset.filename.equalsIgnoreCase(key)
          || asset.displayName.equalsIgnoreCase(key)
          || asset.filename.equalsIgnoreCase(key + ".png")
          || (asset.id + "_" + safeName).equalsIgnoreCase(key)) {
        return asset.id + "_" + safeName;
      }
    }
    for (DefaultAsset asset : DEFAULT_AUDIO_ASSETS) {
      String safeName = asset.displayName.replaceAll("[^a-zA-Z0-9.-]", "_");
      if (asset.id.equalsIgnoreCase(key)
          || asset.filename.equalsIgnoreCase(key)
          || asset.displayName.equalsIgnoreCase(key)
          || asset.filename.equalsIgnoreCase(key + ".wav")
          || (asset.id + "_" + safeName).equalsIgnoreCase(key)) {
        return asset.id + "_" + safeName;
      }
    }

    if (key.contains("helmet") || key.endsWith(".png")) {
      if (key.contains("yellow")) return getDefaultFilename("default_black-yellow");
      if (key.contains("red")) return getDefaultFilename("default_red-yellow");
      if (key.contains("blue")) return getDefaultFilename("default_blue-white");
      if (key.contains("green")) return getDefaultFilename("default_green-white");
      if (key.contains("black")) return getDefaultFilename("default_black");
      if (key.contains("white")) return getDefaultFilename("default_white-blue");
      if (key.contains("orange")) return getDefaultFilename("default_red-orange");
      if (key.contains("silver")) return getDefaultFilename("default_silver-green");
    }

    return null;
  }

  public static String resolveDefaultAssetUrl(String nameOrPath) {
    if (nameOrPath == null || nameOrPath.trim().isEmpty()) {
      return null;
    }
    String clean = nameOrPath.trim();
    if (clean.startsWith("/assets/")
        || clean.startsWith("http://")
        || clean.startsWith("https://")) {
      return clean;
    }
    if (clean.startsWith("assets/default_")) {
      return "/" + clean;
    }

    String defaultFilename = getDefaultFilename(clean);
    if (defaultFilename != null) {
      return "/assets/" + defaultFilename;
    }

    return clean;
  }

  public AssetDefaultsInitializer(AssetService assetService) {
    this.assetService = assetService;
  }

  private boolean isAssetMissingOrFileMissing(String id, String displayName) {
    AssetMessage existing = assetService.getAssetById(id);
    if (existing == null) {
      return true;
    }
    String url = existing.getUrl();
    String filename = null;
    if (url != null && url.startsWith("/assets/")) {
      filename = url.substring("/assets/".length());
    } else if (displayName != null) {
      String safeName = displayName.replaceAll("[^a-zA-Z0-9.-]", "_");
      filename = id + "_" + safeName;
    }
    if (filename != null) {
      java.io.File file = new java.io.File(assetService.getAssetDir(), filename);
      if (!file.exists() || !file.isFile() || file.length() == 0) {
        return true;
      }
      if (id != null && id.startsWith("default_")) {
        String resourcePath = getDefaultResourcePath(id);
        if (resourcePath != null) {
          try {
            byte[] bundledData = readResource(resourcePath);
            if (bundledData != null) {
              if (bundledData.length != file.length()) {
                return true;
              }
              byte[] existingData = Files.readAllBytes(file.toPath());
              if (!Arrays.equals(bundledData, existingData)) {
                return true;
              }
            }
          } catch (Exception ignored) {
            // Keep existing file if reading fails
          }
        }
      }
    }
    return false;
  }

  public void backfillDefaults() {
    for (DefaultAsset asset : DEFAULT_IMAGE_ASSETS) {
      if (isAssetMissingOrFileMissing(asset.id, asset.displayName)) {
        try {
          byte[] data = readResource("/defaults/" + asset.filename);
          assetService.saveAsset(asset.id, asset.displayName, "image", data);
        } catch (Exception e) {
          logger.error("Failed to backfill asset {}", asset.filename, e);
        }
      }
    }
    Map<String, String> audioUrls = new HashMap<>();
    for (DefaultAsset asset : DEFAULT_AUDIO_ASSETS) {
      if (isAssetMissingOrFileMissing(asset.id, asset.displayName)) {
        try {
          byte[] data = readResource("/defaults/" + asset.filename);
          AssetMessage saved = assetService.saveAsset(asset.id, asset.displayName, "audio", data);
          audioUrls.put(asset.id, saved.getUrl());
        } catch (Exception e) {
          logger.error("Failed to backfill asset {}", asset.filename, e);
        }
      } else {
        AssetMessage existing = assetService.getAssetById(asset.id);
        audioUrls.put(asset.id, existing.getUrl());
      }
    }

    backfillAudioSetDefaults(audioUrls);
    backfillFuelGaugeDefaults();
    backfillFuelGaugeStyles();
    cleanupLegacyDuplicates();
  }

  public int cleanupLegacyDuplicates() {
    return new LegacyAssetCleanupService(assetService).cleanupLegacyDuplicates();
  }

  private void backfillAudioSetDefaults(Map<String, String> audioUrls) {
    String[][] countdownSpec = {
      {"5.0", "Countdown 5", "default_countdown_5"},
      {"4.0", "Countdown 4", "default_countdown_4"},
      {"3.0", "Countdown 3", "default_countdown_3"},
      {"2.0", "Countdown 2", "default_countdown_2"},
      {"1.0", "Countdown 1", "default_countdown_1"},
      {"0.0", "Countdown Go", "default_countdown_go"}
    };
    List<SaveAudioSetEntry> countdownEntries = new ArrayList<>();
    for (String[] spec : countdownSpec) {
      String url = audioUrls.get(spec[2]);
      if (url != null) {
        countdownEntries.add(
            SaveAudioSetEntry.newBuilder()
                .setTimeSeconds(Float.parseFloat(spec[0]))
                .setName(spec[1])
                .setUrl(url)
                .setType("preset")
                .setTriggerMode("remaining")
                .build());
      }
    }
    if (assetService.getAssetById("default_countdown") == null && !countdownEntries.isEmpty()) {
      try {
        assetService.saveAudioSet("default_countdown", "Default Countdown", countdownEntries);
        logger.info("Backfilled default countdown audio set with ID default_countdown");
      } catch (Exception e) {
        logger.error("Failed to backfill default countdown audio set", e);
      }
    }

    String[][] slSpec = {
      {"300.0", "5 Minutes", "default_seconds_left_300"},
      {"240.0", "4 Minutes", "default_seconds_left_240"},
      {"180.0", "3 Minutes", "default_seconds_left_180"},
      {"120.0", "2 Minutes", "default_seconds_left_120"},
      {"60.0", "1 Minute", "default_seconds_left_60"},
      {"30.0", "30 Seconds", "default_seconds_left_30"},
      {"25.0", "25 Seconds", "default_seconds_left_25"},
      {"20.0", "20 Seconds", "default_seconds_left_20"},
      {"15.0", "15 Seconds", "default_seconds_left_15"},
      {"10.0", "10 Seconds", "default_seconds_left_10"},
      {"5.0", "5 Seconds", "default_seconds_left_5"}
    };
    List<SaveAudioSetEntry> secondsLeftEntries = new ArrayList<>();
    for (String[] spec : slSpec) {
      String url = audioUrls.get(spec[2]);
      if (url != null) {
        secondsLeftEntries.add(
            SaveAudioSetEntry.newBuilder()
                .setTimeSeconds(Float.parseFloat(spec[0]))
                .setName(spec[1])
                .setUrl(url)
                .setType("preset")
                .setTriggerMode("remaining")
                .build());
      }
    }
    if (assetService.getAssetById("default_seconds_left") == null
        && !secondsLeftEntries.isEmpty()) {
      try {
        assetService.saveAudioSet(
            "default_seconds_left", "Default Seconds Left", secondsLeftEntries);
        logger.info("Backfilled default seconds left audio set with ID default_seconds_left");
      } catch (Exception e) {
        logger.error("Failed to backfill default seconds left audio set", e);
      }
    }

    backfillLapsLeftAudioSetDefaults();
    backfillAutoStartAudioSetDefaults();
    backfillAutoAdvanceAudioSetDefaults();
    backfillFuelLevelAudioSetDefaults(audioUrls);
  }

  private void backfillAutoStartAudioSetDefaults() {
    String[][] autoStartSpec = {
      {"600.0", "Heat starts in 10 minutes", "Heat starts in 10 minutes", "600"},
      {"300.0", "Heat starts in 5 minutes", "Heat starts in 5 minutes", "300"},
      {"180.0", "Heat starts in 3 minutes", "Heat starts in 3 minutes", "180"},
      {"60.0", "Heat Starts in 1 minute", "Heat Starts in 1 minute", "60"},
      {"30.0", "Heat Starts in 30 seconds", "Heat Starts in 30 seconds", "30"},
      {"10.0", "Heat Starts in 10 seconds", "Heat Starts in 10 seconds", "10"}
    };
    List<SaveAudioSetEntry> autoStartEntries = new ArrayList<>();
    for (String[] spec : autoStartSpec) {
      autoStartEntries.add(
          SaveAudioSetEntry.newBuilder()
              .setTimeSeconds(Float.parseFloat(spec[0]))
              .setName(spec[1])
              .setType("tts")
              .setText(spec[2])
              .setPercentage(Integer.parseInt(spec[3]))
              .setTriggerMode("remaining")
              .build());
    }
    if (assetService.getAssetById("default_auto_start") == null && !autoStartEntries.isEmpty()) {
      try {
        assetService.saveAudioSet("default_auto_start", "Default Auto Start", autoStartEntries);
        logger.info("Backfilled default auto start audio set with ID default_auto_start");
      } catch (Exception e) {
        logger.error("Failed to backfill default auto start audio set", e);
      }
    }
  }

  private void backfillAutoAdvanceAudioSetDefaults() {
    String[][] autoAdvanceSpec = {
      {"600.0", "Heat advances in 10 minutes", "Heat advances in 10 minutes", "600"},
      {"300.0", "Heat advances in 5 minutes", "Heat advances in 5 minutes", "300"},
      {"180.0", "Heat advances in 3 minutes", "Heat advances in 3 minutes", "180"},
      {"60.0", "Heat advances in 1 minute", "Heat advances in 1 minute", "60"},
      {"30.0", "Heat advances in 30 seconds", "Heat advances in 30 seconds", "30"},
      {"10.0", "Heat advances in 10 seconds", "Heat advances in 10 seconds", "10"}
    };
    List<SaveAudioSetEntry> autoAdvanceEntries = new ArrayList<>();
    for (String[] spec : autoAdvanceSpec) {
      autoAdvanceEntries.add(
          SaveAudioSetEntry.newBuilder()
              .setTimeSeconds(Float.parseFloat(spec[0]))
              .setName(spec[1])
              .setType("tts")
              .setText(spec[2])
              .setPercentage(Integer.parseInt(spec[3]))
              .setTriggerMode("remaining")
              .build());
    }
    if (assetService.getAssetById("default_auto_advance") == null
        && !autoAdvanceEntries.isEmpty()) {
      try {
        assetService.saveAudioSet(
            "default_auto_advance", "Default Auto Advance", autoAdvanceEntries);
        logger.info("Backfilled default auto advance audio set with ID default_auto_advance");
      } catch (Exception e) {
        logger.error("Failed to backfill default auto advance audio set", e);
      }
    }
  }

  private void backfillLapsLeftAudioSetDefaults() {
    String[][] lapsSpec = {
      {"20.0", "20 laps to go", "20 laps to go", "20"},
      {"10.0", "10 laps to go", "10 laps to go", "10"},
      {"5.0", "5 laps to go", "5 laps to go", "5"},
      {"1.0", "Final Lap", "Final Lap", "1"}
    };
    List<SaveAudioSetEntry> lapsLeftEntries = new ArrayList<>();
    for (String[] spec : lapsSpec) {
      lapsLeftEntries.add(
          SaveAudioSetEntry.newBuilder()
              .setTimeSeconds(Float.parseFloat(spec[0]))
              .setName(spec[1])
              .setType("tts")
              .setText(spec[2])
              .setPercentage(Integer.parseInt(spec[3]))
              .setTriggerMode("remaining")
              .build());
    }
    if (assetService.getAssetById("default_laps_left") == null && !lapsLeftEntries.isEmpty()) {
      try {
        assetService.saveAudioSet("default_laps_left", "Default Laps Left", lapsLeftEntries);
        logger.info("Backfilled default laps left audio set with ID default_laps_left");
      } catch (Exception e) {
        logger.error("Failed to backfill default laps left audio set", e);
      }
    }
  }

  private void backfillFuelLevelAudioSetDefaults(Map<String, String> audioUrls) {
    String[][] fuelSpec = {
      {"0.0", "Fuel Empty", "default_fuel_empty", "0"},
      {"10.0", "Fuel Low", "default_fuel_low", "10"},
      {"100.0", "Fuel Full", "default_fuel_full", "100"}
    };
    List<SaveAudioSetEntry> fuelEntries = new ArrayList<>();
    for (String[] spec : fuelSpec) {
      String url = audioUrls.get(spec[2]);
      if (url != null) {
        fuelEntries.add(
            SaveAudioSetEntry.newBuilder()
                .setTimeSeconds(Float.parseFloat(spec[0]))
                .setName(spec[1])
                .setUrl(url)
                .setType("preset")
                .setPercentage(Integer.parseInt(spec[3]))
                .setTriggerMode("remaining")
                .build());
      }
    }
    if (assetService.getAssetById("default_fuel_level") == null && !fuelEntries.isEmpty()) {
      try {
        assetService.saveAudioSet("default_fuel_level", "Default Fuel Level", fuelEntries);
        logger.info("Backfilled default fuel level audio set with ID default_fuel_level");
      } catch (Exception e) {
        logger.error("Failed to backfill default fuel level audio set", e);
      }
    }
  }

  private void backfillFuelGaugeDefaults() {
    List<SaveImageSetEntry> fuelSetEntries = new ArrayList<>();
    for (FuelDefaultAsset asset : DEFAULT_FUEL_IMAGE_ASSETS) {
      if (isAssetMissingOrFileMissing(asset.id, asset.displayName)) {
        try {
          byte[] data = readResource("/defaults/" + asset.filename);
          AssetMessage saved = assetService.saveAsset(asset.id, asset.displayName, "image", data);
          fuelSetEntries.add(
              SaveImageSetEntry.newBuilder()
                  .setUrl(saved.getUrl())
                  .setName(asset.displayName)
                  .setPercentage(asset.percentage)
                  .build());
        } catch (Exception e) {
          logger.error("Failed to backfill fuel asset {}", asset.filename, e);
        }
      } else {
        AssetMessage existing = assetService.getAssetById(asset.id);
        fuelSetEntries.add(
            SaveImageSetEntry.newBuilder()
                .setUrl(existing.getUrl())
                .setName(asset.displayName)
                .setPercentage(asset.percentage)
                .build());
      }
    }

    if (assetService.getAssetById("default_fuel_gauge") == null && !fuelSetEntries.isEmpty()) {
      try {
        assetService.saveImageSet("default_fuel_gauge", "Default Fuel Gauge", fuelSetEntries);
        logger.info("Backfilled default fuel gauge image set with ID default_fuel_gauge");
      } catch (Exception e) {
        logger.error("Failed to backfill default fuel gauge image set", e);
      }
    }
  }

  /** The RC AI fuel gauges (Dial, Tank, Ring) as image sets, made from their pictures. */
  private void backfillFuelGaugeStyles() {
    for (String[] style : FUEL_GAUGE_STYLES) {
      String setId = fuelStyleSetId(style[0]);
      if (assetService.getAssetById(setId) != null) {
        continue;
      }
      List<SaveImageSetEntry> entries = new ArrayList<>();
      for (int pct = 100; pct >= 0; pct -= 10) {
        AssetMessage image = assetService.getAssetById(fuelStyleAssetId(style[0], pct));
        if (image == null) {
          continue;
        }
        entries.add(
            SaveImageSetEntry.newBuilder()
                .setUrl(image.getUrl())
                .setName(image.getName())
                .setPercentage(pct)
                .build());
      }
      if (entries.isEmpty()) {
        continue;
      }
      try {
        assetService.saveImageSet(setId, "Fuel Gauge (" + style[1] + ")", entries);
        logger.info("Backfilled fuel gauge image set {}", setId);
      } catch (Exception e) {
        logger.error("Failed to backfill fuel gauge image set {}", setId, e);
      }
    }
  }

  public static DefaultAsset getDefaultAssetById(String id) {
    if (id == null) {
      return null;
    }
    for (DefaultAsset asset : DEFAULT_IMAGE_ASSETS) {
      if (id.equals(asset.id)) {
        return asset;
      }
    }
    for (FuelDefaultAsset asset : DEFAULT_FUEL_IMAGE_ASSETS) {
      if (id.equals(asset.id)) {
        return asset;
      }
    }
    for (DefaultAsset asset : DEFAULT_AUDIO_ASSETS) {
      if (id.equals(asset.id)) {
        return asset;
      }
    }
    return null;
  }

  private byte[] readResource(String path) throws IOException {
    try (InputStream is = getClass().getResourceAsStream(path)) {
      if (is == null) {
        throw new IOException("Resource not found: " + path);
      }
      ByteArrayOutputStream buffer = new ByteArrayOutputStream();
      int nRead;
      byte[] data = new byte[1024];
      while ((nRead = is.read(data, 0, data.length)) != -1) {
        buffer.write(data, 0, nRead);
      }
      buffer.flush();
      return buffer.toByteArray();
    }
  }
}
