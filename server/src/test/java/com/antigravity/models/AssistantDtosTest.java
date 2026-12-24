package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AssistantDtos.AllowedFieldSpec;
import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantCitation;
import com.antigravity.models.AssistantDtos.AssistantSettings;
import com.antigravity.models.AssistantDtos.AssistantSettingsView;
import com.antigravity.models.AssistantDtos.AssistantStatusResponse;
import com.antigravity.models.AssistantDtos.KnowledgeBundle;
import com.antigravity.models.AssistantDtos.KnowledgeChunk;
import com.antigravity.models.AssistantDtos.KnowledgeManifest;
import com.antigravity.models.AssistantDtos.KnowledgeRecipe;
import com.antigravity.models.AssistantDtos.KnowledgeVectorBundle;
import com.antigravity.models.AssistantDtos.LocaleManifestEntry;
import com.antigravity.models.AssistantDtos.ProposedChange;
import com.antigravity.models.AssistantDtos.UiTargetSpec;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Collections;
import org.junit.Test;

public class AssistantDtosTest {

  private final ObjectMapper mapper = new ObjectMapper();

  @Test
  public void testConstructorsAndDefaults() {
    KnowledgeChunk chunk = new KnowledgeChunk();
    assertEquals(1.0, chunk.priority, 0.0001);
    assertEquals("1.0.0", chunk.minVersion);
    assertNull(chunk.maxVersion);

    ProposedChange emptyChange = new ProposedChange();
    assertNull(emptyChange.path);

    ProposedChange change = new ProposedChange("min_lap_time", 2.5, "Debounce");
    assertEquals("min_lap_time", change.path);
    assertEquals(2.5, change.value);
    assertEquals("Debounce", change.reason);

    KnowledgeRecipe recipe = new KnowledgeRecipe();
    assertEquals("1.0.0", recipe.minVersion);
    assertTrue(recipe.tags.isEmpty());
    assertTrue(recipe.changes.isEmpty());

    KnowledgeBundle bundle = new KnowledgeBundle();
    assertEquals(1, bundle.schemaVersion);
    assertEquals("en", bundle.locale);
    assertTrue(bundle.chunks.isEmpty());
    assertTrue(bundle.recipes.isEmpty());

    KnowledgeVectorBundle vecBundle = new KnowledgeVectorBundle();
    assertEquals(1, vecBundle.schemaVersion);
    assertEquals("en", vecBundle.locale);
    assertTrue(vecBundle.vectors.isEmpty());

    AssistantAskRequest req = new AssistantAskRequest();
    assertEquals("en", req.locale);
    assertTrue(req.allowedFields.isEmpty());
    assertTrue(req.uiTargets.isEmpty());

    AssistantCitation emptyCitation = new AssistantCitation();
    assertNull(emptyCitation.title);

    AssistantCitation citation =
        new AssistantCitation("Race Editor", "Help Center", "rc2_docs", "/help/", "Snippet");
    assertEquals("Race Editor", citation.title);
    assertEquals("Help Center", citation.sourceName);
    assertEquals("rc2_docs", citation.sourceScope);
    assertEquals("/help/", citation.url);
    assertEquals("Snippet", citation.snippet);

    AssistantAskResponse resp = new AssistantAskResponse();
    assertFalse(resp.createNew);
    assertFalse(resp.fullTour);
    assertFalse(resp.quotaUnlimited);
    assertTrue(resp.proposedChanges.isEmpty());
    assertTrue(resp.helpStepIds.isEmpty());
    assertTrue(resp.citations.isEmpty());
    assertTrue(resp.matchedRecipes.isEmpty());

    AssistantSettings settings = new AssistantSettings();
    assertEquals("HYBRID", settings.providerMode);
    assertEquals("http://localhost:11434", settings.ollamaUrl);
    assertTrue(settings.autoUpdateKb);
  }

  @Test
  public void testJacksonIgnoresUnknownPropertiesAcrossDtos() throws Exception {
    KnowledgeManifest manifest =
        mapper.readValue(
            "{\"schemaVersion\":2,\"generatedAt\":\"2026-12-23\",\"appVersion\":\"2.0.0\","
                + "\"locales\":{\"en\":{\"file\":\"kb-en.json\",\"chunkCount\":5,\"unknownNested\":true}},"
                + "\"extraField\":\"ignored\"}",
            KnowledgeManifest.class);
    assertEquals(2, manifest.schemaVersion);
    assertEquals("2.0.0", manifest.appVersion);
    LocaleManifestEntry en = manifest.locales.get("en");
    assertNotNull(en);
    assertEquals("kb-en.json", en.file);
    assertEquals(5, en.chunkCount);

    AllowedFieldSpec field =
        mapper.readValue(
            "{\"path\":\"heat_scoring.finish_method\",\"type\":\"string\",\"min\":1.0,\"max\":99.0,\"extra\":1}",
            AllowedFieldSpec.class);
    assertEquals("heat_scoring.finish_method", field.path);
    assertEquals(Double.valueOf(1.0), field.min);
    assertEquals(Double.valueOf(99.0), field.max);

    UiTargetSpec target =
        mapper.readValue(
            "{\"id\":\"finish-method\",\"sectionId\":\"scoring\",\"label\":\"Finish Method\",\"unknown\":true}",
            UiTargetSpec.class);
    assertEquals("finish-method", target.id);

    AssistantSettingsView view =
        mapper.readValue(
            "{\"providerMode\":\"LOCAL_ONLY\",\"hasApiKey\":false,\"autoUpdateKb\":true,\"unused\":123}",
            AssistantSettingsView.class);
    assertEquals("LOCAL_ONLY", view.providerMode);
    assertFalse(view.hasApiKey);
    assertTrue(view.autoUpdateKb);

    AssistantStatusResponse status =
        mapper.readValue(
            "{\"kbSource\":\"packaged_fallback\",\"chunkCount\":42,\"communityOnline\":true,"
                + "\"quotaUnlimited\":false,\"extra\":\"x\"}",
            AssistantStatusResponse.class);
    assertEquals("packaged_fallback", status.kbSource);
    assertEquals(42, status.chunkCount);
    assertTrue(status.communityOnline);
    assertEquals(Collections.emptyList(), new AssistantAskResponse().citations);
  }
}
