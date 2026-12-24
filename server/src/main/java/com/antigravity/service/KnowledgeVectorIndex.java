package com.antigravity.service;

import com.antigravity.models.AssistantDtos.KnowledgeVectorBundle;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Decodes quantized int8 KB vectors and computes in-memory cosine similarity alongside an LRU cache
 * for recent query embeddings.
 */
public final class KnowledgeVectorIndex {

  private final String model;
  private final int dimensions;
  private final String generatedAt;
  private final Map<String, byte[]> vectors;

  private KnowledgeVectorIndex(
      String model, int dimensions, String generatedAt, Map<String, byte[]> vectors) {
    this.model = model;
    this.dimensions = dimensions;
    this.generatedAt = generatedAt;
    this.vectors = vectors;
  }

  public static KnowledgeVectorIndex fromBundle(KnowledgeVectorBundle bundle) {
    if (bundle == null || bundle.dimensions <= 0 || bundle.vectors == null) {
      return null;
    }
    Map<String, byte[]> decoded = new HashMap<>();
    for (Map.Entry<String, String> entry : bundle.vectors.entrySet()) {
      String id = entry.getKey();
      String b64 = entry.getValue();
      if (id == null || b64 == null || b64.isEmpty()) {
        continue;
      }
      try {
        byte[] bytes = Base64.getDecoder().decode(b64);
        if (bytes.length == bundle.dimensions) {
          decoded.put(id, bytes);
        }
      } catch (IllegalArgumentException ignored) {
        // Ignore malformed vector entries rather than failing KB search.
      }
    }
    if (decoded.isEmpty()) {
      return null;
    }
    return new KnowledgeVectorIndex(bundle.model, bundle.dimensions, bundle.generatedAt, decoded);
  }

  public String getModel() {
    return model;
  }

  public int getDimensions() {
    return dimensions;
  }

  public String getGeneratedAt() {
    return generatedAt;
  }

  public int size() {
    return vectors.size();
  }

  /** Returns normalized cosine similarity in [0.0, 1.0] or 0.0 if unavailable/non-positive. */
  public double cosineSimilarity(float[] queryVector, String chunkId) {
    if (queryVector == null || queryVector.length != dimensions || chunkId == null) {
      return 0.0;
    }
    byte[] chunkVec = vectors.get(chunkId);
    if (chunkVec == null || chunkVec.length != dimensions) {
      return 0.0;
    }
    double dot = 0.0;
    double qNormSq = 0.0;
    double cNormSq = 0.0;
    for (int i = 0; i < dimensions; i++) {
      double q = queryVector[i];
      double c = chunkVec[i];
      dot += q * c;
      qNormSq += q * q;
      cNormSq += c * c;
    }
    if (dot <= 0.0 || qNormSq <= 0.0 || cNormSq <= 0.0) {
      return 0.0;
    }
    return Math.min(1.0, dot / (Math.sqrt(qNormSq) * Math.sqrt(cNormSq)));
  }

  /** Parses the `vector` float array from `/api/assistant/embed` JSON output. */
  public static float[] parseEmbedVector(String jsonBody, ObjectMapper mapper) {
    if (jsonBody == null || jsonBody.trim().isEmpty() || mapper == null) {
      return null;
    }
    try {
      JsonNode root = mapper.readTree(jsonBody);
      JsonNode vecNode = root.path("vector");
      if (!vecNode.isArray() || vecNode.size() == 0) {
        return null;
      }
      float[] out = new float[vecNode.size()];
      for (int i = 0; i < out.length; i++) {
        out[i] = (float) vecNode.get(i).asDouble(0.0);
      }
      return out;
    } catch (Exception ignored) {
      return null;
    }
  }

  /** Thread-safe bounded LRU cache for recent query vectors. */
  public static final class QueryVectorCache {
    private final Map<String, float[]> cache;

    public QueryVectorCache(int maxEntries) {
      final int cap = Math.max(8, maxEntries);
      this.cache =
          Collections.synchronizedMap(
              new LinkedHashMap<String, float[]>(cap + 1, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, float[]> eldest) {
                  return size() > cap;
                }
              });
    }

    public float[] get(String key) {
      return key != null ? cache.get(key) : null;
    }

    public void put(String key, float[] value) {
      if (key != null && value != null && value.length > 0) {
        cache.put(key, value);
      }
    }
  }
}
