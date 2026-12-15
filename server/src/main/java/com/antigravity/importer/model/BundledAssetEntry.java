package com.antigravity.importer.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.List;

/** One asset referenced by an exported package (image, audio, image_set, or audio_set). */
@JsonIgnoreProperties(ignoreUnknown = true)
public class BundledAssetEntry {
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

  public BundledAssetEntry() {}

  @JsonCreator
  public BundledAssetEntry(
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

  @JsonProperty("is_default")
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
