package com.antigravity.race;

import com.antigravity.models.CustomHeat;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.Driver;
import com.antigravity.models.GroupOptions;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.OverallScoring;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class HeatBuilder {
  private static final Logger logger = LoggerFactory.getLogger(HeatBuilder.class);

  public static List<Heat> buildHeats(
      Race race, List<RaceParticipant> drivers, List<CustomRotation> customRotations) {
    int numLanes = race.getTrack().getLanes().size();
    GroupOptions groupOptions = race.getRaceModel().getGroupOptions();
    List<Heat> heatList;
    List<RaceParticipant> activeDrivers = filterActiveParticipants(drivers);

    boolean isCustom = race.getRaceModel().getHeatRotationType() == HeatRotationType.Custom;
    boolean isStepUpRace =
        race.getRaceModel().getStepUp() > 0
            && activeDrivers.size() > numLanes
            && race.getRaceModel().getStepUp() < numLanes;

    if (groupOptions != null && groupOptions.isEnabled() && !isCustom) {
      heatList =
          buildGroupHeats(
              race, activeDrivers, numLanes, groupOptions, isStepUpRace, customRotations);
    } else {
      heatList = buildHeatsForGroup(race, activeDrivers, 0, customRotations);
    }

    boolean customHasStepUps = false;
    if (isCustom) {
      for (Heat h : heatList) {
        if (h.isStepUpBoundary() || h.getStep() > 1) {
          customHasStepUps = true;
          break;
        }
      }
    }
    boolean isAnyStepUpRace = isStepUpRace || customHasStepUps;

    // Heat Times Through
    int timesThrough = race.getRaceModel().getHeatTimesThrough();
    boolean infiniteTimesThrough = race.getRaceModel().isInfiniteTimesThrough();
    logger.debug(
        "buildHeats: timesThrough={}, infiniteTimesThrough={}, reverseHeats={}",
        timesThrough,
        infiniteTimesThrough,
        race.getRaceModel().isReverseHeats());
    if (timesThrough > 1 && !infiniteTimesThrough && !isAnyStepUpRace) {
      heatList = applyHeatTimesThrough(heatList, race, timesThrough);
    }

    // Reverse Heats
    if (race.getRaceModel().isReverseHeats() && !isAnyStepUpRace) {
      Collections.reverse(heatList);
    }

    // Renumber heats to ensure they are sequential after reversal or duplication
    for (int i = 0; i < heatList.size(); i++) {
      heatList.get(i).setHeatNumber(i + 1);
    }

    return heatList;
  }

  private static List<Heat> buildGroupHeats(
      Race race,
      List<RaceParticipant> activeDrivers,
      int numLanes,
      GroupOptions groupOptions,
      boolean isStepUpRace,
      List<CustomRotation> customRotations) {
    List<Integer> driverGroups =
        getGroups(
            activeDrivers,
            numLanes,
            groupOptions.getMaxGroups(),
            groupOptions.isBalance(),
            groupOptions.isAllowEmptyLanes(),
            groupOptions.isForceMultipleOfMax());

    int numGroups = 0;
    for (int g : driverGroups) {
      if (g >= numGroups) {
        numGroups = g + 1;
      }
    }

    List<Heat> heatList = new ArrayList<>();
    for (int g = 0; g < numGroups; g++) {
      List<RaceParticipant> groupDrivers = new ArrayList<>();
      for (int i = 0; i < activeDrivers.size(); i++) {
        if (driverGroups.get(i) == g) {
          groupDrivers.add(activeDrivers.get(i));
        }
      }

      if (groupDrivers.isEmpty()) {
        continue;
      }

      List<Heat> groupHeats = buildHeatsForGroup(race, groupDrivers, g, customRotations);
      heatList.addAll(groupHeats);
    }

    if (groupOptions.isRotateGroupHeats()) {
      heatList = isStepUpRace ? resortStepUpGroupHeats(heatList) : resortGroupHeats(heatList);
    }
    return heatList;
  }

  private static List<Heat> applyHeatTimesThrough(
      List<Heat> heatList, Race race, int timesThrough) {
    List<Heat> result = new ArrayList<>(heatList);
    List<Heat> baseHeats = new ArrayList<>(heatList);
    for (int i = 1; i < timesThrough; i++) {
      for (int hIdx = 0; hIdx < baseHeats.size(); hIdx++) {
        Heat h = baseHeats.get(hIdx);
        int totalHeatIdx = i * baseHeats.size() + hIdx;
        List<DriverHeatData> clonedDrivers = new ArrayList<>();
        for (DriverHeatData dhd : h.getDrivers()) {
          RaceParticipant participant = dhd.getDriver();
          DriverHeatData newDhd = new DriverHeatData(participant);
          newDhd.setLane(dhd.getLane());
          if (participant != null
              && participant.isTeamParticipant()
              && participant.getTeam() != null
              && participant.getTeamDrivers() != null
              && !participant.getTeamDrivers().isEmpty()) {
            int teamDriverIdx = totalHeatIdx % participant.getTeamDrivers().size();
            newDhd.setActualDriver(participant.getTeamDrivers().get(teamDriverIdx));
          } else {
            newDhd.setActualDriver(dhd.getActualDriver());
          }
          clonedDrivers.add(newDhd);
        }
        result.add(
            new Heat(
                totalHeatIdx + 1,
                clonedDrivers,
                h.getGroup(),
                race.getRaceModel().getHeatScoring(),
                race.getRaceModel().getOverallScoring(),
                race.getRaceModel().isPractice()));
      }
    }
    return result;
  }

  private static List<Integer> getRoundRobinRotationSequence(int numLanes) {
    List<Integer> rotationSequence = new ArrayList<>();
    for (int i = 0; i < numLanes; i++) {
      rotationSequence.add((i + 1));
    }
    return rotationSequence;
  }

  private static List<Integer> getEuroRoundRobinRotationSequence(int numLanes) {
    List<Integer> rotationSequence = new ArrayList<>();

    // Odd lanes first (0 based) in incrementing order
    // [1, 3, 5, 7, ..]
    for (int i = 0; i < numLanes; i += 2) {
      rotationSequence.add((i + 1));
    }

    // Even lanes next, in decrementing order
    // [.., 8, 6, 4, 2]
    int evenLane = numLanes;
    if (numLanes % 2 != 0) {
      evenLane = numLanes - 1;
    }
    for (int i = numLanes; i > 1; i -= 2) {
      rotationSequence.add(evenLane);
      evenLane -= 2;
    }
    return rotationSequence;
  }

  private static List<RaceParticipant> filterActiveParticipants(List<RaceParticipant> drivers) {
    List<RaceParticipant> activeDrivers = new ArrayList<>();
    if (drivers != null) {
      for (RaceParticipant p : drivers) {
        if (p != null && !p.isEmptyParticipant()) {
          activeDrivers.add(p);
        }
      }
    }
    if (activeDrivers.isEmpty() && drivers != null && !drivers.isEmpty()) {
      activeDrivers.addAll(drivers);
    }
    return activeDrivers;
  }

  private static List<Heat> getRoundRobinHeats(
      List<RaceParticipant> drivers,
      int numLanes,
      List<Integer> rotationSequence,
      boolean friendly,
      HeatScoring scoring,
      OverallScoring overallScoring,
      boolean practice) {
    if (rotationSequence != null) {
      Set<Integer> uniqueLanes = new HashSet<>();
      for (Integer lane : rotationSequence) {
        if (lane == null) {
          throw new IllegalArgumentException("Lane number in rotationSequence cannot be null");
        }
        if (lane > 0 && !uniqueLanes.add(lane)) {
          throw new IllegalArgumentException(
              "Lane number " + lane + " appears more than once in rotationSequence");
        }
      }
    }

    List<RaceParticipant> activeDrivers = filterActiveParticipants(drivers);
    List<Heat> heatList = new ArrayList<>();

    int numHeats;
    if (activeDrivers.size() > rotationSequence.size()) {
      numHeats = activeDrivers.size();
    } else {
      numHeats = rotationSequence.size();
    }

    for (int h = 0; h < numHeats; h++) {
      List<DriverHeatData> heatDrivers = new ArrayList<>();

      // First put an empty lane everywhere
      for (long laneIdx = 0; laneIdx < numLanes; laneIdx++) {
        DriverHeatData emptyDhd = new DriverHeatData(new RaceParticipant(Driver.EMPTY_DRIVER));
        emptyDhd.setLane((int) laneIdx);
        heatDrivers.add(emptyDhd);
      }

      // Now use the rotation sequence to fill in the drivers
      for (int d = 0; d < activeDrivers.size(); d++) {
        int v = (h + d) % numHeats;
        if (v < rotationSequence.size()) {
          int lane = rotationSequence.get(v);
          if (lane > 0) {
            lane--;
            if (lane < numLanes) {
              int idx = d;
              if (friendly) {
                // Swap the order of the initial group of sitouts so that the
                // first sit out rotated in is the lowest seed.
                if (d >= numLanes) {
                  idx = activeDrivers.size() - (d - numLanes) - 1;
                }
              }
              RaceParticipant participant = activeDrivers.get(idx);
              DriverHeatData data = new DriverHeatData(participant);
              data.setLane(lane);
              if (participant.isStepUpParticipant()) {
                data.setStepUpLaneIndex(participant.getStepUpIndex());
              }
              if (participant.isTeamParticipant()
                  && participant.getTeam() != null
                  && participant.getTeamDrivers() != null
                  && !participant.getTeamDrivers().isEmpty()) {
                // Rotate drivers based on heat number
                int driverIdx = h % participant.getTeamDrivers().size();
                Driver assignedDriver = participant.getTeamDrivers().get(driverIdx);
                logger.debug(
                    "HeatBuilder: Heat {}, Team {} -> Assigning driver: {} (Index: {})",
                    h,
                    participant.getTeam().getName(),
                    assignedDriver.getName(),
                    driverIdx);
                data.setActualDriver(assignedDriver);
              } else {
                if (participant.getTeam() != null) {
                  logger.warn(
                      "HeatBuilder: Heat {}, Team {} -> No team drivers found!",
                      h,
                      participant.getTeam().getName());
                }
              }
              heatDrivers.set(lane, data);
            }
          }
        }
      }
      heatList.add(new Heat(h + 1, heatDrivers, scoring, overallScoring, practice));
    }
    return heatList;
  }

  private static List<Heat> getSingleHeatHeats(
      List<RaceParticipant> drivers,
      int numLanes,
      HeatScoring scoring,
      OverallScoring overallScoring,
      boolean practice) {
    List<Heat> heatList = new ArrayList<>();
    if (drivers.isEmpty()) {
      return heatList;
    }

    int numDrivers = drivers.size();
    int numHeats = (int) Math.ceil((double) numDrivers / numLanes);

    int driversPerHeat = numDrivers / numHeats;
    int extraDrivers = numDrivers % numHeats;

    int driverIndex = 0;
    for (int h = 0; h < numHeats; h++) {
      List<DriverHeatData> heatDrivers = new ArrayList<>();
      int driversInThisHeat = driversPerHeat + (h < extraDrivers ? 1 : 0);

      for (int l = 0; l < numLanes; l++) {
        if (l < driversInThisHeat && driverIndex < numDrivers) {
          RaceParticipant participant = drivers.get(driverIndex++);
          DriverHeatData data = new DriverHeatData(participant);
          data.setLane(l);

          if (participant.isTeamParticipant()
              && participant.getTeam() != null
              && participant.getTeamDrivers() != null
              && !participant.getTeamDrivers().isEmpty()) {
            int dIdx = h % participant.getTeamDrivers().size();
            Driver assignedDriver = participant.getTeamDrivers().get(dIdx);
            data.setActualDriver(assignedDriver);
          }
          heatDrivers.add(data);
        } else {
          DriverHeatData emptyDhd = new DriverHeatData(new RaceParticipant(Driver.EMPTY_DRIVER));
          emptyDhd.setLane(l);
          heatDrivers.add(emptyDhd);
        }
      }
      heatList.add(new Heat(h + 1, heatDrivers, scoring, overallScoring, practice));
    }
    return heatList;
  }

  private static List<Heat> getSingleHeatSoloHeats(
      List<RaceParticipant> drivers,
      int numLanes,
      HeatScoring scoring,
      OverallScoring overallScoring,
      int soloLaneIndex,
      boolean practice) {
    List<Heat> heatList = new ArrayList<>();
    if (drivers.isEmpty()) {
      return heatList;
    }

    // Ensure soloLaneIndex is within bounds
    int effectiveSoloLaneIndex = Math.max(0, Math.min(soloLaneIndex, numLanes - 1));

    for (int h = 0; h < drivers.size(); h++) {
      List<DriverHeatData> heatDrivers = new ArrayList<>();
      RaceParticipant participant = drivers.get(h);
      DriverHeatData data = new DriverHeatData(participant);
      data.setLane(effectiveSoloLaneIndex);

      if (participant.isTeamParticipant()
          && participant.getTeam() != null
          && participant.getTeamDrivers() != null
          && !participant.getTeamDrivers().isEmpty()) {
        int dIdx = h % participant.getTeamDrivers().size();
        Driver assignedDriver = participant.getTeamDrivers().get(dIdx);
        data.setActualDriver(assignedDriver);
      }

      // Fill all lanes, placing the driver in the effectiveSoloLaneIndex
      for (int l = 0; l < numLanes; l++) {
        if (l == effectiveSoloLaneIndex) {
          heatDrivers.add(data);
        } else {
          DriverHeatData emptyDhd = new DriverHeatData(new RaceParticipant(Driver.EMPTY_DRIVER));
          emptyDhd.setLane(l);
          heatDrivers.add(emptyDhd);
        }
      }

      heatList.add(new Heat(h + 1, heatDrivers, scoring, overallScoring, practice));
    }
    return heatList;
  }

  private static List<Heat> getSingleHeatSoloAllLanesHeats(
      List<RaceParticipant> drivers,
      int numLanes,
      HeatScoring scoring,
      OverallScoring overallScoring,
      boolean practice) {
    List<Heat> heatList = new ArrayList<>();
    if (drivers.isEmpty()) {
      return heatList;
    }

    for (int h = 0; h < drivers.size(); h++) {
      List<DriverHeatData> heatDrivers = new ArrayList<>();
      RaceParticipant participant = drivers.get(h);

      for (int l = 0; l < numLanes; l++) {
        DriverHeatData data = new DriverHeatData(participant);
        data.setLane(l);

        if (participant.isTeamParticipant()
            && participant.getTeam() != null
            && participant.getTeamDrivers() != null
            && !participant.getTeamDrivers().isEmpty()) {
          int dIdx = (h + l) % participant.getTeamDrivers().size();
          Driver assignedDriver = participant.getTeamDrivers().get(dIdx);
          data.setActualDriver(assignedDriver);
        }

        heatDrivers.add(data);
      }

      heatList.add(new Heat(h + 1, heatDrivers, scoring, overallScoring, practice));
    }
    return heatList;
  }

  private static List<Heat> getCustomHeats(
      List<RaceParticipant> drivers,
      int numLanes,
      List<CustomRotation> customRotations,
      HeatScoring scoring,
      OverallScoring overallScoring,
      boolean practice) {
    if (customRotations == null || customRotations.isEmpty()) {
      throw new IllegalArgumentException("No custom rotations defined");
    }

    int driverCount = drivers.size();
    CustomRotation selectedRotation = null;

    // 1) Exact match
    for (CustomRotation rot : customRotations) {
      if (rot.getNumDrivers() == driverCount) {
        selectedRotation = rot;
        break;
      }
    }

    // 2) Closest above
    if (selectedRotation == null) {
      int minDiff = Integer.MAX_VALUE;
      for (CustomRotation rot : customRotations) {
        if (rot.getNumDrivers() > driverCount) {
          int diff = rot.getNumDrivers() - driverCount;
          if (diff < minDiff) {
            minDiff = diff;
            selectedRotation = rot;
          }
        }
      }
    }

    // 3) Closest below
    if (selectedRotation == null) {
      int minDiff = Integer.MAX_VALUE;
      for (CustomRotation rot : customRotations) {
        int diff = driverCount - rot.getNumDrivers();
        if (diff < minDiff) {
          minDiff = diff;
          selectedRotation = rot;
        }
      }
    }

    if (selectedRotation == null) {
      throw new IllegalStateException("Could not select a custom rotation");
    }

    List<Heat> heatList = new ArrayList<>();
    for (int h = 0; h < selectedRotation.getHeats().size(); h++) {
      CustomHeat customHeat = selectedRotation.getHeats().get(h);
      List<DriverHeatData> heatDrivers = new ArrayList<>();
      java.util.Map<String, Integer> teamLaneOccurrences = new java.util.HashMap<>();

      for (int l = 0; l < numLanes; l++) {
        int driverIdx = 0;
        if (l < customHeat.getDriverIndices().size()) {
          driverIdx = customHeat.getDriverIndices().get(l);
        }

        if (driverIdx > 0 && driverIdx <= drivers.size()) {
          RaceParticipant participant = drivers.get(driverIdx - 1);
          DriverHeatData data = new DriverHeatData(participant);
          data.setLane(l);

          if (participant.isTeamParticipant()
              && participant.getTeam() != null
              && participant.getTeamDrivers() != null
              && !participant.getTeamDrivers().isEmpty()) {
            int occurrence = teamLaneOccurrences.getOrDefault(participant.getStableId(), 0);
            teamLaneOccurrences.put(participant.getStableId(), occurrence + 1);
            int teamDriverIdx = (h + occurrence) % participant.getTeamDrivers().size();
            Driver assignedDriver = participant.getTeamDrivers().get(teamDriverIdx);
            data.setActualDriver(assignedDriver);
          }

          heatDrivers.add(data);
        } else if (driverIdx < 0) {
          int stepUpIdx = -driverIdx;
          RaceParticipant stepUpParticipant =
              RaceParticipant.createStepUpParticipant(stepUpIdx - 1);
          DriverHeatData data = new DriverHeatData(stepUpParticipant);
          data.setLane(l);
          data.setStepUpLaneIndex(stepUpIdx);
          data.setActualDriver(stepUpParticipant.getDriver());
          heatDrivers.add(data);
        } else {
          DriverHeatData emptyDhd = new DriverHeatData(new RaceParticipant(Driver.EMPTY_DRIVER));
          emptyDhd.setLane(l);
          heatDrivers.add(emptyDhd);
        }
      }
      Heat heat =
          new Heat(h + 1, heatDrivers, customHeat.getGroup(), scoring, overallScoring, practice);
      heat.setStepUpBoundary(customHeat.isStepUpBoundary());
      heat.setStep(customHeat.getStep());
      heatList.add(heat);
    }

    java.util.Map<Integer, Integer> groupSteps = new java.util.HashMap<>();
    for (Heat heat : heatList) {
      int group = heat.getGroup();
      int currentStep = groupSteps.getOrDefault(group, 1);
      if (heat.getStep() <= 0) {
        heat.setStep(currentStep);
      }
      if (heat.isStepUpBoundary()) {
        groupSteps.put(group, currentStep + 1);
      }
    }

    return heatList;
  }

  private static List<Heat> buildHeatsForGroup(
      Race race,
      List<RaceParticipant> drivers,
      int groupNumber,
      List<CustomRotation> customRotations) {
    int stepUp = race.getRaceModel() != null ? race.getRaceModel().getStepUp() : 0;
    int numLanes =
        race.getTrack() != null && race.getTrack().getLanes() != null
            ? race.getTrack().getLanes().size()
            : 0;
    int maxStepUp = Math.max(0, numLanes - 1);
    if (stepUp < 0 || (numLanes == 0 && stepUp > 0) || stepUp > maxStepUp) {
      throw new IllegalArgumentException(
          "Step-up count ("
              + stepUp
              + ") cannot exceed track lane count minus 1 ("
              + maxStepUp
              + ")");
    }
    HeatRotationType rotationType = race.getRaceModel().getHeatRotationType();
    if (stepUp > 0
        && drivers.size() > numLanes
        && stepUp < numLanes
        && rotationType != HeatRotationType.Custom) {
      return buildStepUpHeatsForGroup(
          race, drivers, groupNumber, customRotations, stepUp, numLanes);
    }
    List<Heat> heatList = generateHeatsByRotation(race, drivers, customRotations, rotationType);

    for (Heat heat : heatList) {
      if (rotationType != HeatRotationType.Custom) {
        heat.setGroup(groupNumber);
      }
    }

    return heatList;
  }

  private static List<Heat> buildStepUpHeatsForGroup(
      Race race,
      List<RaceParticipant> drivers,
      int groupNumber,
      List<CustomRotation> customRotations,
      int stepUp,
      int numLanes) {
    int totalDrivers = drivers.size();
    int higherStepCapacity = numLanes - stepUp;
    int kMinusOne =
        (int) Math.ceil((double) (totalDrivers - numLanes) / (double) higherStepCapacity);
    int totalSteps = 1 + kMinusOne;

    List<Heat> allHeats = new ArrayList<>();
    HeatRotationType rotationType = race.getRaceModel().getHeatRotationType();

    for (int step = 1; step <= totalSteps; step++) {
      List<RaceParticipant> stepParticipants = new ArrayList<>();

      if (step == 1) {
        int fromIdx = (totalSteps - 1) * higherStepCapacity;
        for (int i = fromIdx; i < totalDrivers; i++) {
          stepParticipants.add(drivers.get(i));
        }
      } else {
        int fromIdx = (totalSteps - step) * higherStepCapacity;
        for (int i = fromIdx; i < fromIdx + higherStepCapacity; i++) {
          stepParticipants.add(drivers.get(i));
        }
        for (int s = 0; s < stepUp; s++) {
          stepParticipants.add(RaceParticipant.createStepUpParticipant(s));
        }
      }

      List<Heat> stepHeats =
          generateHeatsByRotation(race, stepParticipants, customRotations, rotationType);

      int timesThrough = race.getRaceModel().getHeatTimesThrough();
      if (timesThrough > 1 && !race.getRaceModel().isInfiniteTimesThrough()) {
        List<Heat> baseStepHeats = new ArrayList<>(stepHeats);
        for (int t = 1; t < timesThrough; t++) {
          for (int hIdx = 0; hIdx < baseStepHeats.size(); hIdx++) {
            Heat h = baseStepHeats.get(hIdx);
            int totalHeatIdx = t * baseStepHeats.size() + hIdx;
            List<DriverHeatData> clonedDrivers = new ArrayList<>();
            for (DriverHeatData dhd : h.getDrivers()) {
              RaceParticipant participant = dhd.getDriver();
              DriverHeatData newDhd = new DriverHeatData(participant);
              newDhd.setLane(dhd.getLane());
              newDhd.setStepUpLaneIndex(dhd.getStepUpLaneIndex());
              if (participant != null
                  && participant.isTeamParticipant()
                  && participant.getTeam() != null
                  && participant.getTeamDrivers() != null
                  && !participant.getTeamDrivers().isEmpty()) {
                int teamDriverIdx = totalHeatIdx % participant.getTeamDrivers().size();
                newDhd.setActualDriver(participant.getTeamDrivers().get(teamDriverIdx));
              } else {
                newDhd.setActualDriver(dhd.getActualDriver());
              }
              clonedDrivers.add(newDhd);
            }
            stepHeats.add(
                new Heat(
                    totalHeatIdx + 1,
                    clonedDrivers,
                    groupNumber,
                    race.getRaceModel().getHeatScoring(),
                    race.getRaceModel().getOverallScoring(),
                    race.getRaceModel().isPractice()));
          }
        }
      }

      if (race.getRaceModel().isReverseHeats()) {
        Collections.reverse(stepHeats);
      }

      for (Heat h : stepHeats) {
        h.setGroup(groupNumber);
        h.setStep(step);
      }

      if (step < totalSteps && !stepHeats.isEmpty()) {
        stepHeats.get(stepHeats.size() - 1).setStepUpBoundary(true);
      }

      allHeats.addAll(stepHeats);
    }

    return allHeats;
  }

  private static List<Heat> generateHeatsByRotation(
      Race race,
      List<RaceParticipant> drivers,
      List<CustomRotation> customRotations,
      HeatRotationType rotationType) {
    int numLanes = race.getTrack().getLanes().size();
    HeatScoring heatScoring = race.getRaceModel().getHeatScoring();
    OverallScoring overallScoring = race.getRaceModel().getOverallScoring();
    boolean practice = race.getRaceModel().isPractice();

    switch (rotationType) {
      case RoundRobin:
        return getRoundRobinHeats(
            drivers,
            numLanes,
            getRoundRobinRotationSequence(numLanes),
            false,
            heatScoring,
            overallScoring,
            practice);
      case FriendlyRoundRobin:
        return getRoundRobinHeats(
            drivers,
            numLanes,
            getRoundRobinRotationSequence(numLanes),
            true,
            heatScoring,
            overallScoring,
            practice);
      case EuropeanRoundRobin:
        return getRoundRobinHeats(
            drivers,
            numLanes,
            getEuroRoundRobinRotationSequence(numLanes),
            false,
            heatScoring,
            overallScoring,
            practice);
      case SingleHeat:
        return getSingleHeatHeats(drivers, numLanes, heatScoring, overallScoring, practice);
      case SingleHeatSolo:
        return getSingleHeatSoloHeats(
            drivers,
            numLanes,
            heatScoring,
            overallScoring,
            race.getRaceModel().getSoloLaneIndex(),
            practice);
      case SingleHeatSoloAllLanes:
      case SingleHeatSoloAllLanesAccumulate:
        return getSingleHeatSoloAllLanesHeats(
            drivers, numLanes, heatScoring, overallScoring, practice);
      case CustomRoundRobin:
        return getRoundRobinHeats(
            drivers,
            numLanes,
            race.getRaceModel().getCustomRotationSequence(),
            false,
            heatScoring,
            overallScoring,
            practice);
      case Custom:
        return getCustomHeats(
            drivers, numLanes, customRotations, heatScoring, overallScoring, practice);
      default:
        throw new IllegalArgumentException("Unknown HeatRotationType: " + rotationType);
    }
  }

  public static List<Integer> getGroups(
      List<RaceParticipant> drivers,
      int numLanes,
      int groupMaxGroups,
      boolean groupBalanceSeeds,
      boolean groupEmptyLanes,
      boolean groupForceMultiple) {
    List<Integer> groups = new ArrayList<>();
    int numGroups = (int) Math.ceil((double) drivers.size() / (double) numLanes);
    if (numGroups <= 0) {
      numGroups = 1;
    }

    if (numGroups > groupMaxGroups) {
      numGroups = groupMaxGroups;
    }

    if (numGroups > 1) {
      if (!groupEmptyLanes) {
        while ((int) (drivers.size() / numGroups) < numLanes) {
          numGroups--;
        }
      }
    }

    if (groupForceMultiple) {
      while (numGroups > 0 && (groupMaxGroups % numGroups) != 0) {
        numGroups--;
      }
    }

    if (numGroups <= 0) {
      numGroups = 1;
    }

    int extraDrivers = drivers.size() % numGroups;

    if (groupBalanceSeeds) {
      int groupNum = 0;
      for (int i = 0; i < drivers.size() - extraDrivers; i++) {
        groups.add(groupNum);
        groupNum++;
        if (groupNum % numGroups == 0) {
          groupNum = 0;
        }
      }
      groupNum = 0;
      for (int i = 0; i < extraDrivers; i++) {
        groups.add(groupNum);
        groupNum++;
      }
    } else {
      int numInGroup = drivers.size() / numGroups;
      int groupNum = 0;
      int count = 0;
      for (int i = 0; i < drivers.size(); i++) {
        groups.add(groupNum);
        count++;
        if (count >= numInGroup) {
          if (groupNum >= extraDrivers || count > numInGroup) {
            count = 0;
            groupNum++;
          }
        }
      }
    }
    return groups;
  }

  private static List<Heat> resortGroupHeats(List<Heat> heats) {
    List<Heat> newHeats = new ArrayList<>();
    for (Heat heat : heats) {
      int insertion = -1;
      for (int i = newHeats.size() - 1; i >= 0; i--) {
        if ((newHeats.get(i).getGroup() == heat.getGroup() + 1)
            || (newHeats.get(i).getGroup() == heat.getGroup() - 1)) {
          insertion = i;
        } else if (newHeats.get(i).getGroup() == heat.getGroup()) {
          break;
        }
      }

      if (insertion >= 0 && insertion < newHeats.size() - 1) {
        newHeats.add(insertion + 1, heat);
      } else {
        newHeats.add(heat);
      }
    }
    return newHeats;
  }

  private static List<Heat> resortStepUpGroupHeats(List<Heat> heats) {
    int maxStep = 0;
    for (Heat h : heats) {
      int s = Math.max(1, h.getStep());
      if (s > maxStep) {
        maxStep = s;
      }
    }
    if (maxStep <= 1) {
      return resortGroupHeats(heats);
    }
    List<Heat> result = new ArrayList<>();
    for (int step = 1; step <= maxStep; step++) {
      List<Heat> stepHeats = new ArrayList<>();
      for (Heat h : heats) {
        int s = Math.max(1, h.getStep());
        if (s == step) {
          stepHeats.add(h);
        }
      }
      if (!stepHeats.isEmpty()) {
        result.addAll(resortGroupHeats(stepHeats));
      }
    }
    return result;
  }

  /**
   * Links each heat driver's participant reference to the master participant instance so overall
   * standings updates propagate to heat driver objects after deserialization.
   */
  public static void linkDriverReferences(List<RaceParticipant> drivers, List<Heat> heats) {
    java.util.Map<String, RaceParticipant> masterDrivers = new java.util.HashMap<>();
    for (RaceParticipant rp : drivers) {
      masterDrivers.put(rp.getStableId(), rp);
    }
    for (Heat heat : heats) {
      for (DriverHeatData dhd : heat.getDrivers()) {
        if (dhd.getDriver() != null) {
          RaceParticipant master = masterDrivers.get(dhd.getDriver().getStableId());
          if (master != null) {
            dhd.setDriver(master);
          }
        }
      }
    }
  }
}
