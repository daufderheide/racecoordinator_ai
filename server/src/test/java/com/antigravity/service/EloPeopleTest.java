package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.EloSyncBundle.SyncedEntry;
import com.antigravity.models.EloSyncBundle.SyncedPerson;
import com.antigravity.models.EloSyncBundle.SyncedRace;
import com.antigravity.models.EloSyncDecision;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.Test;

/** The matching rules of Club Sync by global id (#1328). */
public class EloPeopleTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  private static final String HERE = "aaaaaaaa-0000-4000-8000-000000000000";
  private static final String PC_B = "bbbbbbbb-0000-4000-8000-000000000000";
  private static final String PC_C = "cccccccc-0000-4000-8000-000000000000";

  private static final String U1 = "11111111-1111-4111-8111-111111111111";
  private static final String U2 = "22222222-2222-4222-8222-222222222222";
  private static final String U3 = "33333333-3333-4333-8333-333333333333";

  private static Driver local(String id, String name, String nick, String uid) throws Exception {
    return MAPPER.readValue(
        "{\"@id\":1,\"entity_id\":\""
            + id
            + "\",\"name\":\""
            + name
            + "\",\"nickname\":\""
            + nick
            + "\""
            + (uid != null ? ",\"uid\":\"" + uid + "\"" : "")
            + "}",
        Driver.class);
  }

  private static SyncedEntry entry(String uid, String name, String nick) {
    SyncedEntry e = new SyncedEntry();
    e.setKind("driver");
    e.setRank(1);
    e.setName(name);
    e.setNickname(nick);
    e.setUid(uid);
    return e;
  }

  private static SyncedRace race(String pc, long at, SyncedEntry... entries) {
    SyncedRace r = new SyncedRace();
    r.setFingerprint("fp-" + at);
    r.setTimestamp(at);
    r.setInstallationId(pc);
    r.setSourceTrackId("trk-" + (pc != null ? pc.substring(0, 4) : "old"));
    r.setSourceTrackName("Track " + (pc != null ? pc.substring(0, 1) : "?"));
    r.setEntries(new ArrayList<>(Arrays.asList(entries)));
    return r;
  }

  private static EloSyncDecision answer(String a, String b, boolean same, long at) {
    return new EloSyncDecision(a, b, same ? "same" : "different", at, null);
  }

  private static EloPeople people(
      List<Driver> locals, List<SyncedRace> races, EloSyncDecision... answers) {
    return EloPeople.build(locals, races, Arrays.asList(answers), HERE);
  }

  @Test
  public void theSameIdIsTheSameDriverWhateverTheName() throws Exception {
    Driver dave = local("d1", "Dave", "Dave", U1);
    EloPeople p =
        people(Arrays.asList(dave), Arrays.asList(race(PC_B, 10, entry(U1, "David", "Speedy"))));
    assertEquals("d1", p.resolve(U1, "David", "Speedy").getEntityId());
    assertTrue(p.questions().isEmpty());
  }

  @Test
  public void twoDavesWithDifferentNicknamesStayApartWithOneQuestion() throws Exception {
    Driver dave = local("d1", "Dave", "Dave", U1);
    EloPeople p =
        people(Arrays.asList(dave), Arrays.asList(race(PC_B, 10, entry(U2, "Dave", "Speedy"))));

    Driver theirs = p.resolve(U2, "Dave", "Speedy");
    assertNotEquals("d1", theirs.getEntityId());
    assertTrue(theirs.getEntityId().startsWith("club-"));

    assertEquals(1, p.questions().size());
    EloPeople.Question q = p.questions().get(0);
    assertEquals("this PC's driver comes first", U1, q.getUidA());
    assertEquals(U2, q.getUidB());
    assertEquals("NAME_COLLISION", q.getType());
  }

  @Test
  public void aNicknameMatchIsAQuestionToo() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "David", "Dave", U1)),
            Arrays.asList(race(PC_B, 10, entry(U2, "Dave", "Dave"))));
    assertEquals("NICKNAME_COLLISION", p.questions().get(0).getType());
  }

  @Test
  public void answeringSameJoinsThemAndTheQuestionGoes() throws Exception {
    Driver dave = local("d1", "Dave", "Dave", U1);
    EloPeople p =
        people(
            Arrays.asList(dave),
            Arrays.asList(race(PC_B, 10, entry(U2, "Dave", "Speedy"))),
            answer(U1, U2, true, 1));
    assertEquals("d1", p.resolve(U2, "Dave", "Speedy").getEntityId());
    assertTrue(p.questions().isEmpty());
    assertEquals(U1, p.personOf(U2));
  }

  @Test
  public void anExactMatchFromAnotherPcIsAskedNotJoined() throws Exception {
    // Each PC gives its own drivers their own ids, so only a user can say two Daves are one.
    List<SyncedRace> races = Arrays.asList(race(PC_B, 10, entry(U2, "dave", "DAVE")));
    EloPeople p = people(Arrays.asList(local("d1", "Dave", "Dave", U1)), races);
    assertNotEquals("d1", p.resolve(U2, "dave", "DAVE").getEntityId());
    assertTrue("nothing is linked by itself", p.links().isEmpty());
    assertEquals(1, p.questions().size());
    assertEquals("EXACT_MATCH", p.questions().get(0).getType());
    assertEquals("this PC's driver first", U1, p.questions().get(0).getUidA());

    EloPeople answered =
        people(Arrays.asList(local("d1", "Dave", "Dave", U1)), races, answer(U1, U2, true, 1));
    assertEquals("d1", answered.resolve(U2, "dave", "DAVE").getEntityId());
    assertTrue(answered.questions().isEmpty());
  }

  @Test
  public void answeringDifferentKeepsAnExactMatchApart() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U1)),
            Arrays.asList(race(PC_B, 10, entry(U2, "Dave", "Dave"))),
            answer(U1, U2, false, 1));
    assertNotEquals("d1", p.resolve(U2, "Dave", "Dave").getEntityId());
    assertTrue("answered, so no question", p.questions().isEmpty());
  }

  @Test
  public void twoDriversWithTheSameNameOnOnePcStayApart() throws Exception {
    EloPeople p =
        people(
            Collections.emptyList(),
            Arrays.asList(race(PC_B, 10, entry(U1, "Dave", "Dave"), entry(U2, "Dave", "Dave"))));
    assertNotEquals(
        p.resolve(U1, "Dave", "Dave").getEntityId(), p.resolve(U2, "Dave", "Dave").getEntityId());
    assertTrue("that PC has them apart on purpose", p.questions().isEmpty());
  }

  @Test
  public void theSamePersonAtTwoOtherTracksIsOneClubDriverOnceAnswered() throws Exception {
    List<SyncedRace> races =
        Arrays.asList(
            race(PC_B, 10, entry(U2, "Ally", "Ally")), race(PC_C, 20, entry(U3, "Ally", "Ally")));
    EloPeople p = people(Collections.emptyList(), races);
    assertNotEquals(
        p.resolve(U2, "Ally", "Ally").getEntityId(), p.resolve(U3, "Ally", "Ally").getEntityId());
    assertEquals("EXACT_MATCH", p.questions().get(0).getType());

    EloPeople answered = people(Collections.emptyList(), races, answer(U2, U3, true, 1));
    assertEquals(
        answered.resolve(U2, "Ally", "Ally").getEntityId(),
        answered.resolve(U3, "Ally", "Ally").getEntityId());
  }

  @Test
  public void aRenamedClubDriverKeepsOneIdAndTheNewestName() throws Exception {
    EloPeople p =
        people(
            Collections.emptyList(),
            Arrays.asList(
                race(PC_B, 20, entry(U2, "Dave", "Dave")),
                race(PC_B, 10, entry(U2, "Dav", "Dav"))));
    Driver old = p.resolve(U2, "Dav", "Dav");
    Driver now = p.resolve(U2, "Dave", "Dave");
    assertEquals(old.getEntityId(), now.getEntityId());
    assertEquals("Dave", old.getName());
  }

  @Test
  public void theNewestAnswerWins() throws Exception {
    Driver dave = local("d1", "Dave", "Dave", U1);
    List<SyncedRace> races = Arrays.asList(race(PC_B, 10, entry(U2, "Dave", "Speedy")));
    EloPeople linkedThenUnlinked =
        people(Arrays.asList(dave), races, answer(U1, U2, true, 1), answer(U2, U1, false, 2));
    assertNotEquals("d1", linkedThenUnlinked.resolve(U2, "Dave", "Speedy").getEntityId());
    EloPeople unlinkedThenLinked =
        people(Arrays.asList(dave), races, answer(U1, U2, false, 1), answer(U1, U2, true, 2));
    assertEquals("d1", unlinkedThenLinked.resolve(U2, "Dave", "Speedy").getEntityId());
  }

  @Test
  public void aDifferentAnswerIsNotUndoneThroughSomeoneElse() throws Exception {
    // U1 (here) is the same as U2; U3 matches U2 exactly, but was said to be different from U1.
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U1)),
            Arrays.asList(
                race(PC_B, 10, entry(U2, "Dave", "Speedy")),
                race(PC_C, 20, entry(U3, "Dave", "Speedy"))),
            answer(U1, U2, true, 1),
            answer(U1, U3, false, 2));
    assertEquals("d1", p.resolve(U2, "Dave", "Speedy").getEntityId());
    assertNotEquals("d1", p.resolve(U3, "Dave", "Speedy").getEntityId());
  }

  @Test
  public void anEntryWithoutAnIdIsMatchedByNameAsBefore() throws Exception {
    EloPeople p = people(Arrays.asList(local("d1", "Dave", "Dave", U1)), Collections.emptyList());
    assertEquals("d1", p.resolve(null, "Dave", "Dave").getEntityId());

    Driver unknown = p.resolve(null, "Zed", "");
    assertEquals(
        "the same club id as before #1328",
        "club-" + EloPeople.shortHash("driver|" + SyncedPerson.canonicalKey("Zed", "Zed")),
        unknown.getEntityId());
  }

  @Test
  public void anEntryWithoutAnIdJoinsTheOnlyClubDriverWithThatName() throws Exception {
    EloPeople p =
        people(Collections.emptyList(), Arrays.asList(race(PC_B, 10, entry(U2, "Ally", "Ally"))));
    assertEquals(
        p.resolve(U2, "Ally", "Ally").getEntityId(), p.resolve(null, "Ally", "Ally").getEntityId());
  }

  @Test
  public void racesFromOlderAppsUseTheirTrackAsTheirPc() throws Exception {
    // No installation id: the source track id says where they come from, so it's another PC and
    // the match is asked about (two drivers of one PC never are).
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U1)),
            Arrays.asList(race(null, 10, entry(U2, "Dave", "Dave"))));
    assertEquals(1, p.questions().size());
    assertEquals("EXACT_MATCH", p.questions().get(0).getType());
  }

  @Test
  public void anUnknownIdHasNoPerson() {
    EloPeople p = people(Collections.emptyList(), Collections.emptyList());
    assertNull(p.personOf(U1));
    assertNull(p.personOf("not-an-id"));
    assertTrue(p.answers().isEmpty());
  }

  @Test
  public void onlyAnAnswerMakesALink() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U1), local("d2", "Ally", "Ally", U3)),
            Arrays.asList(
                race(
                    PC_B,
                    10,
                    entry(U2, "Dave", "Speedy"),
                    entry("44444444-4444-4444-8444-444444444444", "Ally", "Ally"))),
            answer(U1, U2, true, 1));
    assertEquals("the exact Ally match isn't linked by itself", 1, p.links().size());
    EloPeople.Link byAnswer = p.links().get(0);
    assertEquals(U1, byAnswer.getUidA());
    assertEquals(U2, byAnswer.getUidB());
    assertEquals("EXACT_MATCH", p.questions().get(0).getType());
    assertEquals("this PC's driver comes first", U3, p.questions().get(0).getUidA());
  }

  @Test
  public void aDriversLinksAreTheLinksOfTheirPerson() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U1), local("d2", "Ally", "Ally", U3)),
            Arrays.asList(race(PC_B, 10, entry(U2, "Dave", "Speedy"))),
            answer(U1, U2, true, 1));
    assertEquals(1, p.linksOf(U1).size());
    assertEquals("found from either side, any case", 1, p.linksOf(U2.toUpperCase()).size());
    assertTrue(p.linksOf(U3).isEmpty());
    assertTrue(p.linksOf("not-an-id").isEmpty());
  }

  @Test
  public void aPastedIdIsLookedUpWithItsNewestNameAndPc() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U1)),
            Arrays.asList(
                race(PC_B, 10, entry(U2, "Dav", "Dav")),
                race(PC_B, 20, entry(U2, "Dave", "Big D"))));
    assertEquals("Big D", p.lookup(U2).nickname);
    assertTrue(p.lookup(U2).homeTrack.startsWith("Track "));
    assertNotNull("this PC's own driver", p.lookup(U1).local);
    assertNull(p.lookup(U3));
    assertNull(p.lookup("not-an-id"));
  }

  @Test
  public void anUnlinkedPairIsNoLongerALink() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U1)),
            Arrays.asList(race(PC_B, 10, entry(U2, "Dave", "Dave"))),
            answer(U1, U2, false, 5));
    assertTrue(p.links().isEmpty());
  }

  @Test
  public void aDriverHereAndAClubDriverBothHaveTheirPerson() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U2)),
            Arrays.asList(
                race(PC_B, 10, entry(U1, "Dave", "Dave")),
                race(PC_C, 20, entry(U3, "Ally", "Ally"))),
            answer(U1, U2, true, 1));
    assertEquals("the smallest id of the group", U1, p.personOfDriverId("d1"));
    assertEquals(U3, p.personOfDriverId(p.resolve(U3, "Ally", "Ally").getEntityId()));
    assertNull("a driver without an id", p.personOfDriverId("club-unknown"));
    assertNull(p.personOfDriverId(null));
  }

  @Test
  public void aDriversIdsAreAllTheIdsOfTheirPerson() throws Exception {
    EloPeople p =
        people(
            Arrays.asList(local("d1", "Dave", "Dave", U2)),
            Arrays.asList(
                race(PC_B, 10, entry(U1, "Dave", "Dave")),
                race(PC_C, 20, entry(U3, "Ally", "Ally"))),
            answer(U1, U2, true, 1));
    assertEquals("smallest first", Arrays.asList(U1, U2), p.uidsOfDriverId("d1"));
    assertEquals(Arrays.asList(U3), p.uidsOfDriverId(p.resolve(U3, "Ally", "Ally").getEntityId()));
    assertTrue("a driver without an id", p.uidsOfDriverId("club-unknown").isEmpty());
    assertTrue(p.uidsOfDriverId(null).isEmpty());
  }

  @Test
  public void bothPcsWorkOutTheSamePerson() throws Exception {
    // Seen from Track A: its own Ally (U1), and Track B's Ally (U2) in a race.
    EloPeople fromA =
        EloPeople.build(
            Arrays.asList(local("a1", "Ally", "Ally", U1)),
            Arrays.asList(race(PC_B, 10, entry(U2, "Ally", "Ally"))),
            Arrays.asList(answer(U1, U2, true, 1)),
            HERE);
    // Seen from Track B: its own Ally (U2), and Track A's Ally (U1).
    EloPeople fromB =
        EloPeople.build(
            Arrays.asList(local("b1", "Ally", "Ally", U2)),
            Arrays.asList(race(HERE, 10, entry(U1, "Ally", "Ally"))),
            Arrays.asList(answer(U1, U2, true, 1)),
            PC_B);
    assertEquals(fromA.personOfDriverId("a1"), fromB.personOfDriverId("b1"));
  }
}
