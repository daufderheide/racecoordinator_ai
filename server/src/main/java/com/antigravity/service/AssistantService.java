package com.antigravity.service;

import com.antigravity.App;
import com.antigravity.models.AssistantDtos.AllowedFieldSpec;
import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantCitation;
import com.antigravity.models.AssistantDtos.AssistantSettings;
import com.antigravity.models.AssistantDtos.AssistantSettingsView;
import com.antigravity.models.AssistantDtos.AssistantStatusResponse;
import com.antigravity.models.AssistantDtos.KnowledgeChunk;
import com.antigravity.models.AssistantDtos.KnowledgeRecipe;
import com.antigravity.models.AssistantDtos.ProposedChange;
import com.antigravity.service.KnowledgeBaseService.LoadedBundle;
import com.antigravity.service.KnowledgeBaseService.ScoredChunk;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Coordinates the hybrid AI Assistant: - Always-available local KB search + config recipes -
 * Default zero-setup Community Cloudflare Worker relay (HYBRID) - Optional user BYOK (Gemini /
 * Groq) or local Ollama endpoint.
 */
public class AssistantService {

  private static final Logger logger = LoggerFactory.getLogger(AssistantService.class);

  public static final String DEFAULT_COMMUNITY_HUB_URL =
      "https://rc2-assistant-hub.daufderh.workers.dev";
  private static final Set<String> EDITABLE_PAGES =
      Collections.unmodifiableSet(
          new HashSet<>(
              Arrays.asList(
                  "race-editor",
                  "track-editor",
                  "driver-editor",
                  "team-editor",
                  "car-editor",
                  "event-editor",
                  "season-editor",
                  "ui-editor")));

  private static final Set<String> NON_CREATABLE_PAGES =
      Collections.unmodifiableSet(new HashSet<>(Collections.singletonList("ui-editor")));

  public interface HttpPostTransport {
    HttpResult post(String url, Map<String, String> headers, String jsonBody) throws IOException;
  }

  public interface HttpGetTransport {
    HttpResult get(String url, Map<String, String> headers) throws IOException;
  }

  public static class HttpResult {
    public final int status;
    public final String body;

    public HttpResult(int status, String body) {
      this.status = status;
      this.body = body;
    }
  }

  private static final long HUB_STATUS_CACHE_TTL_MS = 30_000L;

  private final ObjectMapper mapper = new ObjectMapper();
  private AssistantPageMap pageMap = AssistantPageMap.getDefault();
  private final KnowledgeBaseService kbService;
  private final ServerConfigService serverConfigService;
  private final Path settingsPath;
  private final HttpPostTransport transport;
  private final HttpGetTransport getTransport;
  private AssistantSettings settings;
  private final KnowledgeVectorIndex.QueryVectorCache queryVectorCache =
      new KnowledgeVectorIndex.QueryVectorCache(64);
  private boolean cachedHubOnline;
  private Integer cachedRemainingQuota;
  private Integer cachedDailyQuotaLimit;
  private boolean cachedQuotaUnlimited;
  private long cachedHubCheckedAtMs;

  public AssistantService(KnowledgeBaseService kbService, ServerConfigService serverConfigService) {
    this(
        kbService,
        serverConfigService,
        defaultSettingsPath(),
        defaultPostTransport(),
        defaultGetTransport());
  }

  public AssistantService(
      KnowledgeBaseService kbService,
      ServerConfigService serverConfigService,
      Path settingsPath,
      HttpPostTransport transport) {
    this(kbService, serverConfigService, settingsPath, transport, null);
  }

  public AssistantService(
      KnowledgeBaseService kbService,
      ServerConfigService serverConfigService,
      Path settingsPath,
      HttpPostTransport transport,
      HttpGetTransport getTransport) {
    this.kbService = kbService;
    this.serverConfigService = serverConfigService;
    this.settingsPath = settingsPath;
    this.transport = transport;
    this.getTransport = getTransport;
    this.settings = loadSettings();
  }

  /** Lets tests use their own page map instead of the bundled one. */
  void setPageMap(AssistantPageMap pageMap) {
    this.pageMap = pageMap != null ? pageMap : new AssistantPageMap("", null, null);
  }

  private static Path defaultSettingsPath() {
    String appDataDir =
        System.getProperty(
            "app.data.dir", Paths.get(System.getProperty("user.dir"), "app_data").toString());
    return Paths.get(appDataDir, "assistant_config.json");
  }

  public static String resolveCommunityHubUrl(String overrideUrl) {
    if (overrideUrl != null && !overrideUrl.trim().isEmpty()) {
      return overrideUrl.trim();
    }
    String sysProp = System.getProperty("rc2.assistantHubUrl");
    if (sysProp != null && !sysProp.trim().isEmpty()) {
      return sysProp.trim();
    }
    String env = System.getenv("RC2_ASSISTANT_HUB_URL");
    if (env != null && !env.trim().isEmpty()) {
      return env.trim();
    }
    return DEFAULT_COMMUNITY_HUB_URL;
  }

  static String resolveDevBypassToken() {
    String sysProp = System.getProperty("rc2.assistantDevToken");
    if (sysProp != null && !sysProp.trim().isEmpty()) {
      return sysProp.trim();
    }
    String env = System.getenv("RC2_ASSISTANT_DEV_TOKEN");
    return env != null && !env.trim().isEmpty() ? env.trim() : null;
  }

  public synchronized AssistantSettingsView getSettingsView() {
    AssistantSettingsView view = new AssistantSettingsView();
    view.providerMode = settings.providerMode;
    view.communityHubUrl = settings.communityHubUrl;
    view.kbBaseUrl = settings.kbBaseUrl;
    view.hasApiKey = settings.apiKey != null && !settings.apiKey.trim().isEmpty();
    view.model = settings.model;
    view.ollamaUrl = settings.ollamaUrl;
    view.autoUpdateKb = settings.autoUpdateKb;
    return view;
  }

  public synchronized AssistantSettingsView updateSettings(AssistantSettings incoming) {
    if (incoming != null) {
      if (incoming.providerMode != null && !incoming.providerMode.trim().isEmpty()) {
        settings.providerMode = incoming.providerMode.trim().toUpperCase(Locale.ROOT);
      }
      settings.communityHubUrl = trimOrNull(incoming.communityHubUrl);
      settings.kbBaseUrl = trimOrNull(incoming.kbBaseUrl);
      if (incoming.apiKey != null && !incoming.apiKey.trim().isEmpty()) {
        settings.apiKey = incoming.apiKey.trim();
      } else if ("".equals(incoming.apiKey)) {
        // Explicit empty string clears stored API key; null preserves existing key
        settings.apiKey = null;
      }
      settings.model = trimOrNull(incoming.model);
      if (incoming.ollamaUrl != null && !incoming.ollamaUrl.trim().isEmpty()) {
        settings.ollamaUrl = incoming.ollamaUrl.trim();
      }
      settings.autoUpdateKb = incoming.autoUpdateKb;
      saveSettings();
      invalidateHubStatusCache();
    }
    return getSettingsView();
  }

  public AssistantStatusResponse getStatus(String locale) {
    LoadedBundle bundle = kbService.getBundle(locale);
    AssistantStatusResponse status = new AssistantStatusResponse();
    status.kbSource = bundle.source;
    status.kbGeneratedAt = bundle.bundle != null ? bundle.bundle.generatedAt : null;
    status.kbAppVersion = bundle.bundle != null ? bundle.bundle.appVersion : null;
    status.chunkCount =
        bundle.bundle != null && bundle.bundle.chunks != null ? bundle.bundle.chunks.size() : 0;
    status.recipeCount =
        bundle.bundle != null && bundle.bundle.recipes != null ? bundle.bundle.recipes.size() : 0;
    AssistantSettings cfg;
    synchronized (this) {
      cfg = copySettings(settings);
      status.providerMode = settings.providerMode;
      status.hasApiKey = settings.apiKey != null && !settings.apiKey.trim().isEmpty();
    }
    status.lastRefreshError = kbService.getLastRefreshError();
    populateConnectivityStatus(cfg, status);
    return status;
  }

  private synchronized void invalidateHubStatusCache() {
    cachedHubCheckedAtMs = 0L;
  }

  private void populateConnectivityStatus(AssistantSettings cfg, AssistantStatusResponse status) {
    if ("LOCAL_ONLY".equals(cfg.providerMode)) {
      status.communityOnline = false;
      return;
    }
    if ("GEMINI".equals(cfg.providerMode) || "GROQ".equals(cfg.providerMode)) {
      status.communityOnline = status.hasApiKey;
      status.quotaUnlimited = status.hasApiKey;
      return;
    }
    if ("OLLAMA".equals(cfg.providerMode)) {
      status.communityOnline = probeOllamaOnline(cfg.ollamaUrl);
      status.quotaUnlimited = status.communityOnline;
      return;
    }
    long now = System.currentTimeMillis();
    boolean needsProbe;
    synchronized (this) {
      needsProbe =
          getTransport != null
              && (cachedHubCheckedAtMs == 0L
                  || now - cachedHubCheckedAtMs >= HUB_STATUS_CACHE_TTL_MS);
    }
    if (needsProbe) {
      probeCommunityHubQuota(cfg);
    }
    synchronized (this) {
      status.communityOnline = cachedHubOnline;
      status.remainingQuota = cachedRemainingQuota;
      status.dailyQuotaLimit = cachedDailyQuotaLimit;
      status.quotaUnlimited = cachedQuotaUnlimited;
    }
  }

  private boolean probeOllamaOnline(String ollamaUrl) {
    if (getTransport == null) {
      return false;
    }
    String base =
        ollamaUrl != null && !ollamaUrl.trim().isEmpty()
            ? ollamaUrl.trim()
            : "http://localhost:11434";
    String endpoint = (base.endsWith("/") ? base : base + "/") + "api/tags";
    try {
      HttpResult res = getTransport.get(endpoint, Collections.emptyMap());
      return res.status >= 200 && res.status < 300;
    } catch (Exception ignored) {
      return false;
    }
  }

  private void probeCommunityHubQuota(AssistantSettings cfg) {
    String hubUrl = resolveCommunityHubUrl(cfg.communityHubUrl);
    String base = hubUrl.endsWith("/") ? hubUrl : hubUrl + "/";
    Map<String, String> headers = buildCommunityHubHeaders();
    try {
      HttpResult quotaRes = getTransport.get(base + "api/assistant/quota", headers);
      if (quotaRes.status >= 200 && quotaRes.status < 300) {
        JsonNode root = mapper.readTree(quotaRes.body);
        boolean online = !root.has("online") || root.path("online").asBoolean(true);
        boolean unlimited = root.path("unlimited").asBoolean(false);
        Integer remaining =
            root.has("remaining") && !root.get("remaining").isNull()
                ? root.get("remaining").asInt()
                : null;
        Integer limit =
            root.has("limit") && !root.get("limit").isNull() ? root.get("limit").asInt() : null;
        updateHubQuotaCache(online, remaining, limit, unlimited);
        return;
      }
      if (quotaRes.status == 404) {
        HttpResult healthRes = getTransport.get(base + "health", headers);
        boolean ok = healthRes.status >= 200 && healthRes.status < 300;
        updateHubQuotaCache(ok, null, null, resolveDevBypassToken() != null);
        return;
      }
      updateHubQuotaCache(false, null, null, false);
    } catch (Exception ignored) {
      updateHubQuotaCache(false, null, null, false);
    }
  }

  private synchronized void updateHubQuotaCache(
      boolean online, Integer remaining, Integer limit, boolean unlimited) {
    this.cachedHubOnline = online;
    this.cachedRemainingQuota = remaining;
    if (limit != null || !online || unlimited) {
      this.cachedDailyQuotaLimit = limit;
    }
    this.cachedQuotaUnlimited = unlimited;
    this.cachedHubCheckedAtMs = System.currentTimeMillis();
  }

  public boolean refreshKb(String locale) {
    String kbUrl;
    synchronized (this) {
      kbUrl = settings.kbBaseUrl;
    }
    boolean updated = kbService.refreshFromOnline(kbUrl, locale);
    LoadedBundle bundle = kbService.getBundle(locale);
    int chunkCount =
        bundle.bundle != null && bundle.bundle.chunks != null ? bundle.bundle.chunks.size() : 0;
    int recipeCount =
        bundle.bundle != null && bundle.bundle.recipes != null ? bundle.bundle.recipes.size() : 0;
    AnalyticsService.getInstance()
        .trackAssistantKbRefreshed(
            KnowledgeBaseService.normalizeLocale(locale),
            updated,
            bundle.source,
            chunkCount,
            recipeCount);
    return updated;
  }

  public void refreshKbAsyncIfEnabled(final String locale) {
    final boolean autoUpdate;
    synchronized (this) {
      autoUpdate = settings.autoUpdateKb;
    }
    if (!autoUpdate) {
      return;
    }
    Thread thread =
        new Thread(
            new Runnable() {
              @Override
              public void run() {
                refreshKb(locale);
              }
            },
            "assistant-kb-refresh");
    thread.setDaemon(true);
    thread.start();
  }

  public AssistantAskResponse ask(AssistantAskRequest req) {
    if (req == null || req.question == null || req.question.trim().isEmpty()) {
      AssistantAskResponse bad = new AssistantAskResponse();
      bad.answer = "Please enter a question.";
      bad.modeUsed = "LOCAL";
      return bad;
    }

    String appVersion =
        req.appVersion != null && !req.appVersion.trim().isEmpty()
            ? req.appVersion.trim()
            : App.SERVER_VERSION;
    String locale = KnowledgeBaseService.normalizeLocale(req.locale);
    AssistantSettings cfg;
    synchronized (this) {
      cfg = copySettings(settings);
    }
    AssistantPageMap.Route route = pageMap.route(req.question, req.page);
    String searchPage = route.crossPage ? route.targetPage : req.page;
    float[] queryVector = resolveQueryVector(cfg, req.question, locale);
    List<ScoredChunk> snippets =
        kbService.search(req.question, searchPage, locale, appVersion, 5, queryVector);
    List<KnowledgeRecipe> recipes = matchRecipes(req, locale, appVersion, route);

    AssistantAskResponse aiResponse = null;
    String fallbackReason = null;
    String modeUsed = cfg.providerMode;

    if (!"LOCAL_ONLY".equals(cfg.providerMode)) {
      try {
        List<Map<String, Object>> promptSnippets =
            toPromptSnippets(snippets, recipes, req.question, req.page, route);
        aiResponse = callRemoteProvider(cfg, req, appVersion, locale, promptSnippets);
      } catch (Exception e) {
        fallbackReason = e.getMessage();
        logger.debug(
            "AI provider {} failed, using local fallback: {}", cfg.providerMode, fallbackReason);
      }
    }

    if (aiResponse == null) {
      modeUsed = "LOCAL";
      aiResponse = buildLocalResponse(req, snippets, recipes, fallbackReason);
      if (fallbackReason != null && fallbackReason.contains("Daily community AI quota")) {
        synchronized (this) {
          aiResponse.remainingQuota = 0;
          aiResponse.dailyLimit = cachedDailyQuotaLimit;
          aiResponse.quotaUnlimited = false;
        }
      }
    } else {
      aiResponse.modeUsed = modeUsed;
      aiResponse.fallbackReason = fallbackReason;
    }

    if (shouldRedirect(route, req.question, aiResponse.proposedChanges)) {
      return applyRedirect(aiResponse, route, locale, snippets, recipes);
    }

    boolean isLocalMode = "LOCAL".equals(modeUsed);
    boolean createNewRequest =
        EDITABLE_PAGES.contains(req.page)
            && !NON_CREATABLE_PAGES.contains(req.page)
            && (aiResponse.createNew || wantsNewEntity(req.question));
    boolean synthesizeLocal =
        isLocalMode && wantsConfigurationChange(req.question) && aiResponse.navigateTo == null;
    aiResponse.proposedChanges =
        validateProposedChanges(
            aiResponse.proposedChanges,
            req.page,
            req.allowedFields,
            createNewRequest ? null : req.editorState,
            req.question,
            synthesizeLocal,
            isLocalMode);
    aiResponse.createNew = createNewRequest && !aiResponse.proposedChanges.isEmpty();
    aiResponse.answer =
        sanitizeEchoAnswer(
            aiResponse.answer, req.question, aiResponse.proposedChanges, aiResponse.createNew);
    resolveTargetsAndNavigation(req, route, snippets, recipes, aiResponse);
    return aiResponse;
  }

  private void resolveTargetsAndNavigation(
      AssistantAskRequest req,
      AssistantPageMap.Route route,
      List<ScoredChunk> snippets,
      List<KnowledgeRecipe> recipes,
      AssistantAskResponse aiResponse) {
    boolean isOverviewTour =
        (aiResponse.proposedChanges == null || aiResponse.proposedChanges.isEmpty())
            && AssistantUiTargetMatcher.isPageOverviewQuestion(req.page, req.question);
    if (isOverviewTour) {
      aiResponse.fullTour = true;
      aiResponse.helpStepIds = new ArrayList<>();
      aiResponse.navigateTo = null;
    } else {
      aiResponse.helpStepIds = AssistantUiTargetMatcher.resolveHelpStepIds(req, aiResponse);
      aiResponse.navigateTo =
          sanitizeNavigateTo(
              aiResponse.navigateTo,
              req.page,
              snippets,
              aiResponse.helpStepIds,
              aiResponse.proposedChanges,
              req.question,
              route);
      if (aiResponse.navigateTo != null
          && (aiResponse.proposedChanges == null || aiResponse.proposedChanges.isEmpty())) {
        aiResponse.helpStepIds = new ArrayList<>();
      }
    }
    aiResponse.citations = buildCitations(snippets);
    aiResponse.matchedRecipes = recipes;
  }

  /**
   * A request that belongs to another page (asked from the Driver Editor to "set up a practice
   * session") gets no changes on the current page: those would edit the wrong item.
   */
  static boolean shouldRedirect(
      AssistantPageMap.Route route, String question, List<ProposedChange> proposed) {
    if (route == null || !route.crossPage || route.targetPage == null) {
      return false;
    }
    return isChangeRequest(question) || (proposed != null && !proposed.isEmpty());
  }

  /**
   * True when the user asks for something to be changed, used to decide whether a request that
   * belongs to another page is redirected there. Questions ("What's the difference between a custom
   * rotation set and a custom rotation?") are answered where they are asked.
   */
  static boolean isChangeRequest(String question) {
    return AssistantPageMap.isChangeRequest(question);
  }

  /**
   * The page map takes one of the 8 prompt slots, so a question gets page map + up to 2 recipes + 5
   * KB hits. Recipes are left out when the request belongs to another page.
   */
  private List<KnowledgeRecipe> matchRecipes(
      AssistantAskRequest req, String locale, String appVersion, AssistantPageMap.Route route) {
    if (route.crossPage) {
      return new ArrayList<>();
    }
    return kbService.matchRecipes(req.question, req.page, locale, appVersion, 3);
  }

  private AssistantAskResponse applyRedirect(
      AssistantAskResponse resp,
      AssistantPageMap.Route route,
      String locale,
      List<ScoredChunk> snippets,
      List<KnowledgeRecipe> recipes) {
    resp.proposedChanges = new ArrayList<>();
    resp.createNew = false;
    resp.fullTour = false;
    resp.helpStepIds = new ArrayList<>();
    resp.navigateTo = "/" + route.targetPage;
    resp.answer = redirectAnswer(resp.answer, route, pageMap.page(route.targetPage), locale);
    resp.citations = buildCitations(snippets);
    resp.matchedRecipes = recipes;
    return resp;
  }

  static String redirectAnswer(
      String modelAnswer,
      AssistantPageMap.Route route,
      AssistantPageMap.PageInfo target,
      String locale) {
    String title = target != null ? target.title : route.targetPage;
    if (!"en".equals(locale)) {
      // The model answers in the user's language; the page map text is English only.
      return modelAnswer != null && !modelAnswer.trim().isEmpty()
          ? modelAnswer
          : (route.hint != null ? route.hint : title);
    }
    StringBuilder sb = new StringBuilder();
    if (route.hint != null && !route.hint.trim().isEmpty()) {
      sb.append(route.hint.trim()).append(' ');
    }
    sb.append("That is done in the ")
        .append(title)
        .append(", not on this page. Open the ")
        .append(title)
        .append(
            " with the Open Recommended Page button below and ask me again there,"
                + " and I can set it up for you.");
    if (modelAnswer != null
        && !modelAnswer.trim().isEmpty()
        && modelAnswer.toLowerCase(Locale.ROOT).contains(title.toLowerCase(Locale.ROOT))) {
      sb.append("\n\n").append(modelAnswer.trim());
    }
    return sb.toString();
  }

  private float[] resolveQueryVector(AssistantSettings cfg, String question, String locale) {
    if (question == null || question.trim().isEmpty()) {
      return null;
    }
    String mode = cfg.providerMode != null ? cfg.providerMode : "HYBRID";
    // Keep BYO Gemini/Groq and local Ollama at zero Cloudflare Neurons, and skip network
    // requests whenever no vector index has been downloaded for this locale.
    if (!"HYBRID".equals(mode) || !kbService.hasVectorIndex(locale) || transport == null) {
      return null;
    }
    String cacheKey = locale + "\n" + question.trim().toLowerCase(Locale.ROOT);
    float[] cached = queryVectorCache.get(cacheKey);
    if (cached != null) {
      return cached;
    }
    String hubUrl = resolveCommunityHubUrl(cfg.communityHubUrl);
    String endpoint = (hubUrl.endsWith("/") ? hubUrl : hubUrl + "/") + "api/assistant/embed";
    try {
      Map<String, Object> body = Collections.singletonMap("text", question.trim());
      HttpResult res =
          transport.post(endpoint, buildCommunityHubHeaders(), mapper.writeValueAsString(body));
      if (res.status < 200 || res.status >= 300) {
        return null;
      }
      float[] parsed = KnowledgeVectorIndex.parseEmbedVector(res.body, mapper);
      if (parsed != null) {
        queryVectorCache.put(cacheKey, parsed);
      }
      return parsed;
    } catch (Exception e) {
      logger.debug(
          "Query embedding unavailable, falling back to keyword search: {}", e.getMessage());
      return null;
    }
  }

  private AssistantAskResponse callRemoteProvider(
      AssistantSettings cfg,
      AssistantAskRequest req,
      String appVersion,
      String locale,
      List<Map<String, Object>> promptSnippets)
      throws IOException {
    if ("GEMINI".equals(cfg.providerMode)) {
      return callGemini(cfg, req, appVersion, locale, promptSnippets);
    }
    if ("GROQ".equals(cfg.providerMode)) {
      return callGroq(cfg, req, appVersion, locale, promptSnippets);
    }
    if ("OLLAMA".equals(cfg.providerMode)) {
      return callOllama(cfg, req, appVersion, locale, promptSnippets);
    }
    return callCommunityWorker(cfg, req, appVersion, locale, promptSnippets);
  }

  private AssistantAskResponse callCommunityWorker(
      AssistantSettings cfg,
      AssistantAskRequest req,
      String appVersion,
      String locale,
      List<Map<String, Object>> promptSnippets)
      throws IOException {
    String hubUrl = resolveCommunityHubUrl(cfg.communityHubUrl);
    String endpoint = (hubUrl.endsWith("/") ? hubUrl : hubUrl + "/") + "api/assistant/ask";

    Map<String, Object> body = new HashMap<>();
    body.put("question", req.question);
    body.put("page", req.page);
    body.put("locale", locale);
    body.put("appVersion", appVersion);
    body.put("editorState", req.editorState);
    body.put("allowedFields", req.allowedFields);
    body.put("uiTargets", AssistantUiTargetMatcher.toPromptUiTargets(req.uiTargets));
    body.put("snippets", promptSnippets);

    Map<String, String> headers = buildCommunityHubHeaders();
    try {
      HttpResult res = transport.post(endpoint, headers, mapper.writeValueAsString(body));
      if (res.status == 429) {
        Integer limit = parseNullableIntField(res.body, "dailyLimit");
        updateHubQuotaCache(true, 0, limit, false);
        throw new IOException("Daily community AI quota reached; using local Help KB.");
      }
      if (res.status < 200 || res.status >= 300) {
        updateHubQuotaCache(false, null, null, false);
        throw new IOException("Community AI unavailable (HTTP " + res.status + ").");
      }
      JsonNode root = mapper.readTree(res.body);
      AssistantAskResponse parsedResp;
      if (root.has("answer") && root.get("answer").isTextual()) {
        parsedResp = mapper.treeToValue(root, AssistantAskResponse.class);
      } else if (root.has("choices")) {
        String nested = root.path("choices").path(0).path("message").path("content").asText("");
        parsedResp =
            !nested.isEmpty()
                ? parseStructuredModelText(nested)
                : mapper.treeToValue(root, AssistantAskResponse.class);
      } else {
        parsedResp = mapper.treeToValue(root, AssistantAskResponse.class);
      }
      boolean unlimited =
          parsedResp.quotaUnlimited
              || (parsedResp.remainingQuota == null && resolveDevBypassToken() != null);
      parsedResp.quotaUnlimited = unlimited;
      updateHubQuotaCache(true, parsedResp.remainingQuota, parsedResp.dailyLimit, unlimited);
      return parsedResp;
    } catch (IOException e) {
      if (e.getMessage() == null || !e.getMessage().contains("Daily community AI quota")) {
        updateHubQuotaCache(false, null, null, false);
      }
      throw e;
    }
  }

  private Map<String, String> buildCommunityHubHeaders() {
    Map<String, String> headers = new HashMap<>();
    if (serverConfigService != null) {
      headers.put("X-RC2-Installation-Id", serverConfigService.getInstallationId());
    }
    String devBypassToken = resolveDevBypassToken();
    if (devBypassToken != null) {
      headers.put("X-RC2-Dev-Token", devBypassToken);
    }
    return headers;
  }

  private Integer parseNullableIntField(String jsonBody, String field) {
    if (jsonBody == null || jsonBody.trim().isEmpty()) {
      return null;
    }
    try {
      JsonNode node = mapper.readTree(jsonBody).path(field);
      return node.isNumber() ? node.asInt() : null;
    } catch (Exception ignored) {
      return null;
    }
  }

  private AssistantAskResponse callGemini(
      AssistantSettings cfg,
      AssistantAskRequest req,
      String appVersion,
      String locale,
      List<Map<String, Object>> promptSnippets)
      throws IOException {
    if (cfg.apiKey == null || cfg.apiKey.isEmpty()) {
      throw new IOException("Gemini API key is not configured.");
    }
    String model = cfg.model != null && !cfg.model.isEmpty() ? cfg.model : "gemini-3.5-flash-lite";
    String url =
        "https://generativelanguage.googleapis.com/v1beta/models/"
            + model
            + ":generateContent?key="
            + cfg.apiKey;

    String prompt = buildPromptText(req, appVersion, locale, promptSnippets);
    Map<String, Object> part = new HashMap<>();
    part.put("text", prompt);
    Map<String, Object> content = new HashMap<>();
    content.put("parts", Collections.singletonList(part));
    Map<String, Object> generationConfig = new HashMap<>();
    if (!model.toLowerCase(Locale.ROOT).startsWith("gemma-")) {
      generationConfig.put("responseMimeType", "application/json");
    }
    generationConfig.put("temperature", 0.2);

    Map<String, Object> payload = new HashMap<>();
    payload.put("contents", Collections.singletonList(content));
    payload.put("generationConfig", generationConfig);

    HttpResult res =
        transport.post(url, Collections.emptyMap(), mapper.writeValueAsString(payload));
    if (res.status < 200 || res.status >= 300) {
      throw new IOException("Gemini returned HTTP " + res.status);
    }
    JsonNode root = mapper.readTree(res.body);
    String text =
        root.path("candidates")
            .path(0)
            .path("content")
            .path("parts")
            .path(0)
            .path("text")
            .asText("");
    return parseStructuredModelText(text);
  }

  private AssistantAskResponse callGroq(
      AssistantSettings cfg,
      AssistantAskRequest req,
      String appVersion,
      String locale,
      List<Map<String, Object>> promptSnippets)
      throws IOException {
    if (cfg.apiKey == null || cfg.apiKey.isEmpty()) {
      throw new IOException("Groq API key is not configured.");
    }
    String model = cfg.model != null && !cfg.model.isEmpty() ? cfg.model : "llama-3.1-8b-instant";
    Map<String, Object> payload =
        buildChatPayload(model, buildPromptText(req, appVersion, locale, promptSnippets), false);
    Map<String, String> headers = new HashMap<>();
    headers.put("Authorization", "Bearer " + cfg.apiKey);

    HttpResult res =
        transport.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers,
            mapper.writeValueAsString(payload));
    if (res.status < 200 || res.status >= 300) {
      throw new IOException("Groq returned HTTP " + res.status);
    }
    JsonNode root = mapper.readTree(res.body);
    String text = root.path("choices").path(0).path("message").path("content").asText("");
    return parseStructuredModelText(text);
  }

  private AssistantAskResponse callOllama(
      AssistantSettings cfg,
      AssistantAskRequest req,
      String appVersion,
      String locale,
      List<Map<String, Object>> promptSnippets)
      throws IOException {
    String base =
        cfg.ollamaUrl != null && !cfg.ollamaUrl.isEmpty()
            ? cfg.ollamaUrl
            : "http://localhost:11434";
    String endpoint = (base.endsWith("/") ? base : base + "/") + "api/chat";
    String model = cfg.model != null && !cfg.model.isEmpty() ? cfg.model : "llama3.2";
    Map<String, Object> payload =
        buildChatPayload(model, buildPromptText(req, appVersion, locale, promptSnippets), true);

    HttpResult res =
        transport.post(endpoint, Collections.emptyMap(), mapper.writeValueAsString(payload));
    if (res.status < 200 || res.status >= 300) {
      throw new IOException("Ollama returned HTTP " + res.status);
    }
    JsonNode root = mapper.readTree(res.body);
    String text = root.path("message").path("content").asText("");
    return parseStructuredModelText(text);
  }

  private Map<String, Object> buildChatPayload(String model, String prompt, boolean ollamaFormat) {
    Map<String, Object> userMsg = new HashMap<>();
    userMsg.put("role", "user");
    userMsg.put("content", prompt);
    Map<String, Object> payload = new HashMap<>();
    payload.put("model", model);
    payload.put("messages", Collections.singletonList(userMsg));
    if (ollamaFormat) {
      payload.put("stream", Boolean.FALSE);
      payload.put("format", "json");
    } else {
      payload.put("temperature", 0.2);
    }
    return payload;
  }

  private String buildPromptText(
      AssistantAskRequest req,
      String appVersion,
      String locale,
      List<Map<String, Object>> promptSnippets)
      throws IOException {
    Map<String, Object> ctx = new HashMap<>();
    ctx.put("appVersion", appVersion);
    ctx.put("page", req.page);
    ctx.put("locale", locale);
    ctx.put("editorState", req.editorState);
    ctx.put("allowedFields", req.allowedFields);
    ctx.put("uiTargets", AssistantUiTargetMatcher.toPromptUiTargets(req.uiTargets));
    ctx.put("snippets", promptSnippets);
    return "You are the Race Coordinator 2 Assistant. Answer in language '"
        + locale
        + "' using ONLY the provided RC2 context (community or issue snippets have lower priority than RC2 Help Center docs). "
        + "In 'answer', explain the settings clearly and NEVER repeat or echo the user's question. "
        + "Set 'createNew': true ONLY when the user explicitly asks to create a brand new entity (in any language, e.g., new race, track, driver, team, car, event, or season); otherwise false. Keep field 'path' values and enum string constants exact (do not translate schema identifiers or enums; translate only 'answer' and 'reason'). "
        + "Never set practice to true unless the user explicitly asks for practice or qualifying. "
        + "Only set 'name' when the user gives an explicit name (e.g. named 'Assistant') or asks to rename; words that describe the kind of race, like 'practice session', are not a name. "
        + "Use the 'RC2 page map' snippet to know which page does what. If the request belongs to a different page than the current one, propose no changes, say which page to open, and set navigateTo to it. "
        + "When configuring driver groups (e.g. maximum of two groups), set both group_options.enabled = true and group_options.max_groups, plus any requested flags (group_options.balance, group_options.allow_empty_lanes, group_options.min_advancing). "
        + "Average lap scoring uses overall_scoring.ranking_method = 'AVERAGE_LAP'. "
        + "For lap races (e.g. '20 lap race'), set heat_scoring.finish_method='Lap' and heat_scoring.finish_value=20. Only use 'Timed' (seconds) for timed heat durations (e.g. '3 minute' = 180). Filter fast false hits with min_lap_time. "
        + "Follow matching Curated Recipe snippets when applicable. "
        + "Omit proposedChanges whose values already match editorState (unless creating a new item). "
        + "Never tell users to use 'Report a Bug' to reset data or restore defaults; factory resets belong in Database Manager ('/database-manager'), and recreating default layouts uses Add Layout (+) in Layout Editor ('/layout-editor'). "
        + "Do NOT set navigateTo when the feature is on the top toolbar (such as Report a Bug, Edit, Help) or not backed by snippets on another page. "
        + "Return ONLY JSON with keys: answer (string), createNew (boolean), proposedChanges (array of {path,value,reason} ONLY when allowedFields is non-empty and using ONLY allowedFields paths), helpStepIds (up to 3 matching uiTargets id values, preferring specific controls over broad sections), navigateTo (string|null, route starting with '/' such as '/track-editor').\nContext:\n"
        + mapper.writeValueAsString(ctx)
        + "\n\nQuestion:\n"
        + req.question;
  }

  private AssistantAskResponse parseStructuredModelText(String text) {
    if (text == null || text.trim().isEmpty()) {
      throw new IllegalStateException("Empty AI response");
    }
    String clean = text.trim();
    if (clean.startsWith("```")) {
      int firstNewline = clean.indexOf('\n');
      int lastFence = clean.lastIndexOf("```");
      if (firstNewline > 0 && lastFence > firstNewline) {
        clean = clean.substring(firstNewline + 1, lastFence).trim();
      }
    }
    try {
      return mapper.readValue(clean, AssistantAskResponse.class);
    } catch (Exception e) {
      int start = clean.indexOf('{');
      int end = clean.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          return mapper.readValue(clean.substring(start, end + 1), AssistantAskResponse.class);
        } catch (Exception ignored) {
          // Fall through to plain-text wrap
        }
      }
      AssistantAskResponse plain = new AssistantAskResponse();
      plain.answer = text.trim();
      return plain;
    }
  }

  private AssistantAskResponse buildLocalResponse(
      AssistantAskRequest req,
      List<ScoredChunk> snippets,
      List<KnowledgeRecipe> recipes,
      String fallbackReason) {
    AssistantAskResponse resp = new AssistantAskResponse();
    resp.modeUsed = "LOCAL";
    resp.fallbackReason = fallbackReason;
    StringBuilder sb = new StringBuilder();

    if (!snippets.isEmpty()) {
      ScoredChunk top = snippets.get(0);
      sb.append("**").append(top.chunk.title).append("**\n\n").append(top.chunk.content);
      if (snippets.size() > 1) {
        sb.append("\n\n**Related:** ")
            .append(snippets.get(1).chunk.title)
            .append(" — ")
            .append(truncate(snippets.get(1).chunk.content, 240));
      }
    } else {
      sb.append("I couldn't find an exact Help Center match for that question.");
    }

    boolean wantsApply = wantsConfigurationChange(req.question);

    String lower = req.question.toLowerCase(Locale.ROOT);
    String topSnippetPage =
        !snippets.isEmpty() && snippets.get(0).chunk != null ? snippets.get(0).chunk.page : null;
    if (wantsApply
        && "race-editor".equals(req.page)
        && isHardwareNavigationRequest(lower, topSnippetPage)) {
      resp.navigateTo = "/track-editor";
      sb.append(
          "\n\nPhysical track, lane, and hardware settings are configured on **Track Editor**.");
    } else if (wantsApply
        && "track-editor".equals(req.page)
        && lower.contains("race")
        && "race-editor".equals(topSnippetPage)) {
      resp.navigateTo = "/race-editor";
      sb.append("\n\nHeat rules, scoring, and fuel simulation are configured on **Race Editor**.");
    } else if (wantsApply && EDITABLE_PAGES.contains(req.page)) {
      if (!recipes.isEmpty()) {
        KnowledgeRecipe recipe = recipes.get(0);
        if (!isConflictingPreset(recipe, req.question)) {
          resp.proposedChanges = new ArrayList<>(recipe.changes);
          sb.append("\n\nI matched the **")
              .append(recipe.title)
              .append("** preset. Click **Review Changes** to inspect and approve each field.");
        }
      }
      if (resp.proposedChanges.isEmpty()) {
        sb.append(
            "\n\nI prepared the requested settings. Click **Review Changes** to inspect and approve each field.");
      }
    } else if (wantsApply && "race-editor".equals(req.page) && lower.contains("track")) {
      resp.navigateTo = "/track-editor";
      sb.append(
          "\n\nPhysical track, lane, and hardware settings are configured on **Track Editor**.");
    } else if (wantsApply && "track-editor".equals(req.page) && lower.contains("race")) {
      resp.navigateTo = "/race-editor";
      sb.append("\n\nHeat rules, scoring, and fuel simulation are configured on **Race Editor**.");
    }

    resp.answer = sb.toString();
    return resp;
  }

  private static boolean isHardwareNavigationRequest(String lower, String topSnippetPage) {
    return ("track-editor".equals(topSnippetPage)
            || lower.contains("arduino")
            || lower.contains("phidget"))
        && (lower.contains("track")
            || lower.contains("arduino")
            || lower.contains("phidget")
            || lower.contains("sensor"));
  }

  private static boolean isConflictingPreset(KnowledgeRecipe recipe, String question) {
    if (recipe == null || recipe.changes == null || question == null) {
      return false;
    }
    String lower = question.toLowerCase(Locale.ROOT);
    boolean wantsPractice = wantsPracticeMode(question);
    boolean wantsLap = EXPLICIT_LAP_COUNT_PATTERN.matcher(question).find();
    for (ProposedChange c : recipe.changes) {
      if (c == null) {
        continue;
      }
      if ("practice".equals(c.path) && Boolean.TRUE.equals(c.value) && !wantsPractice) {
        return true;
      }
      if ("heat_scoring.finish_method".equals(c.path)
          && "Timed".equals(String.valueOf(c.value))
          && wantsLap) {
        return true;
      }
    }
    return lower.contains("groups");
  }

  static List<ProposedChange> validateProposedChanges(
      List<ProposedChange> incoming, String page, List<AllowedFieldSpec> allowedFields) {
    return validateProposedChanges(incoming, page, allowedFields, null, null);
  }

  static List<ProposedChange> validateProposedChanges(
      List<ProposedChange> incoming,
      String page,
      List<AllowedFieldSpec> allowedFields,
      Map<String, Object> editorState) {
    return validateProposedChanges(incoming, page, allowedFields, editorState, null);
  }

  static List<ProposedChange> validateProposedChanges(
      List<ProposedChange> incoming,
      String page,
      List<AllowedFieldSpec> allowedFields,
      Map<String, Object> editorState,
      String question) {
    return validateProposedChanges(
        incoming, page, allowedFields, editorState, question, false, true);
  }

  static List<ProposedChange> validateProposedChanges(
      List<ProposedChange> incoming,
      String page,
      List<AllowedFieldSpec> allowedFields,
      Map<String, Object> editorState,
      String question,
      boolean allowDirectSynthesis) {
    return validateProposedChanges(
        incoming,
        page,
        allowedFields,
        editorState,
        question,
        allowDirectSynthesis,
        allowDirectSynthesis);
  }

  static List<ProposedChange> validateProposedChanges(
      List<ProposedChange> incoming,
      String page,
      List<AllowedFieldSpec> allowedFields,
      Map<String, Object> editorState,
      String question,
      boolean allowDirectSynthesis,
      boolean allowRegexAugmentation) {
    if (!EDITABLE_PAGES.contains(page) || allowedFields == null || allowedFields.isEmpty()) {
      return new ArrayList<>();
    }
    boolean hasIncoming = incoming != null && !incoming.isEmpty();
    if (!hasIncoming && !allowDirectSynthesis) {
      return new ArrayList<>();
    }
    boolean practiceRequested = wantsPracticeMode(question);
    Map<String, AllowedFieldSpec> specByPath = new HashMap<>();
    for (AllowedFieldSpec spec : allowedFields) {
      if (spec != null && spec.path != null) {
        specByPath.put(spec.path, spec);
      }
    }
    Map<String, ProposedChange> deduped = new LinkedHashMap<>();
    if (hasIncoming) {
      for (ProposedChange change : incoming) {
        if (change == null || change.path == null) {
          continue;
        }
        String targetPath = mapFieldAlias(change.path.trim(), specByPath);
        Object rawValue = change.value;
        if ("heat_scoring.heat_ranking".equals(targetPath)
            && rawValue != null
            && normalizeToken(String.valueOf(rawValue)).startsWith("averagelap")
            && specByPath.containsKey("overall_scoring.ranking_method")) {
          targetPath = "overall_scoring.ranking_method";
          rawValue = "AVERAGE_LAP";
        }
        AllowedFieldSpec spec = specByPath.get(targetPath);
        if (spec == null) {
          continue;
        }
        Object coerced = coerceValueForSpec(rawValue, spec);
        if (coerced == null || !isValueValidForSpec(coerced, spec)) {
          continue;
        }
        if ("practice".equals(targetPath)
            && Boolean.TRUE.equals(coerced)
            && question != null
            && !practiceRequested) {
          continue;
        }
        if ("name".equals(targetPath) && question != null && !namesSomething(question)) {
          // "set up a practice session" describes a race; it is not a name for this item.
          continue;
        }
        if (editorState != null && valuesEqual(readNestedValue(editorState, targetPath), coerced)) {
          continue;
        }
        deduped.put(targetPath, new ProposedChange(targetPath, coerced, change.reason));
      }
    }
    if (allowRegexAugmentation && (!deduped.isEmpty() || allowDirectSynthesis)) {
      augmentPromptRequirements(question, specByPath, editorState, deduped);
    }
    return new ArrayList<>(deduped.values());
  }

  private static String mapFieldAlias(String path, Map<String, AllowedFieldSpec> specByPath) {
    if (("race_name".equals(path) || "track_name".equals(path) || "title".equals(path))
        && specByPath.containsKey("name")) {
      return "name";
    }
    if ("max_groups".equals(path) && specByPath.containsKey("group_options.max_groups")) {
      return "group_options.max_groups";
    }
    if (("groups_enabled".equals(path)
            || "group_enabled".equals(path)
            || "enable_groups".equals(path))
        && specByPath.containsKey("group_options.enabled")) {
      return "group_options.enabled";
    }
    return path;
  }

  private static void augmentPromptRequirements(
      String question,
      Map<String, AllowedFieldSpec> specByPath,
      Map<String, Object> editorState,
      Map<String, ProposedChange> deduped) {
    if (question == null || question.trim().isEmpty()) {
      return;
    }
    augmentEntityName(question, specByPath, editorState, deduped);
    augmentGroupSettings(question, specByPath, editorState, deduped);
    augmentScoringAndTiming(question, specByPath, editorState, deduped);
  }

  private static void putIfAllowedAndChanged(
      String path,
      Object value,
      String reason,
      Map<String, AllowedFieldSpec> specByPath,
      Map<String, Object> editorState,
      Map<String, ProposedChange> deduped) {
    AllowedFieldSpec spec = specByPath.get(path);
    if (spec == null || value == null || !isValueValidForSpec(value, spec)) {
      return;
    }
    if (editorState != null && valuesEqual(readNestedValue(editorState, path), value)) {
      deduped.remove(path);
      return;
    }
    deduped.put(path, new ProposedChange(path, value, reason));
  }

  private static void augmentEntityName(
      String question,
      Map<String, AllowedFieldSpec> specByPath,
      Map<String, Object> editorState,
      Map<String, ProposedChange> deduped) {
    String explicitName = extractExplicitEntityName(question);
    if (explicitName == null || !specByPath.containsKey("name")) {
      return;
    }
    ProposedChange existingName = deduped.get("name");
    String reason =
        existingName != null
                && existingName.value != null
                && explicitName.equals(String.valueOf(existingName.value).trim())
                && existingName.reason != null
                && !existingName.reason.trim().isEmpty()
            ? existingName.reason
            : "Use requested name";
    putIfAllowedAndChanged("name", explicitName, reason, specByPath, editorState, deduped);
  }

  private static void augmentGroupSettings(
      String question,
      Map<String, AllowedFieldSpec> specByPath,
      Map<String, Object> editorState,
      Map<String, ProposedChange> deduped) {
    String lower = question.toLowerCase(Locale.ROOT);
    Integer requestedMaxGroups = extractMaxGroupCount(question);
    if (requestedMaxGroups != null) {
      putIfAllowedAndChanged(
          "group_options.max_groups",
          requestedMaxGroups,
          "Set maximum group count",
          specByPath,
          editorState,
          deduped);
    }
    Matcher advMatcher = MIN_ADVANCING_PATTERN.matcher(question);
    if (advMatcher.find()) {
      Integer adv = parseGroupNumberToken(advMatcher.group(1));
      if (adv != null && adv >= 0 && adv <= 10) {
        putIfAllowedAndChanged(
            "group_options.min_advancing",
            adv,
            "Set advancing driver count",
            specByPath,
            editorState,
            deduped);
      }
    }
    if (lower.contains("balance group") || lower.contains("balance seed")) {
      putIfAllowedAndChanged(
          "group_options.balance",
          Boolean.TRUE,
          "Balance drivers across groups",
          specByPath,
          editorState,
          deduped);
    }
    if (lower.contains("allow empty lane")) {
      putIfAllowedAndChanged(
          "group_options.allow_empty_lanes",
          Boolean.TRUE,
          "Allow empty lanes in group heats",
          specByPath,
          editorState,
          deduped);
    }
    if (lower.contains("force multiple")) {
      putIfAllowedAndChanged(
          "group_options.force_multiple_of_max",
          Boolean.TRUE,
          "Force multiple of maximum groups",
          specByPath,
          editorState,
          deduped);
    }
    if (lower.contains("interleave group") || lower.contains("rotate group")) {
      putIfAllowedAndChanged(
          "group_options.rotate_group_heats",
          Boolean.TRUE,
          "Interleave heats across groups",
          specByPath,
          editorState,
          deduped);
    }
    boolean hasGroupFieldChange =
        deduped.keySet().stream()
            .anyMatch(p -> p.startsWith("group_options.") && !"group_options.enabled".equals(p));
    boolean explicitGroupsEnable =
        USES_GROUPS_PATTERN.matcher(lower).find() && !lower.contains("disable group");
    if (hasGroupFieldChange || explicitGroupsEnable) {
      putIfAllowedAndChanged(
          "group_options.enabled",
          Boolean.TRUE,
          "Enable driver groups",
          specByPath,
          editorState,
          deduped);
    }
  }

  private static void augmentScoringAndTiming(
      String question,
      Map<String, AllowedFieldSpec> specByPath,
      Map<String, Object> editorState,
      Map<String, ProposedChange> deduped) {
    String lower = question.toLowerCase(Locale.ROOT);
    Matcher minLapMatcher = MIN_LAP_TIME_PATTERN.matcher(question);
    if (minLapMatcher.find()) {
      Double minLap = parsePositiveDouble(minLapMatcher.group(1));
      if (minLap != null) {
        putIfAllowedAndChanged(
            "min_lap_time", minLap, "Set minimum valid lap time", specByPath, editorState, deduped);
      }
    }
    Matcher driftMatcher = DRIFT_TIME_PATTERN.matcher(question);
    if (driftMatcher.find()) {
      Double drift = parsePositiveDouble(driftMatcher.group(1));
      if (drift != null) {
        putIfAllowedAndChanged(
            "drift_time", drift, "Set post-heat drift time", specByPath, editorState, deduped);
      }
    }
    Matcher lapMatcher = EXPLICIT_LAP_COUNT_PATTERN.matcher(question);
    if (lapMatcher.find()) {
      Integer laps = parseGroupNumberToken(lapMatcher.group(1));
      if (laps != null && laps >= 1) {
        putIfAllowedAndChanged(
            "heat_scoring.finish_method",
            "Lap",
            "End heats by lap count",
            specByPath,
            editorState,
            deduped);
        putIfAllowedAndChanged(
            "heat_scoring.finish_value",
            laps,
            laps + " laps per heat",
            specByPath,
            editorState,
            deduped);
      }
    } else {
      Matcher minMatcher = EXPLICIT_MINUTE_DURATION_PATTERN.matcher(question);
      if (minMatcher.find()) {
        Double mins = parsePositiveDouble(minMatcher.group(1));
        if (mins != null && mins > 0) {
          int seconds = (int) Math.round(mins * 60.0);
          putIfAllowedAndChanged(
              "heat_scoring.finish_method",
              "Timed",
              "End heats by elapsed time",
              specByPath,
              editorState,
              deduped);
          putIfAllowedAndChanged(
              "heat_scoring.finish_value",
              seconds,
              seconds + " seconds per heat",
              specByPath,
              editorState,
              deduped);
        }
      }
    }
    if (lower.contains("average lap") || lower.contains("avg lap")) {
      putIfAllowedAndChanged(
          "overall_scoring.ranking_method",
          "AVERAGE_LAP",
          "Rank overall standings by average lap time",
          specByPath,
          editorState,
          deduped);
    }
  }

  private static final Pattern QUOTED_NAME_PATTERN =
      Pattern.compile(
          "(?:\\b(?:named|called|titled|namens|hei[ßs]t|llamad[oa]|nomm[ée]e?|appel[ée]e?|chiamat[oa]|genaamd|chamad[oa])\\s*(?:is|=|:)?|\\bname\\s*(?:is|=|:|it|(?:the|this)\\s+(?:race|track|driver|team|car|slotcar|event|season))|\\bwith\\s+(?:the\\s+)?name\\s*(?:of|is|=|:)?|\\b(?:race|track|driver|team|car|slotcar|event|season)\\s+name\\s*(?:is|=|:)?)\\s*[\"']([^\"']{1,60})[\"']",
          Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
  private static final Pattern UNQUOTED_NAME_PATTERN =
      Pattern.compile(
          "(?:\\b(?:named|called|titled|namens|hei[ßs]t|llamad[oa]|nomm[ée]e?|appel[ée]e?|chiamat[oa]|genaamd|chamad[oa])\\s*(?:is|=|:)?|\\bname\\s*(?:is|=|:|it|(?:the|this)\\s+(?:race|track|driver|team|car|slotcar|event|season))|\\bwith\\s+(?:the\\s+)?name\\s*(?:of|is|=|:)?|\\b(?:race|track|driver|team|car|slotcar|event|season)\\s+name\\s*(?:is|=|:)?)\\s+([\\p{L}\\p{N}][\\p{L}\\p{N} _-]{0,40}?)(?=\\s+(?:that|with|which|using|for|and|where|when|if|in|on|at|to|from|mit|und|für|con|et|avec|con|met|com)\\b|[,.!?]|$)",
          Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
  private static final Pattern GROUPS_COUNT_BEFORE_PATTERN =
      Pattern.compile(
          "(?:\\bmax(?:imum)?(?:\\s+of)?\\s+|\\bup\\s+to\\s+|\\bat\\s+most\\s+)?(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)\\s+groups?\\b",
          Pattern.CASE_INSENSITIVE);
  private static final Pattern GROUPS_COUNT_AFTER_PATTERN =
      Pattern.compile(
          "\\bmax(?:imum)?\\s+groups?\\s*(?:set\\s+to|to|of|is|=|:)?\\s*(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)\\b",
          Pattern.CASE_INSENSITIVE);
  private static final Pattern MIN_ADVANCING_PATTERN =
      Pattern.compile(
          "\\b(?:min(?:imum)?|max(?:imum)?)\\s+advanc(?:ing|e)\\s*(?:set\\s+to|to|of|is|=|:)?\\s*(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)\\b",
          Pattern.CASE_INSENSITIVE);
  private static final Pattern USES_GROUPS_PATTERN =
      Pattern.compile("\\b(?:uses?|with|enable)\\s+groups?\\b", Pattern.CASE_INSENSITIVE);
  private static final Pattern MIN_LAP_TIME_PATTERN =
      Pattern.compile(
          "\\bmin(?:imum)?\\s+lap\\s+time\\s*(?:set\\s+to|to|of|is|=|:)?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:s|sec|seconds?)?\\b",
          Pattern.CASE_INSENSITIVE);
  private static final Pattern DRIFT_TIME_PATTERN =
      Pattern.compile(
          "\\bdrift\\s+time\\s*(?:set\\s+to|to|of|is|=|:)?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:s|sec|seconds?)?\\b",
          Pattern.CASE_INSENSITIVE);
  private static final Pattern EXPLICIT_LAP_COUNT_PATTERN =
      Pattern.compile(
          "\\b(\\d+)\\s*[\\s-]?laps?(?:\\s+(?:race|races|heat|heats|count|limit))?\\b",
          Pattern.CASE_INSENSITIVE);
  private static final Pattern EXPLICIT_MINUTE_DURATION_PATTERN =
      Pattern.compile(
          "\\b(\\d+(?:\\.\\d+)?)\\s*[\\s-]?(?:minutes?|mins?)\\b", Pattern.CASE_INSENSITIVE);

  private static String extractExplicitEntityName(String question) {
    String normalizedQuotes =
        question
            .replace('\u201c', '"')
            .replace('\u201d', '"')
            .replace('\u2018', '\'')
            .replace('\u2019', '\'');
    Matcher quoted = QUOTED_NAME_PATTERN.matcher(normalizedQuotes);
    if (quoted.find()) {
      String candidate = quoted.group(1).trim();
      if (!candidate.isEmpty() && !isPlaceholderEntityName(candidate)) {
        return candidate;
      }
    }
    Matcher unquoted = UNQUOTED_NAME_PATTERN.matcher(normalizedQuotes);
    if (unquoted.find()) {
      String candidate = unquoted.group(1).trim();
      if (!candidate.isEmpty() && !isPlaceholderEntityName(candidate)) {
        return candidate;
      }
    }
    return null;
  }

  private static final Pattern RENAME_PATTERN =
      Pattern.compile(
          "\\b(?:rename|re-name|umbenennen|renombrar|renommer|rinomina|hernoemen|renomear|nom)\\b|\\bname\\b",
          Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

  /** True when the question gives an explicit name ("named X", "called X") or asks to rename. */
  static boolean namesSomething(String question) {
    return extractExplicitEntityName(question) != null || RENAME_PATTERN.matcher(question).find();
  }

  private static Double parsePositiveDouble(String raw) {
    if (raw == null) {
      return null;
    }
    try {
      double parsed = Double.parseDouble(raw.trim());
      return parsed >= 0 ? parsed : null;
    } catch (NumberFormatException ignored) {
      return null;
    }
  }

  private static boolean isPlaceholderEntityName(String name) {
    String lower = name.trim().toLowerCase(Locale.ROOT);
    return lower.isEmpty()
        || "race".equals(lower)
        || "new race".equals(lower)
        || "track".equals(lower)
        || "new track".equals(lower)
        || "driver".equals(lower)
        || "new driver".equals(lower)
        || "team".equals(lower)
        || "new team".equals(lower)
        || "car".equals(lower)
        || "new car".equals(lower)
        || "slotcar".equals(lower)
        || "new slotcar".equals(lower)
        || "event".equals(lower)
        || "new event".equals(lower)
        || "season".equals(lower)
        || "new season".equals(lower)
        || "untitled".equals(lower);
  }

  private static Integer extractMaxGroupCount(String question) {
    Matcher after = GROUPS_COUNT_AFTER_PATTERN.matcher(question);
    if (after.find()) {
      Integer parsed = parseGroupNumberToken(after.group(1));
      if (parsed != null && parsed >= 1 && parsed <= 100) {
        return parsed;
      }
    }
    Matcher before = GROUPS_COUNT_BEFORE_PATTERN.matcher(question);
    if (before.find()) {
      Integer parsed = parseGroupNumberToken(before.group(1));
      if (parsed != null && parsed >= 1 && parsed <= 100) {
        return parsed;
      }
    }
    return null;
  }

  private static Integer parseGroupNumberToken(String token) {
    if (token == null) {
      return null;
    }
    String lower = token.trim().toLowerCase(Locale.ROOT);
    switch (lower) {
      case "one":
        return 1;
      case "two":
        return 2;
      case "three":
        return 3;
      case "four":
        return 4;
      case "five":
        return 5;
      case "six":
        return 6;
      case "seven":
        return 7;
      case "eight":
        return 8;
      case "nine":
        return 9;
      case "ten":
        return 10;
      default:
        try {
          return Integer.valueOf(lower);
        } catch (NumberFormatException ignored) {
          return null;
        }
    }
  }

  static boolean wantsNewEntity(String question) {
    if (question == null) {
      return false;
    }
    String lower = question.toLowerCase(Locale.ROOT);
    return lower.contains("create a new ")
        || lower.contains("create new ")
        || lower.contains("make a new ")
        || lower.contains("start a new ")
        || lower.contains("new race")
        || lower.contains("new track")
        || lower.contains("new driver")
        || lower.contains("new team")
        || lower.contains("new car")
        || lower.contains("new slotcar")
        || lower.contains("new event")
        || lower.contains("new season");
  }

  private static boolean wantsPracticeMode(String question) {
    if (question == null) {
      return false;
    }
    String lower = question.toLowerCase(Locale.ROOT);
    return lower.contains("practice")
        || lower.contains("qualif")
        || lower.contains("unranked")
        || lower.contains("non-ranking")
        || lower.contains("warm up")
        || lower.contains("warmup")
        || lower.contains("übung")
        || lower.contains("training")
        || lower.contains("práctica")
        || lower.contains("entrenamiento")
        || lower.contains("entraînement")
        || lower.contains("essais")
        || lower.contains("allenamento")
        || lower.contains("prove")
        || lower.contains("oefen")
        || lower.contains("treino")
        || lower.contains("prática");
  }

  private static String sanitizeEchoAnswer(
      String answer, String question, List<ProposedChange> changes, boolean createNew) {
    if (changes == null || changes.isEmpty()) {
      return answer;
    }
    String cleanAns = normalizeForCompare(answer);
    String cleanQ = normalizeForCompare(question);
    if (cleanAns.isEmpty() || cleanAns.equals(cleanQ)) {
      StringBuilder sb = new StringBuilder();
      sb.append(
          createNew
              ? "Prepared a new configuration with these settings:"
              : "Prepared the following configuration changes:");
      for (ProposedChange c : changes) {
        sb.append("\n- `").append(c.path).append("`: `").append(c.value).append('`');
        if (c.reason != null && !c.reason.trim().isEmpty()) {
          sb.append(" — ").append(c.reason.trim());
        }
      }
      return sb.toString();
    }
    return answer;
  }

  private static String normalizeForCompare(String text) {
    if (text == null) {
      return "";
    }
    return text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim();
  }

  private static final Set<String> TOOLBAR_STEP_IDS =
      new HashSet<>(
          Arrays.asList("report-bug-btn", "edit-track-btn", "help-center-btn", "help-track-btn"));

  static String sanitizeNavigateTo(
      String navigateTo,
      String currentPage,
      List<ScoredChunk> snippets,
      List<String> helpStepIds,
      List<ProposedChange> proposedChanges,
      String question) {
    return sanitizeNavigateTo(
        navigateTo, currentPage, snippets, helpStepIds, proposedChanges, question, null);
  }

  static String sanitizeNavigateTo(
      String navigateTo,
      String currentPage,
      List<ScoredChunk> snippets,
      List<String> helpStepIds,
      List<ProposedChange> proposedChanges,
      String question,
      AssistantPageMap.Route route) {
    if (helpStepIds != null) {
      for (String id : helpStepIds) {
        if (TOOLBAR_STEP_IDS.contains(id)) {
          return null;
        }
      }
    }
    String clean = trimOrNull(navigateTo);
    String qLower = question != null ? question.toLowerCase(Locale.ROOT) : "";
    if (clean == null) {
      return inferCrossPageNavigation(
          currentPage, snippets, helpStepIds, proposedChanges, qLower, route);
    }
    String targetSlug = clean.startsWith("/") ? clean.substring(1) : clean;
    if (targetSlug.isEmpty()) {
      return null;
    }
    String normalizedRoute = "/" + targetSlug;
    if (currentPage != null && targetSlug.equals(currentPage)) {
      return null;
    }
    if (route != null && route.crossPage && targetSlug.equals(route.targetPage)) {
      return normalizedRoute;
    }
    String slugTopic = targetSlug.replace("-", " ");
    if (!slugTopic.isEmpty() && qLower.contains(slugTopic)) {
      return normalizedRoute;
    }
    if ("track-editor".equals(targetSlug)
        && AssistantUiTargetMatcher.isCrossPageTrackQuestion(currentPage, question)) {
      return normalizedRoute;
    }
    if (snippets != null) {
      for (ScoredChunk sc : snippets) {
        if (sc == null || sc.chunk == null) {
          continue;
        }
        if (targetSlug.equals(sc.chunk.page)
            || (sc.chunk.url != null && sc.chunk.url.contains(targetSlug))) {
          return normalizedRoute;
        }
      }
    }
    return null;
  }

  private static String inferCrossPageNavigation(
      String currentPage,
      List<ScoredChunk> snippets,
      List<String> helpStepIds,
      List<ProposedChange> proposedChanges,
      String qLower,
      AssistantPageMap.Route route) {
    boolean onlySetupMenuTargets =
        helpStepIds != null
            && !helpStepIds.isEmpty()
            && helpStepIds.stream().allMatch(id -> id != null && id.startsWith("setup-menu-"));
    if ((helpStepIds != null && !helpStepIds.isEmpty() && !onlySetupMenuTargets)
        || (proposedChanges != null && !proposedChanges.isEmpty())) {
      return null;
    }
    if (AssistantUiTargetMatcher.isCrossPageTrackQuestion(currentPage, qLower)) {
      return "/track-editor";
    }
    boolean asksWhereOrConfig =
        qLower.startsWith("where ")
            || qLower.contains("where do i")
            || qLower.contains("where can i")
            || qLower.contains("configure ")
            || qLower.contains("set up ")
            || qLower.contains("setup ")
            || qLower.contains("open ")
            || qLower.contains("deleted")
            || qLower.contains("restore")
            || qLower.contains("recover")
            || qLower.contains("get them back")
            || qLower.contains("get it back")
            || qLower.contains("factory reset")
            || qLower.contains("reset to factory");
    if (!asksWhereOrConfig) {
      return null;
    }
    if (route != null && route.crossPage && route.targetPage != null) {
      return "/" + route.targetPage;
    }
    if (snippets == null || snippets.isEmpty()) {
      return null;
    }
    KnowledgeChunk top = snippets.get(0).chunk;
    if (top != null && top.page != null && !top.page.isEmpty() && !top.page.equals(currentPage)) {
      return "/" + top.page;
    }
    return null;
  }

  private static String normalizeToken(String text) {
    if (text == null) {
      return "";
    }
    return text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "");
  }

  private static boolean wantsConfigurationChange(String question) {
    if (question == null) {
      return false;
    }
    String lower = question.trim().toLowerCase(Locale.ROOT);
    if (lower.startsWith("how ")
        || lower.startsWith("what ")
        || lower.startsWith("why ")
        || lower.startsWith("where ")
        || lower.startsWith("when ")) {
      return false;
    }
    return lower.contains("set ")
        || lower.contains("configure")
        || lower.contains("setup")
        || lower.contains("make ")
        || lower.contains("create ")
        || lower.contains("build ")
        || lower.contains("enable ")
        || lower.contains("change ");
  }

  private static Object coerceValueForSpec(Object value, AllowedFieldSpec spec) {
    if (value == null) {
      return null;
    }
    if (spec.enumValues != null && !spec.enumValues.isEmpty()) {
      String str = String.valueOf(value);
      if (spec.enumValues.contains(str)) {
        return str;
      }
      String norm = normalizeToken(str);
      for (String candidate : spec.enumValues) {
        if (normalizeToken(candidate).equals(norm)) {
          return candidate;
        }
      }
      if ("overall_scoring.ranking_method".equals(spec.path) && norm.startsWith("averagelap")) {
        return "AVERAGE_LAP";
      }
      return value;
    }
    if ("number".equals(spec.type) && value instanceof String) {
      try {
        return Double.valueOf(((String) value).trim());
      } catch (NumberFormatException ignored) {
        return value;
      }
    }
    if ("boolean".equals(spec.type) && value instanceof String) {
      String trimmed = ((String) value).trim().toLowerCase(Locale.ROOT);
      if ("true".equals(trimmed)) {
        return Boolean.TRUE;
      }
      if ("false".equals(trimmed)) {
        return Boolean.FALSE;
      }
    }
    return value;
  }

  private static Object readNestedValue(Map<String, Object> root, String path) {
    if (root == null || path == null || path.isEmpty()) {
      return null;
    }
    Object current = root;
    for (String part : path.split("\\.")) {
      if (!(current instanceof Map)) {
        return null;
      }
      current = ((Map<?, ?>) current).get(part);
      if (current == null) {
        return null;
      }
    }
    return current;
  }

  private static boolean valuesEqual(Object a, Object b) {
    if (a == b) {
      return true;
    }
    if (a == null || b == null) {
      return false;
    }
    if (a instanceof Number && b instanceof Number) {
      return Double.compare(((Number) a).doubleValue(), ((Number) b).doubleValue()) == 0;
    }
    return a.equals(b);
  }

  private static boolean isValueValidForSpec(Object value, AllowedFieldSpec spec) {
    if (value == null) {
      return false;
    }
    if (spec.enumValues != null && !spec.enumValues.isEmpty()) {
      return spec.enumValues.contains(String.valueOf(value));
    }
    if ("boolean".equals(spec.type)) {
      return value instanceof Boolean;
    }
    if ("number".equals(spec.type)) {
      if (!(value instanceof Number)) {
        return false;
      }
      double num = ((Number) value).doubleValue();
      if (spec.min != null && num < spec.min) {
        return false;
      }
      if (spec.max != null && num > spec.max) {
        return false;
      }
      return true;
    }
    return true;
  }

  private List<Map<String, Object>> toPromptSnippets(
      List<ScoredChunk> snippets,
      List<KnowledgeRecipe> recipes,
      String question,
      String page,
      AssistantPageMap.Route route) {
    List<Map<String, Object>> list = new ArrayList<>();
    if (!pageMap.isEmpty()) {
      list.add(pageMap.toPromptSnippet(page, route));
    }
    boolean applyQuery = wantsConfigurationChange(question);
    boolean practiceRequested = wantsPracticeMode(question);
    if (applyQuery && recipes != null) {
      addRecipeSnippets(list, recipes, practiceRequested);
    }
    for (ScoredChunk sc : snippets) {
      Map<String, Object> m = new HashMap<>();
      m.put("title", sc.chunk.title);
      m.put("sourceName", sc.chunk.sourceName);
      m.put("sourceScope", sc.chunk.sourceScope);
      m.put("page", sc.chunk.page);
      m.put("content", truncate(sc.chunk.content, 1400));
      list.add(m);
    }
    if (!applyQuery && recipes != null) {
      addRecipeSnippets(list, recipes, practiceRequested);
    }
    return list;
  }

  private void addRecipeSnippets(
      List<Map<String, Object>> list, List<KnowledgeRecipe> recipes, boolean practiceRequested) {
    int added = 0;
    for (int i = 0; i < recipes.size() && added < 2; i++) {
      KnowledgeRecipe recipe = recipes.get(i);
      if (!practiceRequested && isPracticeRecipe(recipe)) {
        continue;
      }
      try {
        Map<String, Object> m = new HashMap<>();
        m.put("title", "Curated Recipe: " + recipe.title);
        m.put("sourceName", "RC2 Recipe");
        m.put("sourceScope", "rc2_docs");
        m.put("page", recipe.page);
        m.put(
            "content",
            (recipe.description != null ? recipe.description : "")
                + " | Recommended changes JSON: "
                + mapper.writeValueAsString(recipe.changes));
        list.add(m);
        added++;
      } catch (Exception ignored) {
        // Skip unserializable recipe
      }
    }
  }

  private static boolean isPracticeRecipe(KnowledgeRecipe recipe) {
    if (recipe == null || recipe.changes == null) {
      return false;
    }
    for (ProposedChange change : recipe.changes) {
      if (change != null && "practice".equals(change.path) && Boolean.TRUE.equals(change.value)) {
        return true;
      }
    }
    return false;
  }

  private List<AssistantCitation> buildCitations(List<ScoredChunk> snippets) {
    List<AssistantCitation> citations = new ArrayList<>();
    for (int i = 0; i < snippets.size() && i < 3; i++) {
      ScoredChunk sc = snippets.get(i);
      citations.add(
          new AssistantCitation(
              sc.chunk.title,
              sc.chunk.sourceName,
              sc.chunk.sourceScope,
              sc.chunk.url,
              truncate(sc.chunk.content, 180)));
    }
    return citations;
  }

  private static String truncate(String text, int maxLen) {
    if (text == null || text.length() <= maxLen) {
      return text;
    }
    return text.substring(0, maxLen) + "...";
  }

  private static String trimOrNull(String val) {
    if (val == null) {
      return null;
    }
    String t = val.trim();
    return t.isEmpty() ? null : t;
  }

  private static AssistantSettings copySettings(AssistantSettings src) {
    AssistantSettings copy = new AssistantSettings();
    copy.providerMode = src.providerMode;
    copy.communityHubUrl = src.communityHubUrl;
    copy.kbBaseUrl = src.kbBaseUrl;
    copy.apiKey = src.apiKey;
    copy.model = src.model;
    copy.ollamaUrl = src.ollamaUrl;
    copy.autoUpdateKb = src.autoUpdateKb;
    return copy;
  }

  private AssistantSettings loadSettings() {
    if (settingsPath != null && Files.exists(settingsPath)) {
      try {
        return mapper.readValue(Files.readAllBytes(settingsPath), AssistantSettings.class);
      } catch (Exception e) {
        logger.warn("Failed to load assistant settings: {}", e.getMessage());
      }
    }
    return new AssistantSettings();
  }

  private void saveSettings() {
    if (settingsPath == null) {
      return;
    }
    try {
      Path parent = settingsPath.getParent();
      if (parent != null) {
        Files.createDirectories(parent);
      }
      byte[] bytes = mapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(settings);
      Files.write(settingsPath, bytes);
    } catch (Exception e) {
      logger.error("Failed to save assistant settings: {}", e.getMessage());
    }
  }

  private static HttpPostTransport defaultPostTransport() {
    return (urlStr, headers, jsonBody) -> {
      HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
      conn.setRequestMethod("POST");
      conn.setDoOutput(true);
      conn.setConnectTimeout(6000);
      conn.setReadTimeout(25000);
      conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
      applyHeaders(conn, headers);
      try (OutputStream os = conn.getOutputStream()) {
        os.write(jsonBody.getBytes(StandardCharsets.UTF_8));
      }
      return readHttpResult(conn);
    };
  }

  private static HttpGetTransport defaultGetTransport() {
    return (urlStr, headers) -> {
      HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
      conn.setRequestMethod("GET");
      conn.setConnectTimeout(2500);
      conn.setReadTimeout(2500);
      applyHeaders(conn, headers);
      return readHttpResult(conn);
    };
  }

  private static void applyHeaders(HttpURLConnection conn, Map<String, String> headers) {
    if (headers != null) {
      for (Map.Entry<String, String> entry : headers.entrySet()) {
        conn.setRequestProperty(entry.getKey(), entry.getValue());
      }
    }
  }

  private static HttpResult readHttpResult(HttpURLConnection conn) throws IOException {
    int status = conn.getResponseCode();
    InputStream is = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
    String body = "";
    if (is != null) {
      try (InputStream stream = is;
          ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
        byte[] buf = new byte[4096];
        int n;
        while ((n = stream.read(buf)) != -1) {
          bos.write(buf, 0, n);
        }
        body = new String(bos.toByteArray(), StandardCharsets.UTF_8);
      }
    }
    conn.disconnect();
    return new HttpResult(status, body);
  }
}
