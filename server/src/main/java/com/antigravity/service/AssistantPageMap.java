package com.antigravity.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * A short "map of the app" (assistant/page-map.json) that is sent with every Assistant question, so
 * even a small model knows which page does what. It also routes a request to the page that owns it:
 * asked from the Driver Editor to "set up a practice session", the right answer is the Race Editor,
 * not a driver rename.
 */
public final class AssistantPageMap {

  private static final Logger logger = LoggerFactory.getLogger(AssistantPageMap.class);
  static final String RESOURCE = "/assistant/page-map.json";
  static final String SNIPPET_TITLE = "RC AI page map";

  /** The editor pages and the words that mean "the thing this page edits". */
  private static final Map<String, Pattern> PAGE_ENTITY_PATTERNS = buildEntityPatterns();

  private static volatile AssistantPageMap defaultInstance;

  private final String overview;
  private final Map<String, PageInfo> pages;
  private final List<Intent> intents;

  /** One page of the app, as described in the map. */
  public static final class PageInfo {
    public final String route;
    public final String title;
    public final String text;

    PageInfo(String route, String title, String text) {
      this.route = route;
      this.title = title;
      this.text = text;
    }
  }

  /** A request phrase and the page it belongs to. */
  public static final class Intent {
    public final List<String> keywords;
    public final String page;
    public final String hint;

    Intent(List<String> keywords, String page, String hint) {
      this.keywords = keywords;
      this.page = page;
      this.hint = hint;
    }
  }

  /** Where a question belongs, compared with the page it was asked on. */
  public static final class Route {
    public final String targetPage;
    public final String hint;
    public final boolean crossPage;

    Route(String targetPage, String hint, boolean crossPage) {
      this.targetPage = targetPage;
      this.hint = hint;
      this.crossPage = crossPage;
    }
  }

  AssistantPageMap(String overview, Map<String, PageInfo> pages, List<Intent> intents) {
    this.overview = overview != null ? overview : "";
    this.pages = pages != null ? pages : Collections.emptyMap();
    this.intents = intents != null ? intents : Collections.emptyList();
  }

  /** The map bundled with the server; an empty map if the file is missing or broken. */
  public static AssistantPageMap getDefault() {
    AssistantPageMap local = defaultInstance;
    if (local == null) {
      synchronized (AssistantPageMap.class) {
        local = defaultInstance;
        if (local == null) {
          local = loadFromClasspath();
          defaultInstance = local;
        }
      }
    }
    return local;
  }

  static AssistantPageMap loadFromClasspath() {
    try (InputStream in = AssistantPageMap.class.getResourceAsStream(RESOURCE)) {
      if (in == null) {
        logger.warn("Assistant page map {} not found; answering without it", RESOURCE);
        return new AssistantPageMap("", null, null);
      }
      return parse(new ObjectMapper().readTree(in));
    } catch (Exception e) {
      logger.warn("Could not read assistant page map: {}", e.getMessage());
      return new AssistantPageMap("", null, null);
    }
  }

  static AssistantPageMap parse(JsonNode root) {
    Map<String, PageInfo> pages = new LinkedHashMap<>();
    JsonNode pagesNode = root.path("pages");
    pagesNode
        .fields()
        .forEachRemaining(
            e -> pages.put(e.getKey(), new PageInfo(e.getKey(), title(e), describe(e.getValue()))));
    List<Intent> intents = new ArrayList<>();
    for (JsonNode node : root.path("intents")) {
      List<String> keywords = new ArrayList<>();
      for (JsonNode k : node.path("keywords")) {
        String kw = k.asText("").trim().toLowerCase(Locale.ROOT);
        if (!kw.isEmpty()) {
          keywords.add(kw);
        }
      }
      String page = node.path("page").asText("").trim();
      if (!keywords.isEmpty() && !page.isEmpty()) {
        intents.add(new Intent(keywords, page, node.path("hint").asText("")));
      }
    }
    return new AssistantPageMap(root.path("overview").asText(""), pages, intents);
  }

  private static String title(Map.Entry<String, JsonNode> e) {
    String t = e.getValue().path("title").asText("");
    return t.isEmpty() ? e.getKey() : t;
  }

  private static String describe(JsonNode page) {
    StringBuilder sb = new StringBuilder();
    appendLine(sb, "Title", page.path("title").asText(""));
    appendLine(sb, "Open from", page.path("openFrom").asText(""));
    appendLine(sb, "Purpose", page.path("purpose").asText(""));
    appendList(sb, "Sections", page.path("sections"), ", ");
    appendList(sb, "Common tasks", page.path("commonTasks"), "; ");
    appendList(sb, "Not here", page.path("notHere"), "; ");
    return sb.toString().trim();
  }

  private static void appendLine(StringBuilder sb, String label, String value) {
    if (value != null && !value.trim().isEmpty()) {
      sb.append(label).append(": ").append(value.trim()).append('\n');
    }
  }

  private static void appendList(StringBuilder sb, String label, JsonNode arr, String sep) {
    List<String> items = new ArrayList<>();
    for (JsonNode n : arr) {
      String s = n.asText("").trim();
      if (!s.isEmpty()) {
        items.add(s);
      }
    }
    if (!items.isEmpty()) {
      appendLine(sb, label, String.join(sep, items));
    }
  }

  public boolean isEmpty() {
    return overview.isEmpty() && pages.isEmpty();
  }

  public PageInfo page(String route) {
    return route == null ? null : pages.get(route);
  }

  /**
   * Finds the page a question belongs to. The longest matching intent phrase wins, so "practice
   * session" beats a generic word. A question that clearly works on the current page's own item
   * ("rename this driver", "create a new team") stays on the current page.
   */
  public Route route(String question, String currentPage) {
    if (question == null || question.trim().isEmpty()) {
      return new Route(null, null, false);
    }
    String lower = " " + question.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ") + " ";
    Intent best = null;
    int bestLen = 0;
    for (Intent intent : intents) {
      for (String kw : intent.keywords) {
        if (kw.length() > bestLen && containsPhrase(lower, kw)) {
          best = intent;
          bestLen = kw.length();
        }
      }
    }
    if (best == null) {
      return new Route(null, null, false);
    }
    boolean cross =
        currentPage != null
            && !best.page.equals(currentPage)
            && !worksOnCurrentEntity(lower, currentPage);
    return new Route(best.page, best.hint, cross);
  }

  static boolean containsPhrase(String paddedLower, String phrase) {
    int from = 0;
    while (true) {
      int idx = paddedLower.indexOf(phrase, from);
      if (idx < 0) {
        return false;
      }
      int end = idx + phrase.length();
      if (end < paddedLower.length() && paddedLower.charAt(end) == 's') {
        end++; // "practice sessions" still matches "practice session"
      }
      boolean startOk = idx == 0 || !Character.isLetterOrDigit(paddedLower.charAt(idx - 1));
      boolean endOk =
          end >= paddedLower.length() || !Character.isLetterOrDigit(paddedLower.charAt(end));
      if (startOk && endOk) {
        return true;
      }
      from = idx + 1;
    }
  }

  static boolean worksOnCurrentEntity(String lower, String currentPage) {
    Pattern p = PAGE_ENTITY_PATTERNS.get(currentPage);
    return p != null && p.matcher(lower).find();
  }

  private static Map<String, Pattern> buildEntityPatterns() {
    Map<String, String> nouns = new HashMap<>();
    nouns.put("race-editor", "race");
    nouns.put("track-editor", "track");
    nouns.put("driver-editor", "driver|racer");
    nouns.put("team-editor", "team");
    nouns.put("car-editor", "car|slotcar|slot car");
    nouns.put("event-editor", "event");
    nouns.put("season-editor", "season");
    Map<String, Pattern> map = new HashMap<>();
    for (Map.Entry<String, String> e : nouns.entrySet()) {
      String n = "(?:" + e.getValue() + ")";
      map.put(
          e.getKey(),
          Pattern.compile(
              "\\b(?:rename|delete|remove|edit|update)\\s+(?:this|the|that|my)\\s+"
                  + n
                  + "\\b|\\b(?:create|add|make|new)\\s+(?:a\\s+|an\\s+|another\\s+)?(?:new\\s+)?"
                  + n
                  + "\\b|\\bthis\\s+"
                  + n
                  + "\\b|\\b"
                  + n
                  + "(?:'s)?\\s+(?:name|nickname|colou?r|helmet|picture|photo|avatar)\\b"));
    }
    return Collections.unmodifiableMap(map);
  }

  /**
   * The map as one prompt snippet: the overview, the current page, and the page the question
   * belongs to (when that is a different page), plus the routing hint.
   */
  public Map<String, Object> toPromptSnippet(String currentPage, Route route) {
    StringBuilder sb = new StringBuilder();
    if (!overview.isEmpty()) {
      sb.append(overview.trim()).append("\n\n");
    }
    PageInfo here = page(currentPage);
    if (here != null) {
      sb.append("CURRENT PAGE (")
          .append(here.route)
          .append("):\n")
          .append(here.text)
          .append("\n\n");
    }
    if (route != null && route.targetPage != null && !route.targetPage.equals(currentPage)) {
      PageInfo target = page(route.targetPage);
      if (target != null) {
        sb.append("PAGE THIS QUESTION BELONGS TO (")
            .append(target.route)
            .append("):\n")
            .append(target.text)
            .append("\n\n");
      }
    }
    if (route != null && route.hint != null && !route.hint.trim().isEmpty()) {
      sb.append("ROUTING HINT: ").append(route.hint.trim()).append('\n');
    }
    if (route != null && route.crossPage) {
      sb.append(
              "This request belongs to another page: do not propose changes on the current page;"
                  + " explain where to go and set navigateTo to /")
          .append(route.targetPage)
          .append(".\n");
    }
    sb.append("OTHER PAGES: ").append(String.join(", ", pages.keySet()));
    Map<String, Object> m = new HashMap<>();
    m.put("title", SNIPPET_TITLE);
    m.put("sourceName", "RC AI Page Map");
    m.put("sourceScope", "rcai_docs");
    m.put("page", route != null && route.targetPage != null ? route.targetPage : currentPage);
    m.put("content", sb.toString().trim());
    return m;
  }

  private static final Pattern POLITE_REQUEST_LEAD =
      Pattern.compile("^(please|can you|could you|would you|will you)\\b\\s*");
  private static final Pattern QUESTION_LEAD =
      Pattern.compile(
          "^(how|what|what's|whats|why|where|when|which|who|is|are|does|do|did|should"
              + "|explain|tell me)\\b");

  /** "rotation set", "audio set"... are things, not the verb "to set". */
  private static final Pattern SET_AS_NOUN =
      Pattern.compile("\\b(rotation|audio|image|asset|sound|color|colour)\\s+sets?\\b");

  private static final Pattern CHANGE_VERB =
      Pattern.compile(
          "\\b(set|set up|setup|configure|make|create|build|enable|disable|change|turn on"
              + "|turn off|add)\\b");

  /**
   * True when the user asks for something to be changed, used to decide whether a request that
   * belongs to another page is redirected there. Questions ("What's the difference between a custom
   * rotation set and a custom rotation?") are answered where they are asked.
   */
  static boolean isChangeRequest(String question) {
    if (question == null) {
      return false;
    }
    String lower = question.trim().toLowerCase(Locale.ROOT).replace('\u2019', '\'');
    Matcher polite = POLITE_REQUEST_LEAD.matcher(lower);
    if (polite.find()) {
      lower = lower.substring(polite.end());
    } else if (QUESTION_LEAD.matcher(lower).find()
        || lower.contains("difference")
        || lower.endsWith("?")) {
      return false;
    }
    return CHANGE_VERB.matcher(SET_AS_NOUN.matcher(lower).replaceAll("")).find();
  }
}
