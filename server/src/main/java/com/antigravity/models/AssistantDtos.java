package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Data transfer objects for the Knowledge Base and built-in AI Assistant. */
public final class AssistantDtos {

  private AssistantDtos() {}

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class KnowledgeChunk {
    public String id;
    public String title;
    public String content;
    public String sourceType;
    public String sourceName;
    public String sourceScope;
    public String page;
    public String url;
    public double priority = 1.0;
    public String minVersion = "1.0.0";
    public String maxVersion;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class ProposedChange {
    public String path;
    public Object value;
    public String reason;

    public ProposedChange() {}

    public ProposedChange(String path, Object value, String reason) {
      this.path = path;
      this.value = value;
      this.reason = reason;
    }
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class KnowledgeRecipe {
    public String id;
    public String page;
    public String minVersion = "1.0.0";
    public String maxVersion;
    public String title;
    public String description;
    public List<String> tags = new ArrayList<>();
    public List<ProposedChange> changes = new ArrayList<>();
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class KnowledgeBundle {
    public int schemaVersion = 1;
    public String locale = "en";
    public String generatedAt;
    public String appVersion;
    public List<KnowledgeChunk> chunks = new ArrayList<>();
    public List<KnowledgeRecipe> recipes = new ArrayList<>();
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class LocaleManifestEntry {
    public String file;
    public String sha256;
    public int chunkCount;
    public int recipeCount;
    public String vectorFile;
    public String vectorSha256;
    public String embedModel;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class KnowledgeVectorBundle {
    public int schemaVersion = 1;
    public String locale = "en";
    public String model;
    public int dimensions;
    public String generatedAt;
    public Map<String, String> vectors = new HashMap<>();
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class KnowledgeManifest {
    public int schemaVersion = 1;
    public String generatedAt;
    public String appVersion;
    public Map<String, LocaleManifestEntry> locales;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AllowedFieldSpec {
    public String path;
    public String type;
    public String label;
    public List<String> enumValues;
    public Double min;
    public Double max;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class UiTargetSpec {
    public String id;
    public String sectionId;
    public String label;
    public String path;
    public String keywords;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AssistantAskRequest {
    public String question;
    public String page;
    public String locale = "en";
    public String appVersion;
    public Map<String, Object> editorState;
    public List<AllowedFieldSpec> allowedFields = new ArrayList<>();
    public List<UiTargetSpec> uiTargets = new ArrayList<>();
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AssistantCitation {
    public String title;
    public String sourceName;
    public String sourceScope;
    public String url;
    public String snippet;

    public AssistantCitation() {}

    public AssistantCitation(
        String title, String sourceName, String sourceScope, String url, String snippet) {
      this.title = title;
      this.sourceName = sourceName;
      this.sourceScope = sourceScope;
      this.url = url;
      this.snippet = snippet;
    }
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AssistantAskResponse {
    public String answer;
    public String modeUsed;
    public String fallbackReason;
    public boolean createNew = false;
    public boolean fullTour = false;
    public List<ProposedChange> proposedChanges = new ArrayList<>();
    public List<String> helpStepIds = new ArrayList<>();
    public String navigateTo;
    public List<AssistantCitation> citations = new ArrayList<>();
    public List<KnowledgeRecipe> matchedRecipes = new ArrayList<>();
    public Integer remainingQuota;
    public Integer dailyLimit;
    public boolean quotaUnlimited;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AssistantSettings {
    public String providerMode = "HYBRID";
    public String communityHubUrl;
    public String kbBaseUrl;
    public String apiKey;
    public String model;
    public String ollamaUrl = "http://localhost:11434";
    public boolean autoUpdateKb = true;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AssistantSettingsView {
    public String providerMode;
    public String communityHubUrl;
    public String kbBaseUrl;
    public boolean hasApiKey;
    public String model;
    public String ollamaUrl;
    public boolean autoUpdateKb;
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class AssistantStatusResponse {
    public String kbSource;
    public String kbGeneratedAt;
    public String kbAppVersion;
    public int chunkCount;
    public int recipeCount;
    public String providerMode;
    public boolean hasApiKey;
    public String lastRefreshError;
    public boolean communityOnline;
    public Integer remainingQuota;
    public Integer dailyQuotaLimit;
    public boolean quotaUnlimited;
  }
}
