package com.antigravity.race;

import com.antigravity.models.CustomRotation;
import com.antigravity.models.Driver;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring.FinishMethod;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Practice in sessions (https://github.com/daufderheide/racecoordinator_ai/issues/471).
 *
 * <ul>
 *   <li><b>Unlimited practice:</b> a practice with Heat Times Through 0 never has a last heat.
 *       Another session is added whenever the heat list runs out.
 *   <li><b>Free practice:</b> one timed session on fixed lanes, with or without an end. It is a
 *       lane practice of one heat, also with more drivers than lanes; anyone can be put on a lane.
 *   <li><b>Lane practice:</b> a practice in which the drivers stay on their lane (a single-heat
 *       rotation), or one started without drivers. Each session is one heat:
 *       <ul>
 *         <li>The drivers picked in setup take the lanes in their order there. Lanes left over get
 *             a "Lane N" placeholder, so the track is live and laps count.
 *         <li>With more drivers than lanes, each new session gives the lanes to the drivers with
 *             the fewest sessions so far (ties: whoever waited longest). Drivers who stay keep
 *             their lane; only the freed lanes change hands.
 *         <li>A driver change during the break goes to the next session, and those after it.
 *       </ul>
 *   <li>A practice with a real lane rotation keeps that rotation, pass after pass.
 * </ul>
 */
public final class PracticeSessions {

  /** Entity id prefix of the "Lane N" placeholder drivers. */
  public static final String LANE_PLACEHOLDER_ID_PREFIX = "practice_lane_";

  private static final Logger logger = LoggerFactory.getLogger(PracticeSessions.class);

  private PracticeSessions() {}

  public static boolean isUnlimited(com.antigravity.models.Race model) { // fqn-collision
    return model != null && model.isPractice() && model.getHeatTimesThrough() <= 0;
  }

  /**
   * The drivers keep their lane: the rotation is a single heat. A custom rotation set, like the one
   * of the built-in Practice race, counts when it has one heat for every number of drivers.
   */
  static boolean staysOnLane(
      com.antigravity.models.Race model, List<CustomRotation> rotations) { // fqn-collision
    HeatRotationType type = model.getHeatRotationType();
    if (type != HeatRotationType.Custom) {
      return type == HeatRotationType.SingleHeat;
    }
    if (rotations == null || rotations.isEmpty()) {
      return false;
    }
    for (CustomRotation r : rotations) {
      if (r.getHeats().size() > 1) {
        return false;
      }
    }
    return true;
  }

  /**
   * Sessions in which drivers stay on their lane: unlimited, more than one, or the single timed
   * session of a free practice. Once through on laps works like any other race.
   */
  private static boolean isStaySessions(
      com.antigravity.models.Race model, List<CustomRotation> rotations) { // fqn-collision
    return staysOnLane(model, rotations) && (model.getHeatTimesThrough() != 1 || isTimed(model));
  }

  private static boolean isTimed(com.antigravity.models.Race model) { // fqn-collision
    return model.getHeatScoring() != null
        && model.getHeatScoring().getFinishMethod() == FinishMethod.Timed;
  }

  /**
   * Free practice: one timed session without an end ({@code finishValue <= 0}) or on fixed lanes
   * ({@code heatTimesThrough == 1 && staysOnLane}). Lanes start as "Lane N" placeholders even if
   * drivers or teams are picked in setup.
   */
  static boolean isFreePractice(
      com.antigravity.models.Race model, List<CustomRotation> rotations) { // fqn-collision
    if (model == null || !model.isPractice() || !isTimed(model)) {
      return false;
    }
    return model.getHeatScoring().getFinishValue() <= 0
        || (model.getHeatTimesThrough() == 1 && staysOnLane(model, rotations));
  }

  /** True for a "Lane N" placeholder driver. */
  public static boolean isLanePlaceholder(Driver driver) {
    return driver != null
        && driver.getEntityId() != null
        && driver.getEntityId().startsWith(LANE_PLACEHOLDER_ID_PREFIX);
  }

  /** A real driver: not a placeholder, an empty lane or a team. */
  private static boolean isRealDriver(RaceParticipant p) {
    if (p == null || p.isTeamParticipant()) {
      return false;
    }
    Driver d = p.getDriver();
    return d != null
        && d.getEntityId() != null
        && !Driver.EMPTY_DRIVER_ID.equals(d.getEntityId())
        && !isLanePlaceholder(d);
  }

  private static boolean hasTeam(List<RaceParticipant> participants) {
    for (RaceParticipant p : participants) {
      if (p != null && p.isTeamParticipant()) {
        return true;
      }
    }
    return false;
  }

  private static boolean allPlaceholders(List<RaceParticipant> participants) {
    if (participants.isEmpty()) {
      return false;
    }
    for (RaceParticipant p : participants) {
      if (p == null || !isLanePlaceholder(p.getDriver())) {
        return false;
      }
    }
    return true;
  }

  /** Fixed-lane practice: started without drivers, or sessions without a lane rotation. */
  public static boolean isLanePractice(
      com.antigravity.models.Race model, // fqn-collision
      List<RaceParticipant> participants,
      List<CustomRotation> rotations) {
    if (model == null || !model.isPractice() || participants.isEmpty()) {
      return false;
    }
    return allPlaceholders(participants)
        || (isStaySessions(model, rotations) && !hasTeam(participants));
  }

  private static RaceParticipant lanePlaceholder(int laneIndex) {
    String name = "Lane " + (laneIndex + 1);
    return new RaceParticipant(
        new Driver(name, name, LANE_PLACEHOLDER_ID_PREFIX + (laneIndex + 1), null));
  }

  /**
   * Sets up the participants of a lane practice before the heats are built:
   *
   * <ul>
   *   <li>Free practice: always starts with one "Lane N" placeholder per lane, ignoring picked
   *       drivers or teams from setup.
   *   <li>No drivers picked: one "Lane N" placeholder per lane.
   *   <li>Sessions in which drivers stay on their lane: lanes left over get a placeholder.
   * </ul>
   *
   * Leaves any other race alone.
   */
  public static void prepareParticipants(
      com.antigravity.models.Race model, // fqn-collision
      List<RaceParticipant> participants,
      int numLanes,
      List<CustomRotation> rotations) {
    if (model == null || !model.isPractice()) {
      return;
    }
    if (isFreePractice(model, rotations)) {
      participants.clear();
      for (int lane = 0; lane < numLanes; lane++) {
        participants.add(lanePlaceholder(lane));
      }
      return;
    }
    if (hasTeam(participants)) {
      return;
    }
    List<RaceParticipant> real = new ArrayList<>();
    for (RaceParticipant p : participants) {
      if (isRealDriver(p)) {
        real.add(p);
      }
    }
    if (!real.isEmpty() && !isStaySessions(model, rotations)) {
      return; // a practice with a lane rotation, or one session, works like any other race
    }
    participants.clear();
    participants.addAll(real);
    for (int lane = real.size(); lane < numLanes; lane++) {
      participants.add(lanePlaceholder(lane));
    }
  }

  /** Adds a driver to the practice's participants (the rotation pool) unless already in it. */
  static void addToPool(List<RaceParticipant> participants, RaceParticipant participant) {
    if (!isRealDriver(participant)) {
      return;
    }
    String id = participant.getDriver().getEntityId();
    for (RaceParticipant p : participants) {
      if (p != null && p.getDriver() != null && id.equals(p.getDriver().getEntityId())) {
        return;
      }
    }
    participants.add(participant);
  }

  /** The placeholder participant with this driver id, or null. */
  public static RaceParticipant findLanePlaceholder(
      List<RaceParticipant> participants, String entityId) {
    if (entityId == null || !entityId.startsWith(LANE_PLACEHOLDER_ID_PREFIX)) {
      return null;
    }
    for (RaceParticipant p : participants) {
      if (p != null && p.getDriver() != null && entityId.equals(p.getDriver().getEntityId())) {
        return p;
      }
    }
    return null;
  }

  /**
   * The heats of a lane practice: one heat per session, participant N on lane N. Participants
   * beyond the number of lanes take turns in the later sessions.
   */
  public static List<Heat> buildLaneHeats(
      com.antigravity.models.Race model, // fqn-collision
      List<RaceParticipant> participants,
      int numLanes) {
    int passes = Math.max(1, model.getHeatTimesThrough());
    List<DriverHeatData> lanes = new ArrayList<>();
    for (int i = 0; i < numLanes; i++) {
      RaceParticipant p =
          i < participants.size() ? participants.get(i) : new RaceParticipant(Driver.EMPTY_DRIVER);
      DriverHeatData dhd = new DriverHeatData(p);
      dhd.setLane(i);
      lanes.add(dhd);
    }
    List<Heat> result = new ArrayList<>();
    result.add(laneHeat(model, 1, lanes));
    while (result.size() < passes) {
      result.add(nextLaneHeat(model, participants, result));
    }
    return result;
  }

  /**
   * Works out the sessions after {@code changed} again, after a driver was put on one of its lanes,
   * so whoever was put there stays for the sessions that follow.
   */
  static List<Heat> rebuildSessionsAfter(Race race, Heat changed) {
    List<Heat> heats = race.getHeats();
    int idx = heats.indexOf(changed);
    if (idx < 0) {
      return heats;
    }
    List<Heat> result = new ArrayList<>(heats.subList(0, idx + 1));
    while (result.size() < heats.size()) {
      result.add(nextLaneHeat(race.getRaceModel(), race.getDrivers(), result));
    }
    return result;
  }

  private static String driverId(DriverHeatData dhd) {
    Driver d = dhd.getActualDriver();
    return d != null ? d.getEntityId() : null;
  }

  private static boolean isRealDriver(DriverHeatData dhd) {
    Driver d = dhd.getActualDriver();
    return d != null
        && d.getEntityId() != null
        && !Driver.EMPTY_DRIVER_ID.equals(d.getEntityId())
        && !isLanePlaceholder(d);
  }

  /**
   * The lane-practice session after {@code heats}. With more drivers than lanes the drivers with
   * the fewest sessions get the lanes; otherwise everyone keeps their lane.
   */
  static Heat nextLaneHeat(
      com.antigravity.models.Race model, // fqn-collision
      List<RaceParticipant> participants,
      List<Heat> heats) {
    Heat from = heats.get(heats.size() - 1);
    int heatNumber = heats.size() + 1;
    List<DriverHeatData> fromLanes = from.getDrivers();
    int laneCount = fromLanes.size();

    // Who could drive: the drivers picked in setup, plus anyone put on a lane since.
    Map<String, RaceParticipant> candidates = new LinkedHashMap<>();
    for (RaceParticipant p : participants) {
      if (isRealDriver(p)) {
        candidates.putIfAbsent(p.getDriver().getEntityId(), p);
      }
    }
    for (DriverHeatData dhd : fromLanes) {
      if (isRealDriver(dhd)) {
        RaceParticipant p = dhd.getDriver();
        if (p == null || !isRealDriver(p)) {
          p = new RaceParticipant(dhd.getActualDriver());
        }
        candidates.putIfAbsent(driverId(dhd), p);
      }
    }
    if (candidates.size() <= laneCount) {
      return copyLaneHeat(model, from, heatNumber);
    }

    // Sessions driven so far, and the last session each driver was on a lane.
    Map<String, Integer> sessions = new HashMap<>();
    Map<String, Integer> lastSession = new HashMap<>();
    for (int h = 0; h < heats.size(); h++) {
      for (DriverHeatData dhd : heats.get(h).getDrivers()) {
        if (isRealDriver(dhd)) {
          sessions.merge(driverId(dhd), 1, Integer::sum);
          lastSession.put(driverId(dhd), h);
        }
      }
    }
    List<String> order = new ArrayList<>(candidates.keySet());
    List<String> ranked = new ArrayList<>(order);
    ranked.sort(
        Comparator.<String>comparingInt(id -> sessions.getOrDefault(id, 0))
            .thenComparingInt(id -> lastSession.getOrDefault(id, -1))
            .thenComparingInt(order::indexOf));
    Set<String> next = new HashSet<>(ranked.subList(0, laneCount));

    // Drivers who stay keep their lane; the freed lanes go to the incoming drivers.
    String[] laneDriver = new String[laneCount];
    Set<String> placed = new HashSet<>();
    for (int i = 0; i < laneCount; i++) {
      String id = driverId(fromLanes.get(i));
      if (id != null && next.contains(id) && placed.add(id)) {
        laneDriver[i] = id;
      }
    }
    List<String> incoming = new ArrayList<>();
    for (String id : ranked) {
      if (next.contains(id) && !placed.contains(id)) {
        incoming.add(id);
      }
    }
    int in = 0;
    for (int i = 0; i < laneCount; i++) {
      if (laneDriver[i] == null && in < incoming.size()) {
        laneDriver[i] = incoming.get(in++);
      }
    }

    List<DriverHeatData> lanes = new ArrayList<>();
    for (int i = 0; i < laneCount; i++) {
      RaceParticipant p = candidates.get(laneDriver[i]);
      DriverHeatData dhd = new DriverHeatData(p, p.getDriver());
      dhd.setLane(fromLanes.get(i).getLane());
      lanes.add(dhd);
    }
    return laneHeat(model, heatNumber, lanes);
  }

  /** The next lane-practice heat: the same drivers on the same lanes as the given heat. */
  static Heat copyLaneHeat(
      com.antigravity.models.Race model, Heat from, int heatNumber) { // fqn-collision
    List<DriverHeatData> lanes = new ArrayList<>();
    for (DriverHeatData old : from.getDrivers()) {
      DriverHeatData dhd = new DriverHeatData(old.getDriver(), old.getActualDriver());
      dhd.setLane(old.getLane());
      lanes.add(dhd);
    }
    return laneHeat(model, heatNumber, lanes);
  }

  private static Heat laneHeat(
      com.antigravity.models.Race model, // fqn-collision
      int heatNumber,
      List<DriverHeatData> lanes) {
    return new Heat(heatNumber, lanes, 0, model.getHeatScoring(), model.getOverallScoring(), true);
  }

  /**
   * One more session for an unlimited practice, numbered on from the existing heats. A lane
   * practice works out the next line-up; otherwise the rotation is built again like the first pass.
   */
  static List<Heat> nextPass(Race race) {
    List<Heat> heats = race.getHeats();
    int offset = heats.size();
    List<Heat> pass;
    if (race.isLanePractice() && !heats.isEmpty()) {
      pass =
          new ArrayList<>(
              Collections.singletonList(
                  nextLaneHeat(race.getRaceModel(), race.getDrivers(), heats)));
    } else {
      pass = HeatBuilder.buildHeats(race, race.getDrivers(), race.getCustomRotations());
      for (int i = 0; i < pass.size(); i++) {
        pass.get(i).setHeatNumber(offset + i + 1);
      }
    }
    logger.info("Unlimited practice: added heats {}-{}", offset + 1, offset + pass.size());
    return pass;
  }
}
