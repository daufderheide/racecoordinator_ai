package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AssistantDtos.KnowledgeBundle;
import com.antigravity.models.AssistantDtos.KnowledgeChunk;
import com.antigravity.models.AssistantDtos.KnowledgeManifest;
import com.antigravity.models.AssistantDtos.KnowledgeRecipe;
import com.antigravity.models.AssistantDtos.LocaleManifestEntry;
import com.antigravity.service.KnowledgeBaseService.LoadedBundle;
import com.antigravity.service.KnowledgeBaseService.ScoredChunk;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class KnowledgeBaseServiceTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();
  private final ObjectMapper mapper = new ObjectMapper();

  @Test
  public void testPackagedFallbackLoadsAndSearchesByPriority() {
    KnowledgeBaseService kb = new KnowledgeBaseService(tempFolder.getRoot().toPath());
    LoadedBundle loaded = kb.getBundle("en");
    assertEquals("packaged_fallback", loaded.source);
    assertTrue(loaded.bundle.chunks.size() > 10);

    List<ScoredChunk> results = kb.search("heat rotation fuel", "race-editor", "en", "1.2.0", 5);
    assertFalse(results.isEmpty());
    assertTrue(results.get(0).score > 0);
  }

  @Test
  public void testOnlineRefreshCachesNewerBundleAndPersistsAcrossRestart() throws Exception {
    Path cacheDir = tempFolder.newFolder("kb_cache").toPath();

    KnowledgeChunk remoteChunk = new KnowledgeChunk();
    remoteChunk.id = "remote:1";
    remoteChunk.title = "Custom Remote GitHub Tip";
    remoteChunk.content = "Check track braid conductivity and sensor debounce.";
    remoteChunk.sourceName = "GitHub Issues";
    remoteChunk.sourceScope = "rcai_github_issue";
    remoteChunk.page = "track-editor";
    remoteChunk.priority = 0.8;
    remoteChunk.minVersion = "1.0.0";

    KnowledgeBundle remoteBundle = new KnowledgeBundle();
    remoteBundle.generatedAt = "2099-01-01T00:00:00Z";
    remoteBundle.appVersion = "1.2.0";
    remoteBundle.locale = "en";
    remoteBundle.chunks = Collections.singletonList(remoteChunk);

    KnowledgeManifest manifest = new KnowledgeManifest();
    manifest.generatedAt = "2099-01-01T00:00:00Z";
    manifest.appVersion = "1.2.0";
    LocaleManifestEntry entry = new LocaleManifestEntry();
    entry.file = "kb-en.json";
    entry.chunkCount = 1;
    manifest.locales = new HashMap<>();
    manifest.locales.put("en", entry);

    String manifestJson = mapper.writeValueAsString(manifest);
    String bundleJson = mapper.writeValueAsString(remoteBundle);

    KnowledgeBaseService kb =
        new KnowledgeBaseService(
            cacheDir,
            url -> {
              if (url.endsWith("kb-manifest.json")) {
                return manifestJson;
              }
              if (url.endsWith("kb-en.json")) {
                return bundleJson;
              }
              throw new IOException("Unexpected URL: " + url);
            });

    assertTrue(kb.refreshFromOnline("https://example.test/kb/", "en"));
    assertEquals("cached_online", kb.getBundle("en").source);
    assertTrue(Files.exists(cacheDir.resolve("kb-en.json")));

    // Second instance with offline fetcher still loads cached online bundle
    KnowledgeBaseService offlineKb =
        new KnowledgeBaseService(
            cacheDir,
            url -> {
              throw new IOException("Offline");
            });
    assertEquals("cached_online", offlineKb.getBundle("en").source);
    List<ScoredChunk> hits =
        offlineKb.search("braid conductivity", "track-editor", "en", "1.2.0", 3);
    assertEquals(1, hits.size());
    assertEquals("remote:1", hits.get(0).chunk.id);
  }

  @Test
  public void testVersionCompatibilityFiltersFutureFeatures() {
    assertTrue(KnowledgeBaseService.isVersionCompatible("1.0.0", null, "1.2.0"));
    assertFalse(KnowledgeBaseService.isVersionCompatible("2.0.0", null, "1.2.0"));
    assertFalse(KnowledgeBaseService.isVersionCompatible("1.0.0", "1.1.0", "1.2.0"));
    assertTrue(KnowledgeBaseService.isVersionCompatible("2.0.0", null, "0.0.0_dev"));
  }

  @Test
  public void testRecipeMatchingFiltersByPageAndQuery() {
    KnowledgeBaseService kb = new KnowledgeBaseService(tempFolder.getRoot().toPath());
    List<KnowledgeRecipe> raceRecipes =
        kb.matchRecipes("3 minute timed round robin", "race-editor", "en", "1.2.0", 3);
    assertFalse(raceRecipes.isEmpty());
    assertEquals("race-timed-3min-round-robin", raceRecipes.get(0).id);

    List<KnowledgeRecipe> trackRecipes =
        kb.matchRecipes("4 lane 1:32", "track-editor", "en", "1.2.0", 3);
    assertFalse(trackRecipes.isEmpty());
    assertEquals("track-4lane-132-club", trackRecipes.get(0).id);
  }

  @Test
  public void testProblemReportQueryFindsToolbarReportBugAndRefusesOlderOnlineDowngrade()
      throws Exception {
    Path cacheDir = tempFolder.newFolder("kb_no_downgrade").toPath();
    KnowledgeManifest oldManifest = new KnowledgeManifest();
    oldManifest.generatedAt = "2020-01-01T00:00:00Z";
    LocaleManifestEntry entry = new LocaleManifestEntry();
    entry.file = "kb-en.json";
    oldManifest.locales = Collections.singletonMap("en", entry);
    String oldManifestJson = mapper.writeValueAsString(oldManifest);

    KnowledgeBaseService kb = new KnowledgeBaseService(cacheDir, url -> oldManifestJson);
    assertFalse(kb.refreshFromOnline("https://example.test/kb/", "en"));
    assertEquals("packaged_fallback", kb.getBundle("en").source);

    List<ScoredChunk> hits =
        kb.search("I found a problem, how do I report it?", "team-editor", "en", "1.2.0", 5);
    assertFalse(hits.isEmpty());
    assertTrue(
        hits.stream()
            .anyMatch(
                h ->
                    h.chunk != null
                        && h.chunk.title != null
                        && h.chunk.title.contains("Report a Bug")));
  }

  @Test
  public void testDeletedDefaultRacesFindsDatabaseManagerNotCanvasBackground() {
    KnowledgeBaseService kb = new KnowledgeBaseService(tempFolder.getRoot().toPath());
    List<ScoredChunk> hits =
        kb.search(
            "I deleted my default races, how do I get them back?",
            "raceday-setup",
            "en",
            "1.2.0",
            5);
    assertFalse(hits.isEmpty());
    // The FAQ answer (copy back, rebuild, or Factory Reset) may now come first; it also points
    // to the Database Manager, and the Factory Reset help section is still among the hits.
    assertEquals("database-manager", hits.get(0).chunk.page);
    assertTrue(
        hits.stream()
            .anyMatch(h -> h.chunk.title != null && h.chunk.title.contains("Factory Reset")));
    assertFalse(
        hits.stream()
            .anyMatch(
                h ->
                    h.chunk != null
                        && h.chunk.title != null
                        && h.chunk.title.contains("Canvas Background")));
  }
}
