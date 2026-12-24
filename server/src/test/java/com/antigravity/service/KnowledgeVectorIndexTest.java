package com.antigravity.service;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import com.antigravity.models.AssistantDtos.KnowledgeVectorBundle;
import com.antigravity.service.KnowledgeVectorIndex.QueryVectorCache;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Base64;
import java.util.HashMap;
import org.junit.Test;

public class KnowledgeVectorIndexTest {

  private final ObjectMapper mapper = new ObjectMapper();

  private static String encodeBytes(byte... values) {
    return Base64.getEncoder().encodeToString(values);
  }

  @Test
  public void testFromBundleRejectsInvalidAndEmptyInputs() {
    assertNull(KnowledgeVectorIndex.fromBundle(null));

    KnowledgeVectorBundle zeroDims = new KnowledgeVectorBundle();
    zeroDims.dimensions = 0;
    zeroDims.vectors.put("c1", encodeBytes((byte) 1, (byte) 2));
    assertNull(KnowledgeVectorIndex.fromBundle(zeroDims));

    KnowledgeVectorBundle nullVectors = new KnowledgeVectorBundle();
    nullVectors.dimensions = 2;
    nullVectors.vectors = null;
    assertNull(KnowledgeVectorIndex.fromBundle(nullVectors));

    KnowledgeVectorBundle badEntries = new KnowledgeVectorBundle();
    badEntries.dimensions = 3;
    badEntries.vectors = new HashMap<>();
    badEntries.vectors.put(null, encodeBytes((byte) 1, (byte) 2, (byte) 3));
    badEntries.vectors.put("empty", "");
    badEntries.vectors.put("malformed", "%%%not-base64%%%");
    badEntries.vectors.put("wrong_len", encodeBytes((byte) 1, (byte) 2));
    assertNull(KnowledgeVectorIndex.fromBundle(badEntries));
  }

  @Test
  public void testFromBundleAndCosineSimilarityComputation() {
    KnowledgeVectorBundle bundle = new KnowledgeVectorBundle();
    bundle.model = "@cf/baai/bge-m3";
    bundle.dimensions = 3;
    bundle.generatedAt = "2026-12-23T00:00:00Z";
    bundle.vectors.put("match", encodeBytes((byte) 100, (byte) 0, (byte) 0));
    bundle.vectors.put("ortho", encodeBytes((byte) 0, (byte) 100, (byte) 0));
    bundle.vectors.put("opposite", encodeBytes((byte) -100, (byte) 0, (byte) 0));
    bundle.vectors.put("zero", encodeBytes((byte) 0, (byte) 0, (byte) 0));
    bundle.vectors.put("bad_len", encodeBytes((byte) 10, (byte) 10));

    KnowledgeVectorIndex index = KnowledgeVectorIndex.fromBundle(bundle);
    assertNotNull(index);
    assertEquals("@cf/baai/bge-m3", index.getModel());
    assertEquals(3, index.getDimensions());
    assertEquals("2026-12-23T00:00:00Z", index.getGeneratedAt());
    assertEquals(4, index.size());

    float[] query = new float[] {1.0f, 0.0f, 0.0f};
    assertEquals(1.0, index.cosineSimilarity(query, "match"), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(query, "ortho"), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(query, "opposite"), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(query, "zero"), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(query, "missing"), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(query, null), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(new float[] {1.0f, 0.0f}, "match"), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(null, "match"), 0.0001);
    assertEquals(0.0, index.cosineSimilarity(new float[] {0.0f, 0.0f, 0.0f}, "match"), 0.0001);
  }

  @Test
  public void testParseEmbedVectorHandlesValidAndMalformedJson() {
    assertNull(KnowledgeVectorIndex.parseEmbedVector(null, mapper));
    assertNull(KnowledgeVectorIndex.parseEmbedVector("   ", mapper));
    assertNull(KnowledgeVectorIndex.parseEmbedVector("{\"vector\":[1]}", null));
    assertNull(KnowledgeVectorIndex.parseEmbedVector("not json", mapper));
    assertNull(KnowledgeVectorIndex.parseEmbedVector("{\"vector\":[]}", mapper));
    assertNull(KnowledgeVectorIndex.parseEmbedVector("{\"other\":123}", mapper));

    float[] parsed =
        KnowledgeVectorIndex.parseEmbedVector("{\"vector\":[0.25, -0.5, 1.0]}", mapper);
    assertNotNull(parsed);
    assertArrayEquals(new float[] {0.25f, -0.5f, 1.0f}, parsed, 0.0001f);
  }

  @Test
  public void testQueryVectorCacheEvictionAndGuards() {
    QueryVectorCache cache = new QueryVectorCache(2);
    // Floor is 8 entries so entries 0..7 fit, inserting 8 evicts entry 0 (access-ordered LRU).
    cache.put(null, new float[] {1.0f});
    cache.put("empty", new float[0]);
    cache.put("nullVec", null);
    assertNull(cache.get(null));
    assertNull(cache.get("empty"));

    for (int i = 0; i < 8; i++) {
      cache.put("k" + i, new float[] {i});
    }
    // Touch k0 so k1 becomes least-recently-used.
    assertNotNull(cache.get("k0"));
    cache.put("k8", new float[] {8});

    assertNotNull(cache.get("k0"));
    assertNull(cache.get("k1"));
    assertNotNull(cache.get("k8"));
  }
}
