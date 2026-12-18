package com.antigravity.service;

import com.antigravity.models.AssistantDtos.KnowledgeBundle;
import com.antigravity.models.AssistantDtos.KnowledgeChunk;
import com.antigravity.models.AssistantDtos.KnowledgeManifest;
import com.antigravity.models.AssistantDtos.KnowledgeRecipe;
import com.antigravity.models.AssistantDtos.KnowledgeVectorBundle;
import com.antigravity.models.AssistantDtos.LocaleManifestEntry;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Manages the version-aware Assistant Knowledge Base: 1) Packaged offline fallback inside server
 * resources (/assistant_kb/) 2) Local cache updated periodically from GitHub Pages
 * (assistant-kb/kb-manifest.json) 3) Lightweight local keyword/BM25 retrieval filtered by running
 * app version.
 */
public class KnowledgeBaseService {

  private static final Logger logger = LoggerFactory.getLogger(KnowledgeBaseService.class);

  public static final String DEFAULT_KB_BASE_URL =
      "https://daufderheide.github.io/racecoordinator_ai/assistant-kb/";
  private static final Set<String> SUPPORTED_LOCALES =
      new HashSet<>(Arrays.asList("en", "de", "es", "fr", "it", "nl", "pt"));
  private static final Set<String> STOP_WORDS =
      new HashSet<>(
          Arrays.asList(
              "the", "and", "for", "with", "that", "this", "how", "what", "when", "where", "who",
              "why", "can", "you", "your", "are", "from", "into", "use", "using", "does", "want",
              "did", "not", "but", "all", "any", "has", "have", "had", "was", "were", "will",
              "would", "could", "should", "found", "find", "get", "it", "do", "my", "me", "in",
              "on", "to", "of", "is", "as", "by", "at", "or", "an", "be"));
  private static final Map<String, List<String>> QUERY_SYNONYMS = buildSynonyms();

  private static Map<String, List<String>> buildSynonyms() {
    Map<String, List<String>> map = new HashMap<>();
    List<String> bugGroup = Arrays.asList("bug", "report", "issue", "bug_report");
    for (String term :
        Arrays.asList(
            "problem", "issue", "issues", "bugs", "crash", "broken", "defect", "glitch")) {
      map.put(term, bugGroup);
    }
    map.put("bug", Arrays.asList("report", "issue", "bug_report"));
    map.put("feedback", Arrays.asList("issue", "report", "bug"));
    List<String> configGroup = Arrays.asList("rules", "settings", "setup", "explorer");
    for (String term : Arrays.asList("configure", "config", "settings", "setup", "change")) {
      map.put(term, configGroup);
    }
    List<String> recoveryGroup =
        Arrays.asList("reset", "factory", "database", "restore", "default");
    for (String term :
        Arrays.asList("deleted", "delete", "missing", "restore", "restoring", "recover")) {
      map.put(term, recoveryGroup);
    }
    // Words hobbyists use for a practice run; the setting is the race's "Practice" switch.
    List<String> practiceGroup = Arrays.asList("practice", "qualifying", "race");
    for (String term : Arrays.asList("session", "freeplay", "warmup", "testing", "qualify")) {
      map.put(term, practiceGroup);
    }
    map.put("practice", Arrays.asList("qualifying", "race", "session"));
    List<String> hardwareGroup = Arrays.asList("interface", "hardware", "sensor", "track");
    for (String term :
        Arrays.asList(
            "arduino",
            "trackmate",
            "trakmate",
            "phidget",
            "lapcounter",
            "sensors",
            // "timing hardware", "lap counter", "parallel port interface"
            "timing",
            "counter",
            "parallel")) {
      map.put(term, hardwareGroup);
    }
    List<String> laneGroup = Arrays.asList("lane", "lanes", "track");
    for (String term : Arrays.asList("colour", "colours", "color", "colors")) {
      map.put(term, laneGroup);
    }
    List<String> carGroup = Arrays.asList("car", "slotcar", "cars");
    for (String term : Arrays.asList("slotcars", "vehicle", "vehicles", "chassis")) {
      map.put(term, carGroup);
    }
    return Collections.unmodifiableMap(map);
  }

  public interface HttpFetcher {
    String get(String url) throws IOException;
  }

  private final ObjectMapper mapper = new ObjectMapper();
  private final Path cacheDir;
  private final HttpFetcher fetcher;
  private final Map<String, LoadedBundle> loadedBundles = new ConcurrentHashMap<>();
  private final Map<String, KnowledgeVectorIndex> loadedVectors = new ConcurrentHashMap<>();
  private volatile String lastRefreshError;

  public static class LoadedBundle {
    public final KnowledgeBundle bundle;
    public final String source;

    public LoadedBundle(KnowledgeBundle bundle, String source) {
      this.bundle = bundle;
      this.source = source;
    }
  }

  public static class ScoredChunk {
    public final KnowledgeChunk chunk;
    public final double score;

    public ScoredChunk(KnowledgeChunk chunk, double score) {
      this.chunk = chunk;
      this.score = score;
    }
  }

  public KnowledgeBaseService(Path cacheDir) {
    this(cacheDir, defaultHttpFetcher());
  }

  public KnowledgeBaseService(Path cacheDir, HttpFetcher fetcher) {
    this.cacheDir = cacheDir;
    this.fetcher = fetcher;
  }

  public static Path defaultCacheDir() {
    String appDataDir =
        System.getProperty(
            "app.data.dir", Paths.get(System.getProperty("user.dir"), "app_data").toString());
    return Paths.get(appDataDir, "assistant_kb");
  }

  public static String resolveKbBaseUrl(String overrideUrl) {
    if (overrideUrl != null && !overrideUrl.trim().isEmpty()) {
      return ensureTrailingSlash(overrideUrl.trim());
    }
    String sysProp = System.getProperty("rcai.assistantKbUrl");
    if (sysProp != null && !sysProp.trim().isEmpty()) {
      return ensureTrailingSlash(sysProp.trim());
    }
    String env = System.getenv("RCAI_ASSISTANT_KB_URL");
    if (env != null && !env.trim().isEmpty()) {
      return ensureTrailingSlash(env.trim());
    }
    return DEFAULT_KB_BASE_URL;
  }

  private static String ensureTrailingSlash(String url) {
    return url.endsWith("/") ? url : url + "/";
  }

  public static String normalizeLocale(String locale) {
    if (locale == null || locale.trim().isEmpty()) {
      return "en";
    }
    String base = locale.trim().toLowerCase(Locale.ROOT).split("[-_]")[0];
    return SUPPORTED_LOCALES.contains(base) ? base : "en";
  }

  public LoadedBundle getBundle(String locale) {
    String norm = normalizeLocale(locale);
    LoadedBundle existing = loadedBundles.get(norm);
    if (existing != null) {
      return existing;
    }
    LoadedBundle loaded = loadBestAvailableBundle(norm);
    loadedBundles.put(norm, loaded);
    return loaded;
  }

  private LoadedBundle loadBestAvailableBundle(String locale) {
    KnowledgeBundle cached = readCachedBundle(locale);
    KnowledgeBundle packaged = readPackagedBundle(locale);
    if (cached != null && packaged != null) {
      String cGen = cached.generatedAt != null ? cached.generatedAt : "";
      String pGen = packaged.generatedAt != null ? packaged.generatedAt : "";
      if (cGen.compareTo(pGen) >= 0) {
        return new LoadedBundle(cached, "cached_online");
      }
      return new LoadedBundle(packaged, "packaged_fallback");
    }
    if (cached != null) {
      return new LoadedBundle(cached, "cached_online");
    }
    if (packaged != null) {
      return new LoadedBundle(packaged, "packaged_fallback");
    }
    return new LoadedBundle(new KnowledgeBundle(), "empty");
  }

  private KnowledgeBundle readCachedBundle(String locale) {
    if (cacheDir == null) {
      return null;
    }
    Path file = cacheDir.resolve("kb-" + locale + ".json");
    if (!Files.exists(file)) {
      return null;
    }
    try {
      byte[] bytes = Files.readAllBytes(file);
      return mapper.readValue(bytes, KnowledgeBundle.class);
    } catch (Exception e) {
      logger.warn("Failed to read cached KB bundle {}: {}", file, e.getMessage());
      return null;
    }
  }

  private KnowledgeBundle readPackagedBundle(String locale) {
    String resourcePath = "/assistant_kb/kb-" + locale + ".json";
    try (InputStream is = KnowledgeBaseService.class.getResourceAsStream(resourcePath)) {
      if (is == null && !"en".equals(locale)) {
        return readPackagedBundle("en");
      }
      if (is == null) {
        return null;
      }
      return mapper.readValue(is, KnowledgeBundle.class);
    } catch (Exception e) {
      logger.warn("Failed to read packaged KB resource {}: {}", resourcePath, e.getMessage());
      return null;
    }
  }

  public boolean hasVectorIndex(String locale) {
    return getVectorIndex(locale) != null;
  }

  public KnowledgeVectorIndex getVectorIndex(String locale) {
    String norm = normalizeLocale(locale);
    KnowledgeVectorIndex existing = loadedVectors.get(norm);
    if (existing != null) {
      return existing;
    }
    KnowledgeVectorBundle cached = readCachedVectorBundle(norm);
    if (cached != null) {
      KnowledgeVectorIndex idx = KnowledgeVectorIndex.fromBundle(cached);
      if (idx != null) {
        loadedVectors.put(norm, idx);
        return idx;
      }
    }
    return null;
  }

  private KnowledgeVectorBundle readCachedVectorBundle(String locale) {
    if (cacheDir == null) {
      return null;
    }
    Path file = cacheDir.resolve("kb-vectors-" + locale + ".json");
    if (!Files.exists(file)) {
      return null;
    }
    try {
      byte[] bytes = Files.readAllBytes(file);
      return mapper.readValue(bytes, KnowledgeVectorBundle.class);
    } catch (Exception e) {
      logger.warn("Failed to read cached KB vector bundle {}: {}", file, e.getMessage());
      return null;
    }
  }

  public boolean refreshFromOnline(String baseUrl, String locale) {
    String norm = normalizeLocale(locale);
    String resolvedBase = resolveKbBaseUrl(baseUrl);
    try {
      String manifestJson = fetcher.get(resolvedBase + "kb-manifest.json");
      KnowledgeManifest manifest = mapper.readValue(manifestJson, KnowledgeManifest.class);
      if (manifest.locales == null || !manifest.locales.containsKey(norm)) {
        lastRefreshError = "Locale " + norm + " missing from remote manifest";
        return false;
      }
      LocaleManifestEntry entry = manifest.locales.get(norm);
      LoadedBundle current = getBundle(norm);
      boolean bundleUpToDate =
          current.bundle != null
              && current.bundle.generatedAt != null
              && manifest.generatedAt != null
              && manifest.generatedAt.compareTo(current.bundle.generatedAt) <= 0;
      boolean needsVectors = hasRemoteVectorUpdate(norm, entry, manifest.generatedAt);
      if (bundleUpToDate && !needsVectors) {
        lastRefreshError = null;
        return false;
      }
      boolean updatedAnything = false;
      if (!bundleUpToDate) {
        String bundleJson = fetcher.get(resolvedBase + entry.file);
        KnowledgeBundle downloaded = mapper.readValue(bundleJson, KnowledgeBundle.class);
        if (cacheDir != null) {
          Files.createDirectories(cacheDir);
          Files.write(
              cacheDir.resolve("kb-manifest.json"), manifestJson.getBytes(StandardCharsets.UTF_8));
          Files.write(cacheDir.resolve(entry.file), bundleJson.getBytes(StandardCharsets.UTF_8));
        }
        loadedBundles.put(norm, new LoadedBundle(downloaded, "cached_online"));
        updatedAnything = true;
      }
      if (entry.vectorFile != null && !entry.vectorFile.trim().isEmpty()) {
        refreshVectorFile(resolvedBase, norm, entry.vectorFile.trim());
        updatedAnything = true;
      }
      lastRefreshError = null;
      return updatedAnything;
    } catch (Exception e) {
      lastRefreshError = e.getMessage();
      logger.debug("KB online refresh skipped ({}): {}", resolvedBase, e.getMessage());
      return false;
    }
  }

  private boolean hasRemoteVectorUpdate(
      String norm, LocaleManifestEntry entry, String manifestGeneratedAt) {
    if (entry.vectorFile == null || entry.vectorFile.trim().isEmpty()) {
      return false;
    }
    KnowledgeVectorIndex currentVec = getVectorIndex(norm);
    if (currentVec == null) {
      return true;
    }
    String vGen = currentVec.getGeneratedAt() != null ? currentVec.getGeneratedAt() : "";
    return manifestGeneratedAt != null && manifestGeneratedAt.compareTo(vGen) > 0;
  }

  private void refreshVectorFile(String resolvedBase, String norm, String vectorFile) {
    try {
      String vectorJson = fetcher.get(resolvedBase + vectorFile);
      KnowledgeVectorBundle vectorBundle =
          mapper.readValue(vectorJson, KnowledgeVectorBundle.class);
      KnowledgeVectorIndex idx = KnowledgeVectorIndex.fromBundle(vectorBundle);
      if (idx == null) {
        return;
      }
      if (cacheDir != null) {
        Files.createDirectories(cacheDir);
        Files.write(
            cacheDir.resolve("kb-vectors-" + norm + ".json"),
            vectorJson.getBytes(StandardCharsets.UTF_8));
      }
      loadedVectors.put(norm, idx);
    } catch (Exception e) {
      logger.debug("KB vector refresh skipped for {}: {}", vectorFile, e.getMessage());
    }
  }

  public String getLastRefreshError() {
    return lastRefreshError;
  }

  public List<ScoredChunk> search(
      String query, String page, String locale, String appVersion, int limit) {
    return search(query, page, locale, appVersion, limit, null);
  }

  public List<ScoredChunk> search(
      String query, String page, String locale, String appVersion, int limit, float[] queryVector) {
    String norm = normalizeLocale(locale);
    LoadedBundle loaded = getBundle(norm);
    KnowledgeVectorIndex vectorIndex = queryVector != null ? getVectorIndex(norm) : null;
    List<KnowledgeChunk> chunks =
        loaded.bundle != null && loaded.bundle.chunks != null
            ? loaded.bundle.chunks
            : Collections.emptyList();
    List<String> baseTokens = tokenize(query);
    // Semantic embeddings (@cf/baai/bge-m3) handle synonyms and multilingual equivalents online,
    // so only fall back to the English synonym table when searching without vector embeddings.
    List<String> synonymTokens =
        (queryVector != null && vectorIndex != null)
            ? Collections.emptyList()
            : extractSynonymOnlyTokens(baseTokens);
    List<ScoredChunk> results = new ArrayList<>();

    for (KnowledgeChunk chunk : chunks) {
      if (!isVersionCompatible(chunk.minVersion, chunk.maxVersion, appVersion)) {
        continue;
      }
      double score = scoreChunk(chunk, baseTokens, synonymTokens, page, vectorIndex, queryVector);
      if (score > 0.0) {
        results.add(new ScoredChunk(chunk, score));
      }
    }

    results.sort(
        new Comparator<ScoredChunk>() {
          @Override
          public int compare(ScoredChunk a, ScoredChunk b) {
            return Double.compare(b.score, a.score);
          }
        });
    if (results.size() > limit) {
      return new ArrayList<>(results.subList(0, limit));
    }
    return results;
  }

  public List<KnowledgeRecipe> matchRecipes(
      String query, String page, String locale, String appVersion, int limit) {
    LoadedBundle loaded = getBundle(locale);
    List<KnowledgeRecipe> recipes =
        loaded.bundle != null && loaded.bundle.recipes != null
            ? loaded.bundle.recipes
            : Collections.emptyList();
    List<String> tokens = expandQueryTokens(tokenize(query));
    List<KnowledgeRecipe> matched = new ArrayList<>();
    List<Double> scores = new ArrayList<>();

    for (KnowledgeRecipe recipe : recipes) {
      if (page != null && !page.isEmpty() && !page.equals(recipe.page)) {
        continue;
      }
      if (!isVersionCompatible(recipe.minVersion, recipe.maxVersion, appVersion)) {
        continue;
      }
      double score = scoreRecipe(recipe, tokens);
      if (score > 0.0 || tokens.isEmpty()) {
        matched.add(recipe);
        scores.add(score);
      }
    }

    List<Integer> order = new ArrayList<>();
    for (int i = 0; i < matched.size(); i++) {
      order.add(i);
    }
    order.sort((i, j) -> Double.compare(scores.get(j), scores.get(i)));

    List<KnowledgeRecipe> top = new ArrayList<>();
    for (int i = 0; i < order.size() && i < limit; i++) {
      top.add(matched.get(order.get(i)));
    }
    return top;
  }

  private double scoreRecipe(KnowledgeRecipe recipe, List<String> tokens) {
    if (tokens.isEmpty()) {
      return 1.0;
    }
    String haystack =
        ((recipe.title != null ? recipe.title : "")
                + " "
                + (recipe.description != null ? recipe.description : "")
                + " "
                + String.join(" ", recipe.tags != null ? recipe.tags : Collections.emptyList()))
            .toLowerCase(Locale.ROOT);
    double score = 0.0;
    for (String t : tokens) {
      if (haystack.contains(t)) {
        score += 2.0;
      }
    }
    return score;
  }

  private double scoreChunk(
      KnowledgeChunk chunk,
      List<String> baseTokens,
      List<String> synonymTokens,
      String page,
      KnowledgeVectorIndex vectorIndex,
      float[] queryVector) {
    if (baseTokens.isEmpty() && synonymTokens.isEmpty() && vectorIndex == null) {
      return page != null && page.equals(chunk.page) ? 1.0 * chunk.priority : 0.0;
    }
    Set<String> titleTokens = new HashSet<>(tokenize(chunk.title));
    Set<String> contentTokens = new HashSet<>(tokenize(chunk.content));
    double raw = 0.0;
    for (String token : baseTokens) {
      if (fieldMatchesToken(titleTokens, token)) {
        raw += 3.0;
      }
      if (fieldMatchesToken(contentTokens, token)) {
        raw += 1.0;
      }
    }
    for (String token : synonymTokens) {
      if (fieldMatchesToken(titleTokens, token)) {
        raw += 1.5;
      }
      if (fieldMatchesToken(contentTokens, token)) {
        raw += 0.5;
      }
    }
    if (vectorIndex != null && queryVector != null) {
      double cosine = vectorIndex.cosineSimilarity(queryVector, chunk.id);
      if (cosine > 0.25) {
        raw += (cosine - 0.20) * 18.0;
      }
    }
    if (raw <= 0.0) {
      return 0.0;
    }
    if (page != null && page.equals(chunk.page)) {
      raw += 2.5;
    }
    double weight = chunk.priority > 0 ? chunk.priority : 0.5;
    return raw * weight;
  }

  private static List<String> extractSynonymOnlyTokens(List<String> baseTokens) {
    if (baseTokens.isEmpty()) {
      return Collections.emptyList();
    }
    Set<String> baseSet = new HashSet<>(baseTokens);
    Set<String> synsOnly = new HashSet<>();
    for (String tok : baseTokens) {
      List<String> syns = QUERY_SYNONYMS.get(tok);
      if (syns != null) {
        for (String s : syns) {
          if (!baseSet.contains(s)) {
            synsOnly.add(s);
          }
        }
      }
    }
    return new ArrayList<>(synsOnly);
  }

  private static boolean fieldMatchesToken(Set<String> fieldTokens, String queryToken) {
    if (fieldTokens.contains(queryToken)) {
      return true;
    }
    String qStem = stemPlural(queryToken);
    for (String ft : fieldTokens) {
      if (stemPlural(ft).equals(qStem)) {
        return true;
      }
      if (queryToken.length() >= 5 && ft.startsWith(queryToken)) {
        return true;
      }
      if (ft.length() >= 5 && queryToken.startsWith(ft)) {
        return true;
      }
    }
    return false;
  }

  private static String stemPlural(String token) {
    if (token.length() > 3 && token.endsWith("s") && !token.endsWith("ss")) {
      return token.substring(0, token.length() - 1);
    }
    return token;
  }

  private static List<String> expandQueryTokens(List<String> baseTokens) {
    if (baseTokens.isEmpty()) {
      return baseTokens;
    }
    Set<String> expanded = new HashSet<>(baseTokens);
    for (String tok : baseTokens) {
      List<String> syns = QUERY_SYNONYMS.get(tok);
      if (syns != null) {
        expanded.addAll(syns);
      }
    }
    return new ArrayList<>(expanded);
  }

  static List<String> tokenize(String text) {
    if (text == null || text.trim().isEmpty()) {
      return Collections.emptyList();
    }
    String[] parts = text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}_]+");
    List<String> tokens = new ArrayList<>();
    Set<String> seen = new HashSet<>();
    for (String part : parts) {
      if (part.length() >= 2 && !STOP_WORDS.contains(part) && seen.add(part)) {
        tokens.add(part);
      }
    }
    return tokens;
  }

  public static boolean isVersionCompatible(
      String minVersion, String maxVersion, String currentVersion) {
    if (currentVersion == null
        || currentVersion.trim().isEmpty()
        || currentVersion.contains("dev")) {
      return true;
    }
    if (minVersion != null
        && !minVersion.isEmpty()
        && compareVersions(currentVersion, minVersion) < 0) {
      return false;
    }
    if (maxVersion != null
        && !maxVersion.isEmpty()
        && compareVersions(currentVersion, maxVersion) > 0) {
      return false;
    }
    return true;
  }

  static int compareVersions(String a, String b) {
    int[] pa = parseVersionParts(a);
    int[] pb = parseVersionParts(b);
    for (int i = 0; i < 3; i++) {
      if (pa[i] != pb[i]) {
        return Integer.compare(pa[i], pb[i]);
      }
    }
    return 0;
  }

  private static int[] parseVersionParts(String version) {
    int[] out = new int[] {0, 0, 0};
    if (version == null) {
      return out;
    }
    String clean = version.trim().replaceFirst("^[vV]", "").split("[-_+]")[0];
    String[] segments = clean.split("\\.");
    for (int i = 0; i < 3 && i < segments.length; i++) {
      try {
        out[i] = Integer.parseInt(segments[i].replaceAll("[^0-9]", ""));
      } catch (NumberFormatException ignored) {
        out[i] = 0;
      }
    }
    return out;
  }

  private static HttpFetcher defaultHttpFetcher() {
    return urlStr -> {
      HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
      conn.setRequestMethod("GET");
      conn.setConnectTimeout(4000);
      conn.setReadTimeout(6000);
      conn.setRequestProperty("User-Agent", "RaceCoordinatorAI-Desktop");
      int status = conn.getResponseCode();
      if (status < 200 || status >= 300) {
        throw new IOException("HTTP " + status + " from " + urlStr);
      }
      try (InputStream is = conn.getInputStream();
          ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
        byte[] buf = new byte[4096];
        int n;
        while ((n = is.read(buf)) != -1) {
          bos.write(buf, 0, n);
        }
        return new String(bos.toByteArray(), StandardCharsets.UTF_8);
      } finally {
        conn.disconnect();
      }
    };
  }
}
