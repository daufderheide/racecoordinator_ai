package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;
import org.junit.Test;

public class AssistantPageMapTest {

  static final String TEST_MAP =
      "{\"version\":1,"
          + "\"overview\":\"RC AI runs slot car races.\","
          + "\"pages\":{"
          + "\"race-editor\":{\"title\":\"Race Editor\",\"openFrom\":\"Setup > Races\","
          + "\"purpose\":\"Race formats.\",\"sections\":[\"General\",\"Heats\"],"
          + "\"commonTasks\":[\"Practice session: turn on Practice\"],\"notHere\":[]},"
          + "\"driver-editor\":{\"title\":\"Driver Editor\",\"openFrom\":\"Setup > Drivers\","
          + "\"purpose\":\"Drivers.\",\"sections\":[\"Name\"],\"commonTasks\":[],"
          + "\"notHere\":[\"Practice sessions: use race-editor\"]},"
          + "\"track-editor\":{\"title\":\"Track Editor\",\"purpose\":\"Tracks.\"}},"
          + "\"intents\":["
          + "{\"keywords\":[\"practice session\",\"practice race\"],\"page\":\"race-editor\","
          + "\"hint\":\"A practice session is a race with Practice turned on.\"},"
          + "{\"keywords\":[\"lane colour\",\"lane\"],\"page\":\"track-editor\","
          + "\"hint\":\"Lanes are set up in the Track Editor.\"},"
          + "{\"keywords\":[\"helmet\"],\"page\":\"driver-editor\",\"hint\":\"Helmets belong to drivers.\"}"
          + "]}";

  static AssistantPageMap testMap() throws Exception {
    return AssistantPageMap.parse(new ObjectMapper().readTree(TEST_MAP));
  }

  @Test
  public void practiceSessionFromDriverEditorBelongsToRaceEditor() throws Exception {
    AssistantPageMap.Route r =
        testMap()
            .route(
                "Hey, I made two drivers for myself, James and bjorn and would like to setup a"
                    + " practice session for myself",
                "driver-editor");
    assertEquals("race-editor", r.targetPage);
    assertTrue(r.crossPage);
    assertTrue(r.hint.contains("Practice"));
  }

  @Test
  public void samePageIsNotCrossPage() throws Exception {
    AssistantPageMap.Route r = testMap().route("Set up a practice session", "race-editor");
    assertEquals("race-editor", r.targetPage);
    assertFalse(r.crossPage);
  }

  @Test
  public void workingOnTheCurrentItemStaysOnThePage() throws Exception {
    AssistantPageMap map = testMap();
    assertFalse(
        map.route("Rename this driver for the practice session", "driver-editor").crossPage);
    assertFalse(map.route("Create a new driver for practice sessions", "driver-editor").crossPage);
    assertFalse(map.route("Change the driver's helmet for the lane", "driver-editor").crossPage);
  }

  @Test
  public void longestPhraseWins() throws Exception {
    AssistantPageMap.Route r = testMap().route("How do I change a lane colour?", "race-editor");
    assertEquals("track-editor", r.targetPage);
    assertEquals("Lanes are set up in the Track Editor.", r.hint);
  }

  @Test
  public void phrasesMatchWholeWordsAndPlurals() {
    assertTrue(AssistantPageMap.containsPhrase(" two practice sessions ", "practice session"));
    assertTrue(AssistantPageMap.containsPhrase(" a lane? ", "lane"));
    assertFalse(AssistantPageMap.containsPhrase(" planes ", "lane"));
    assertFalse(AssistantPageMap.containsPhrase(" lanesplit ", "lane"));
  }

  @Test
  public void noMatchOrEmptyQuestionGivesNoRoute() throws Exception {
    AssistantPageMap map = testMap();
    assertNull(map.route("What is ELO?", "race-editor").targetPage);
    assertNull(map.route("", "race-editor").targetPage);
    assertNull(map.route(null, "race-editor").targetPage);
  }

  @Test
  public void promptSnippetHasOverviewBothPagesHintAndRoutingRule() throws Exception {
    AssistantPageMap map = testMap();
    AssistantPageMap.Route r = map.route("set up a practice session", "driver-editor");
    Map<String, Object> snippet = map.toPromptSnippet("driver-editor", r);
    String content = (String) snippet.get("content");
    assertEquals(AssistantPageMap.SNIPPET_TITLE, snippet.get("title"));
    assertEquals("race-editor", snippet.get("page"));
    assertTrue(content.contains("RC AI runs slot car races."));
    assertTrue(content.contains("CURRENT PAGE (driver-editor)"));
    assertTrue(content.contains("PAGE THIS QUESTION BELONGS TO (race-editor)"));
    assertTrue(content.contains("Open from: Setup > Races"));
    assertTrue(content.contains("ROUTING HINT: A practice session"));
    assertTrue(content.contains("set navigateTo to /race-editor"));
  }

  @Test
  public void promptSnippetOnTheRightPageHasNoRoutingRule() throws Exception {
    AssistantPageMap map = testMap();
    AssistantPageMap.Route r = map.route("set up a practice session", "race-editor");
    String content = (String) map.toPromptSnippet("race-editor", r).get("content");
    assertFalse(content.contains("PAGE THIS QUESTION BELONGS TO"));
    assertFalse(content.contains("set navigateTo"));
  }

  @Test
  public void brokenOrMissingMapIsEmptyAndNeverRoutes() throws Exception {
    AssistantPageMap empty = AssistantPageMap.parse(new ObjectMapper().readTree("{}"));
    assertTrue(empty.isEmpty());
    assertFalse(empty.route("set up a practice session", "driver-editor").crossPage);
  }

  @Test
  public void bundledMapLoadsAndOnlyPointsAtRealPages() throws Exception {
    AssistantPageMap map = AssistantPageMap.loadFromClasspath();
    assertFalse("bundled page map should load", map.isEmpty());
    assertNotNull(map.page("race-editor"));
    assertNotNull(map.page("driver-editor"));

    JsonNode root =
        new ObjectMapper()
            .readTree(AssistantPageMap.class.getResourceAsStream(AssistantPageMap.RESOURCE));
    Set<String> pages = new HashSet<>();
    root.path("pages").fieldNames().forEachRemaining(pages::add);
    assertTrue(root.path("overview").asText().length() <= 1200);
    for (Iterator<JsonNode> it = root.path("intents").elements(); it.hasNext(); ) {
      JsonNode intent = it.next();
      assertTrue(
          "intent points at unknown page " + intent.path("page").asText(),
          pages.contains(intent.path("page").asText()));
    }
    for (String route : Arrays.asList("race-editor", "track-editor", "driver-editor")) {
      assertTrue(route + " text too long", map.page(route).text.length() <= 1400);
    }
  }

  @Test
  public void bundledMapSendsPracticeSessionsToTheRaceEditor() {
    AssistantPageMap.Route r =
        AssistantPageMap.loadFromClasspath()
            .route("I would like to set up a practice session for myself", "driver-editor");
    assertEquals("race-editor", r.targetPage);
    assertTrue(r.crossPage);
  }
}
