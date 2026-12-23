package com.antigravity.race;

import com.antigravity.models.Driver;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring.FinishMethod;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * How a practice runs (https://github.com/daufderheide/racecoordinator_ai/issues/471).
 *
 * <ul>
 *   <li><b>Open practice:</b> one heat without an end. Anyone can drive: every lane starts as a
 *       "Lane N" placeholder, and a driver can be put on it at any time.
 *   <li><b>Take turns:</b> timed heats in which every picked driver gets a turn. The heats are
 *       built like those of any other race: SingleHeat gives everyone one lane, a round robin every
 *       lane. Heat Times Through is how many times that happens; 0 repeats it until it is stopped.
 *   <li><b>Started without drivers:</b> every lane gets a "Lane N" placeholder and keeps it.
 * </ul>
 */
public final class PracticeSessions {

  /** Entity id prefix of the "Lane N" placeholder drivers. */
  public static final String LANE_PLACEHOLDER_ID_PREFIX = "practice_lane_";

  private static final Logger logger = LoggerFactory.getLogger(PracticeSessions.class);

  private PracticeSessions() {}

  public static boolean isUnlimited(com.antigravity.models.Race model) { // fqn-collision
    return model != null && (model.isInfiniteTimesThrough() || model.getHeatTimesThrough() <= 0);
  }

  /** Every driver drives one lane, instead of changing lanes from heat to heat. */
  private static boolean isOneLane(com.antigravity.models.Race model) { // fqn-collision
    return model.getHeatRotationType() == HeatRotationType.SingleHeat;
  }

  private static boolean isTimed(com.antigravity.models.Race model) { // fqn-collision
    return model.getHeatScoring() != null
        && model.getHeatScoring().getFinishMethod() == FinishMethod.Timed;
  }

  /** Open practice: a timed heat without an end. It ignores the drivers picked in setup. */
  static boolean isOpenPractice(com.antigravity.models.Race model) { // fqn-collision
    return model != null
        && model.isPractice()
        && isTimed(model)
        && model.getHeatScoring().getFinishValue() <= 0;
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

  /**
   * Open practice, or one started without drivers: nobody takes turns, each lane keeps whoever is
   * on it. Only then does lane 1 have a placeholder, which stays in the list when a driver takes
   * over.
   */
  static boolean hasFixedLanes(
      com.antigravity.models.Race model, List<RaceParticipant> participants) { // fqn-collision
    return model != null
        && model.isPractice()
        && findLanePlaceholder(participants, lanePlaceholderId(0)) != null;
  }

  /**
   * A practice whose lanes can be handed out on the fly: fixed lanes, or drivers who each drive one
   * lane. Once through on laps works like any other race.
   */
  public static boolean isLanePractice(
      com.antigravity.models.Race model, List<RaceParticipant> participants) { // fqn-collision
    if (model == null || !model.isPractice() || participants.isEmpty()) {
      return false;
    }
    return hasFixedLanes(model, participants)
        || (isOneLane(model)
            && (isUnlimited(model) || model.getHeatTimesThrough() != 1 || isTimed(model))
            && !hasTeam(participants));
  }

  private static RaceParticipant lanePlaceholder(int laneIndex) {
    String name = "Lane " + (laneIndex + 1);
    return new RaceParticipant(new Driver(name, name, lanePlaceholderId(laneIndex), null));
  }

  private static String lanePlaceholderId(int laneIndex) {
    return LANE_PLACEHOLDER_ID_PREFIX + (laneIndex + 1);
  }

  /**
   * Puts a "Lane N" placeholder on every lane of an open practice, or of a practice started without
   * drivers, before the heats are built. Leaves any other race alone.
   */
  public static void prepareParticipants(
      com.antigravity.models.Race model, // fqn-collision
      List<RaceParticipant> participants,
      int numLanes) {
    if (model == null || !model.isPractice()) {
      return;
    }
    if (!isOpenPractice(model)) {
      for (RaceParticipant p : participants) {
        if (isRealDriver(p) || (p != null && p.isTeamParticipant())) {
          return;
        }
      }
    }
    participants.clear();
    for (int lane = 0; lane < numLanes; lane++) {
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

  /** One pass over the heats of a race; see the class comment for those of a practice. */
  static List<Heat> buildHeats(Race race, List<RaceParticipant> participants) {
    com.antigravity.models.Race model = race.getRaceModel(); // fqn-collision
    if (!hasFixedLanes(model, participants)) {
      if (!isLanePractice(model, participants)) {
        return HeatBuilder.buildHeats(race, participants, race.getCustomRotations());
      }
      List<Heat> heats =
          HeatBuilder.buildHeats(race, realDrivers(participants), race.getCustomRotations());
      fillEmptyLanes(heats, participants);
      return heats;
    }
    List<DriverHeatData> lanes = new ArrayList<>();
    for (int i = 0; i < race.getTrack().getLanes().size(); i++) {
      DriverHeatData dhd =
          new DriverHeatData(findLanePlaceholder(participants, lanePlaceholderId(i)));
      dhd.setLane(i);
      lanes.add(dhd);
    }
    List<Heat> result = new ArrayList<>();
    result.add(laneHeat(model, 1, lanes));
    if (!isUnlimited(model)) {
      while (result.size() < model.getHeatTimesThrough()) {
        result.add(copyLaneHeat(model, result.get(0), result.size() + 1));
      }
    }
    return result;
  }

  /** Lanes nobody drives get their "Lane N" placeholder, so they are live and count laps. */
  private static void fillEmptyLanes(List<Heat> heats, List<RaceParticipant> participants) {
    for (Heat heat : heats) {
      for (DriverHeatData dhd : heat.getDrivers()) {
        if (dhd.getDriver() != null && !dhd.getDriver().isEmptyParticipant()) {
          continue;
        }
        RaceParticipant placeholder =
            findLanePlaceholder(participants, lanePlaceholderId(dhd.getLane()));
        if (placeholder == null) {
          placeholder = lanePlaceholder(dhd.getLane());
          addPlaceholder(participants, placeholder);
        }
        dhd.setDriver(placeholder);
        dhd.setActualDriver(placeholder.getDriver());
      }
    }
  }

  /** Takes the place of an empty participant, if there is one. */
  private static void addPlaceholder(
      List<RaceParticipant> participants, RaceParticipant placeholder) {
    for (int i = 0; i < participants.size(); i++) {
      if (participants.get(i).isEmptyParticipant()) {
        placeholder.setSeed(participants.get(i).getSeed());
        participants.set(i, placeholder);
        return;
      }
    }
    participants.add(placeholder);
  }

  private static List<RaceParticipant> realDrivers(List<RaceParticipant> participants) {
    List<RaceParticipant> real = new ArrayList<>();
    for (RaceParticipant p : participants) {
      if (isRealDriver(p)) {
        real.add(p);
      }
    }
    return real;
  }

  /** Nobody has to wait for a lane, so everyone can keep theirs from heat to heat. */
  private static boolean everyoneFits(Race race) {
    return race.isLanePractice()
        && (hasFixedLanes(race.getRaceModel(), race.getDrivers())
            || realDrivers(race.getDrivers()).size() <= race.getTrack().getLanes().size());
  }

  /**
   * The heats after a driver was put on a lane of {@code changed}. When everyone fits on the track
   * the driver keeps that lane from then on; otherwise the change is for that heat only.
   */
  static List<Heat> heatsAfterDriverChange(Race race, Heat changed) {
    List<Heat> heats = race.getHeats();
    int idx = heats.indexOf(changed);
    if (idx < 0 || !everyoneFits(race)) {
      return heats;
    }
    List<Heat> result = new ArrayList<>(heats.subList(0, idx + 1));
    while (result.size() < heats.size()) {
      result.add(copyLaneHeat(race.getRaceModel(), changed, result.size() + 1));
    }
    return result;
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
   * The heats of one more time through for an unlimited practice, numbered on from the existing
   * ones. When everyone fits on the track they keep their lanes; otherwise the turns start again.
   */
  static List<Heat> nextPass(Race race) {
    List<Heat> heats = race.getHeats();
    int offset = heats.size();
    if (everyoneFits(race) && !heats.isEmpty()) {
      return new ArrayList<>(
          Collections.singletonList(
              copyLaneHeat(race.getRaceModel(), heats.get(offset - 1), offset + 1)));
    }
    List<Heat> pass = buildHeats(race, race.getDrivers());
    for (int i = 0; i < pass.size(); i++) {
      pass.get(i).setHeatNumber(offset + i + 1);
    }
    logger.info("Unlimited practice: added heats {}-{}", offset + 1, offset + pass.size());
    return pass;
  }
}
