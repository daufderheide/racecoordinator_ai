package com.antigravity.importer.model;

import com.antigravity.models.Theme;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Serializable package envelope for exporting and importing themes with bundled assets. */
@JsonIgnoreProperties(ignoreUnknown = true)
public class ThemePackage {

  @JsonProperty("format_version")
  private int formatVersion = 1;

  @JsonProperty("package_type")
  private String packageType = "THEME";

  @JsonProperty("created_by_app_version")
  private String createdByAppVersion = "";

  @JsonProperty("theme")
  private Theme theme;

  @JsonProperty("ui_name")
  private String uiName;

  @JsonProperty("driver_station_theme_name")
  private String driverStationThemeName;

  @JsonProperty("driver_view_theme_name")
  private String driverViewThemeName;

  @JsonProperty("companion_theme_names")
  private Map<String, String> companionThemeNames = new LinkedHashMap<>();

  @JsonProperty("window_theme_names")
  private Map<String, String> windowThemeNames = new LinkedHashMap<>();

  @JsonProperty("assets")
  private List<ThemeAssetEntry> assets = new ArrayList<>();

  public ThemePackage() {}

  public ThemePackage(
      Integer formatVersion,
      String packageType,
      String createdByAppVersion,
      Theme theme,
      String uiName,
      String driverStationThemeName,
      String driverViewThemeName,
      Map<String, String> companionThemeNames,
      List<ThemeAssetEntry> assets) {
    this(
        formatVersion,
        packageType,
        createdByAppVersion,
        theme,
        uiName,
        driverStationThemeName,
        driverViewThemeName,
        companionThemeNames,
        null,
        assets);
  }

  @JsonCreator
  public ThemePackage(
      @JsonProperty("format_version") Integer formatVersion,
      @JsonProperty("package_type") String packageType,
      @JsonProperty("created_by_app_version") String createdByAppVersion,
      @JsonProperty("theme") Theme theme,
      @JsonProperty("ui_name") String uiName,
      @JsonProperty("driver_station_theme_name") String driverStationThemeName,
      @JsonProperty("driver_view_theme_name") String driverViewThemeName,
      @JsonProperty("companion_theme_names") Map<String, String> companionThemeNames,
      @JsonProperty("window_theme_names") Map<String, String> windowThemeNames,
      @JsonProperty("assets") List<ThemeAssetEntry> assets) {
    this.formatVersion = formatVersion != null ? formatVersion : 1;
    this.packageType = packageType != null ? packageType : "THEME";
    this.createdByAppVersion = createdByAppVersion != null ? createdByAppVersion : "";
    this.theme = theme;
    this.uiName = uiName;
    this.driverStationThemeName = driverStationThemeName;
    this.driverViewThemeName = driverViewThemeName;
    this.companionThemeNames =
        companionThemeNames != null
            ? new LinkedHashMap<>(companionThemeNames)
            : new LinkedHashMap<>();
    this.windowThemeNames =
        windowThemeNames != null ? new LinkedHashMap<>(windowThemeNames) : new LinkedHashMap<>();
    this.assets = assets != null ? new ArrayList<>(assets) : new ArrayList<>();
  }

  public int getFormatVersion() {
    return formatVersion;
  }

  public String getPackageType() {
    return packageType;
  }

  public String getCreatedByAppVersion() {
    return createdByAppVersion;
  }

  public Theme getTheme() {
    return theme;
  }

  public void setTheme(Theme theme) {
    this.theme = theme;
  }

  public String getUiName() {
    return uiName;
  }

  public String getDriverStationThemeName() {
    return driverStationThemeName;
  }

  public String getDriverViewThemeName() {
    return driverViewThemeName;
  }

  public Map<String, String> getCompanionThemeNames() {
    return companionThemeNames;
  }

  public Map<String, String> getWindowThemeNames() {
    return windowThemeNames;
  }

  public List<ThemeAssetEntry> getAssets() {
    return assets;
  }

  /** One asset referenced by a theme (image, audio, image_set, or audio_set). */
  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class ThemeAssetEntry {
    @JsonProperty("original_id")
    private String originalId;

    @JsonProperty("name")
    private String name;

    @JsonProperty("type")
    private String type;

    @JsonProperty("is_default")
    private boolean isDefault;

    @JsonProperty("zip_entry")
    private String zipEntry;

    @JsonProperty("hash")
    private String hash;

    @JsonProperty("images")
    private List<ImageSetItem> images = new ArrayList<>();

    @JsonProperty("audio_entries")
    private List<AudioSetItem> audioEntries = new ArrayList<>();

    public ThemeAssetEntry() {}

    @JsonCreator
    public ThemeAssetEntry(
        @JsonProperty("original_id") String originalId,
        @JsonProperty("name") String name,
        @JsonProperty("type") String type,
        @JsonProperty("is_default") boolean isDefault,
        @JsonProperty("zip_entry") String zipEntry,
        @JsonProperty("hash") String hash,
        @JsonProperty("images") List<ImageSetItem> images,
        @JsonProperty("audio_entries") List<AudioSetItem> audioEntries) {
      this.originalId = originalId;
      this.name = name;
      this.type = type;
      this.isDefault = isDefault;
      this.zipEntry = zipEntry;
      this.hash = hash;
      this.images = images != null ? new ArrayList<>(images) : new ArrayList<>();
      this.audioEntries = audioEntries != null ? new ArrayList<>(audioEntries) : new ArrayList<>();
    }

    public String getOriginalId() {
      return originalId;
    }

    public String getName() {
      return name;
    }

    public String getType() {
      return type;
    }

    public boolean isDefault() {
      return isDefault;
    }

    public String getZipEntry() {
      return zipEntry;
    }

    public String getHash() {
      return hash;
    }

    public List<ImageSetItem> getImages() {
      return images;
    }

    public List<AudioSetItem> getAudioEntries() {
      return audioEntries;
    }
  }

  /** One entry in an exported image_set asset. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class ImageSetItem {
    @JsonProperty("name")
    private String name;

    @JsonProperty("percentage")
    private int percentage;

    @JsonProperty("zip_entry")
    private String zipEntry;

    @JsonProperty("hash")
    private String hash;

    public ImageSetItem() {}

    @JsonCreator
    public ImageSetItem(
        @JsonProperty("name") String name,
        @JsonProperty("percentage") int percentage,
        @JsonProperty("zip_entry") String zipEntry,
        @JsonProperty("hash") String hash) {
      this.name = name;
      this.percentage = percentage;
      this.zipEntry = zipEntry;
      this.hash = hash;
    }

    public String getName() {
      return name;
    }

    public int getPercentage() {
      return percentage;
    }

    public String getZipEntry() {
      return zipEntry;
    }

    public String getHash() {
      return hash;
    }
  }

  /** One entry in an exported audio_set asset. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AudioSetItem {
    @JsonProperty("name")
    private String name;

    @JsonProperty("time_seconds")
    private float timeSeconds;

    @JsonProperty("type")
    private String type;

    @JsonProperty("text")
    private String text;

    @JsonProperty("percentage")
    private int percentage;

    @JsonProperty("trigger_mode")
    private String triggerMode;

    @JsonProperty("zip_entry")
    private String zipEntry;

    @JsonProperty("hash")
    private String hash;

    public AudioSetItem() {}

    @JsonCreator
    public AudioSetItem(
        @JsonProperty("name") String name,
        @JsonProperty("time_seconds") float timeSeconds,
        @JsonProperty("type") String type,
        @JsonProperty("text") String text,
        @JsonProperty("percentage") int percentage,
        @JsonProperty("trigger_mode") String triggerMode,
        @JsonProperty("zip_entry") String zipEntry,
        @JsonProperty("hash") String hash) {
      this.name = name;
      this.timeSeconds = timeSeconds;
      this.type = type;
      this.text = text;
      this.percentage = percentage;
      this.triggerMode = triggerMode;
      this.zipEntry = zipEntry;
      this.hash = hash;
    }

    public String getName() {
      return name;
    }

    public float getTimeSeconds() {
      return timeSeconds;
    }

    public String getType() {
      return type;
    }

    public String getText() {
      return text;
    }

    public int getPercentage() {
      return percentage;
    }

    public String getTriggerMode() {
      return triggerMode;
    }

    public String getZipEntry() {
      return zipEntry;
    }

    public String getHash() {
      return hash;
    }
  }
}
