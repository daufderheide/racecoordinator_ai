import { Driver } from "@app/models/driver";
import { FinishMethod } from "@app/models/heat_scoring";
import { OverallRanking } from "@app/models/overall_scoring";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Track } from "@app/models/track";
import { IRecordData, IRecordEntry, RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";

export interface MockEditorData {
  raceState: RaceState;
  time: number;
  race: Race;
  track: Track;
  participants: RaceParticipant[];
  heat: Heat;
  heats: Heat[];
  groupParticipants: RaceParticipant[];
  recordData: IRecordData;
}

export function createMockEditorData(): MockEditorData {
  const raceState = RaceState.RACING;
  const time = 3600;
  const race = createMockRace();
  const track = createMockTrack();
  const participants = createMockRaceParticipants();
  const heatDrivers = createMockHeatDrivers(participants);

  const heat = {
    id: "mock_heat_1",
    objectId: "mock_heat_1",
    race_id: "mock_race_1",
    heatNumber: 1,
    group: 0,
    trackCalls: 2,
    start_time: "2026-06-05T12:00:00Z",
    end_time: "2026-06-05T12:03:00Z",
    heatDrivers: heatDrivers,
    standings: heatDrivers.map((hd) => hd.objectId),
  } as unknown as Heat;

  const nextHeatDrivers = createMockNextHeatDrivers();

  const nextHeat = {
    id: "mock_heat_2",
    objectId: "mock_heat_2",
    race_id: "mock_race_1",
    heatNumber: 2,
    group: 0,
    started: false,
    heatDrivers: nextHeatDrivers,
  } as unknown as Heat;

  const heats: Heat[] = [heat, nextHeat];
  const numLanes = track.lanes?.length || 4;
  for (let h = 3; h <= 20; h++) {
    const driversForHeat: DriverHeatData[] = [];
    for (let laneIdx = 0; laneIdx < numLanes; laneIdx++) {
      const pIndex = (h - 1 + laneIdx) % participants.length;
      const p = participants[pIndex];
      const hd = new DriverHeatData(
        `mock_hd_${h}_${laneIdx}`,
        p as any,
        laneIdx,
        p.driver,
      );
      driversForHeat.push(hd);
    }
    heats.push({
      id: `mock_heat_${h}`,
      objectId: `mock_heat_${h}`,
      race_id: "mock_race_1",
      heatNumber: h,
      group: Math.floor((h - 1) / 10),
      started: false,
      heatDrivers: driversForHeat,
    } as unknown as Heat);
  }
  const groupParticipants = participants;
  const recordData = createMockRecordData();

  return {
    raceState,
    time,
    race,
    track,
    participants,
    heat,
    heats,
    groupParticipants,
    recordData,
  };
}

function createMockRace(): Race {
  return {
    name: "Mock Editor Race",
    season_name: "Mock Editor Season",
    season_standings: [
      {
        driver_id: "d1",
        driver_name: "Mario",
        net_points: 150,
        gross_points: 175,
        races_run: 5,
      },
      {
        driver_id: "d2",
        driver_name: "Luigi",
        net_points: 135,
        gross_points: 150,
        races_run: 5,
      },
      {
        driver_id: "d3",
        driver_name: "Bowser",
        net_points: 120,
        gross_points: 140,
        races_run: 5,
      },
      {
        driver_id: "d4",
        driver_name: "Peach",
        net_points: 110,
        gross_points: 125,
        races_run: 5,
      },
      {
        driver_id: "d5",
        driver_name: "Yoshi",
        net_points: 95,
        gross_points: 105,
        races_run: 4,
      },
      {
        driver_id: "d6",
        driver_name: "Donkey Kong",
        net_points: 80,
        gross_points: 90,
        races_run: 4,
      },
    ],
    track_id: "mock_track_1",
    heats_run: 1,
    total_track_calls: 5,
    overall_scoring: {
      rankingMethod: OverallRanking.OR_LAP_COUNT,
      finishMethod: FinishMethod.Timed,
      points: [],
    },
    group_options: {
      enabled: true,
    },
  } as unknown as Race;
}

export function createMockRecordData(): IRecordData {
  return {
    overall: {
      fastestLap: {
        value: 1.842,
        holderNickname: "Mario",
        holderName: "Mario",
        date: 1747051200000,
      },
      highestScore: {
        value: 24.5,
        holderNickname: "Luigi",
        holderName: "Luigi",
        date: 1747310400000,
      },
      laneFastestLap: createMockLaneRecordEntries(),
      laneHighestScore: [
        {
          value: 24.5,
          holderNickname: "Luigi",
          holderName: "Luigi",
          date: 1747310400000,
        },
        {
          value: 23.8,
          holderNickname: "Mario",
          holderName: "Mario",
          date: 1747569600000,
        },
        {
          value: 22.4,
          holderNickname: "Peach",
          holderName: "Peach",
          date: 1748779200000,
        },
        {
          value: 21.9,
          holderNickname: "Bowser",
          holderName: "Bowser",
          date: 1749556800000,
        },
      ],
    },
    current: {
      fastestLap: {
        value: 1.955,
        holderNickname: "Bowser",
        holderName: "Bowser",
        date: 1749556800000,
        heatNumber: 1,
      },
      heatFastestLap: {
        value: 2.012,
        holderNickname: "Peach",
        holderName: "Peach",
        date: 1748779200000,
        heatNumber: 2,
      },
      laneFastestLap: createMockBestRaceLapEntries(),
    },
  };
}

export function createMockBestRaceLapEntries(): IRecordEntry[] {
  return [
    {
      value: 1.955,
      holderNickname: "Bowser",
      holderName: "Bowser",
      heatNumber: 1,
    },
    {
      value: 1.982,
      holderNickname: "Mario",
      holderName: "Mario",
      heatNumber: 2,
    },
    {
      value: 2.012,
      holderNickname: "Peach",
      holderName: "Peach",
      heatNumber: 1,
    },
    {
      value: 2.045,
      holderNickname: "Luigi",
      holderName: "Luigi",
      heatNumber: 2,
    },
    {
      value: 2.08,
      holderNickname: "Yoshi",
      holderName: "Yoshi",
      heatNumber: 3,
    },
    {
      value: 2.115,
      holderNickname: "DK",
      holderName: "Donkey Kong",
      heatNumber: 2,
    },
    {
      value: 2.142,
      holderNickname: "Wario",
      holderName: "Wario",
      heatNumber: 1,
    },
    {
      value: 2.19,
      holderNickname: "Toad",
      holderName: "Toad",
      heatNumber: 3,
    },
  ];
}

export function createMockLaneRecordEntries(): IRecordEntry[] {
  return [
    {
      value: 1.842,
      holderNickname: "Mario",
      holderName: "Mario",
      date: 1747051200000,
    },
    {
      value: 1.895,
      holderNickname: "Luigi",
      holderName: "Luigi",
      date: 1747569600000,
    },
    {
      value: 1.912,
      holderNickname: "Peach",
      holderName: "Peach",
      date: 1748779200000,
    },
    {
      value: 1.955,
      holderNickname: "Bowser",
      holderName: "Bowser",
      date: 1749556800000,
    },
    {
      value: 1.98,
      holderNickname: "Yoshi",
      holderName: "Yoshi",
      date: 1749988800000,
    },
    {
      value: 2.015,
      holderNickname: "DK",
      holderName: "Donkey Kong",
      date: 1750420800000,
    },
    {
      value: 2.042,
      holderNickname: "Wario",
      holderName: "Wario",
      date: 1750593600000,
    },
    {
      value: 2.088,
      holderNickname: "Waluigi",
      holderName: "Waluigi",
      date: 1750852800000,
    },
  ];
}

function createMockHeatDrivers(
  participants: RaceParticipant[],
): DriverHeatData[] {
  const count = Math.min(participants.length, 16);
  return participants.slice(0, count).map((p: any, index) => {
    const laneIndex = index;
    const hd = new DriverHeatData(`mock_hd_${index}`, p, laneIndex);
    for (let i = 1; i <= p.lap_count; i++) {
      const isLast = i === p.lap_count;
      const lapTime = isLast
        ? p.last_lap_time
        : p.best_lap_time + (i % 3) * 0.1;
      hd.addLapTime(
        i,
        lapTime,
        p.average_lap_time,
        p.median_lap_time,
        p.best_lap_time,
        i,
        undefined,
        false,
        undefined,
        [lapTime * 0.2, lapTime * 0.3, lapTime * 0.2, lapTime * 0.3],
      );
    }
    hd.reactionTime = p.reaction_time || 0.123;
    hd.gapLeader = p.gap_leader || 0;
    hd.gapPosition = p.gap_position || 0;

    // Add mock fuel and seed to participant if missing
    // Prediction mock attributes
    const mockWinProb = [0.65, 0.22, 0.09, 0.04][index] ?? 0.1;
    const mockProjRank = index + 1;
    const mockProjLaps = Math.max(10, 120 - index * 6) + 0.5;

    (hd as any).winProbability = mockWinProb;
    (hd as any).projectedRank = mockProjRank;
    (hd as any).projectedLaps = mockProjLaps;

    if (hd.participant) {
      (hd.participant as any).fuelLevel = p.fuelLevel || 50;
      (hd.participant as any).seed = p.seed || index + 1;
      (hd.participant as any).winProbability = mockWinProb;
      (hd.participant as any).projectedRank = mockProjRank;
      (hd.participant as any).projectedLaps = mockProjLaps;
      if (p.team) {
        (hd.participant as any).team = p.team;
      }
    }

    // Add mock segment times
    hd.addSegmentTime(0, 0.5);
    hd.addSegmentTime(1, 0.6);
    hd.addSegmentTime(2, 0.7);

    // Inject custom column attributes that may be dynamically accessed
    const bestLap = p.bestLapTime ?? p.best_lap_time;
    const avgLap = p.averageLapTime ?? p.average_lap_time;
    const medianLap = p.medianLapTime ?? p.median_lap_time;
    const lastLap = p.lastLapTime ?? p.last_lap_time ?? bestLap;

    (hd as any).overallBestLapTime = bestLap;
    (hd as any).overallAverageLapTime = avgLap;
    (hd as any).overallMedianLapTime = medianLap;
    (hd as any).currentLapTime = lastLap;
    (hd as any).lapProgress = 0.65;

    const analysisStats = createMockAnalysisStats(bestLap, index);
    applyMockAnalysisStats(hd, analysisStats);

    if (hd.participant) {
      (hd.participant as any).bestLapTime = bestLap;
      (hd.participant as any).averageLapTime = avgLap;
      (hd.participant as any).medianLapTime = medianLap;
      (hd.participant as any).lastLapTime = lastLap;
      (hd.participant as any).overallBestLapTime = bestLap;
      (hd.participant as any).overallAverageLapTime = avgLap;
      (hd.participant as any).overallMedianLapTime = medianLap;
      (hd.participant as any).totalLaps = p.totalLaps ?? p.lap_count;
      (hd.participant as any).totalTime = p.totalTime ?? p.total_time;
      (hd.participant as any).stepUpStatus = p.stepUpStatus;
      applyMockAnalysisStats(hd.participant, analysisStats);
    }

    (hd as any).rankHeat = p.rank;
    (hd as any).rankOverall = p.rank;
    (hd as any).overallRank = p.rank;
    (hd as any).stepUpStatus = p.stepUpStatus;
    (hd as any).speedMph = 15.5;
    (hd as any).speedKph = 25.0;
    (hd as any).speedFph = 80000;
    (hd as any).fuelPercentage = p.fuelLevel;
    (hd as any).fuelCapacity = 100;
    hd.lapsLed = [12, 5, 0, 0][index] ?? 0;
    hd.trackCalls = [2, 1, 0, 0][index] ?? 0;
    hd.points = [25, 18, 15, 12][index] ?? 10;
    if (hd.participant) {
      (hd.participant as any).totalPoints = [75, 60, 50, 42][index] ?? 20;
    }

    return hd;
  });
}

function createMockNextHeatDrivers(): DriverHeatData[] {
  return createMockNextHeatParticipants().map((p: any, index) => {
    const hd = new DriverHeatData(`mock_hd_next_${index}`, p, p.lane - 1);
    hd.reactionTime = 0.15;
    const mockWinProb = [0.5, 0.3, 0.15, 0.05][index] ?? 0.1;
    const mockProjRank = index + 1;
    const mockProjLaps = Math.max(10, 118 - index * 5);
    (hd as any).winProbability = mockWinProb;
    (hd as any).projectedRank = mockProjRank;
    (hd as any).projectedLaps = mockProjLaps;
    (hd as any).rankHeat = p.rank;
    (hd as any).rankOverall = p.rank;
    (hd as any).overallRank = p.rank;
    (hd as any).stepUpStatus = p.stepUpStatus;

    const bestLap = (p as any).bestLapTime || (p as any).best_lap_time || 2.4;
    const avgLap =
      (p as any).averageLapTime || (p as any).average_lap_time || 2.7;
    const medianLap =
      (p as any).medianLapTime || (p as any).median_lap_time || 2.6;
    const lastLap =
      (p as any).lastLapTime || (p as any).last_lap_time || bestLap;
    (hd as any).overallBestLapTime = bestLap;
    (hd as any).overallAverageLapTime = avgLap;
    (hd as any).overallMedianLapTime = medianLap;
    (hd as any).currentLapTime = lastLap;
    (hd as any).lapProgress = 0.5;

    const analysisStats = createMockAnalysisStats(bestLap, index + 4);
    applyMockAnalysisStats(hd, analysisStats);

    if (hd.participant) {
      (hd.participant as any).fuelLevel = p.fuelLevel || 100;
      (hd.participant as any).seed = p.seed || index + 5;
      (hd.participant as any).team = p.team;
      (hd.participant as any).winProbability = mockWinProb;
      (hd.participant as any).projectedRank = mockProjRank;
      (hd.participant as any).projectedLaps = mockProjLaps;
      (hd.participant as any).bestLapTime = bestLap;
      (hd.participant as any).averageLapTime = avgLap;
      (hd.participant as any).medianLapTime = medianLap;
      (hd.participant as any).lastLapTime = lastLap;
      (hd.participant as any).overallBestLapTime = bestLap;
      (hd.participant as any).overallAverageLapTime = avgLap;
      (hd.participant as any).overallMedianLapTime = medianLap;
      (hd.participant as any).stepUpStatus = p.stepUpStatus;
      applyMockAnalysisStats(hd.participant, analysisStats);
    }
    return hd;
  });
}

function createMockTrack(): Track {
  return {
    name: "Mock Editor Track",
    hasDigitalFuel: () => true,
    lanes: [
      {
        id: 1,
        color: "#DC2626",
        background_color: "#DC2626",
        foreground_color: "#FFFFFF",
      },
      {
        id: 2,
        color: "#F8FAFC",
        background_color: "#F8FAFC",
        foreground_color: "#0F172A",
      },
      {
        id: 3,
        color: "#2563EB",
        background_color: "#2563EB",
        foreground_color: "#FFFFFF",
      },
      {
        id: 4,
        color: "#EAB308",
        background_color: "#EAB308",
        foreground_color: "#000000",
      },
    ],
  } as unknown as Track;
}

const MOCK_CHARACTERS = [
  {
    name: "Mario",
    nickname: "Jumpman",
    team: "Mushroom Kingdom",
    avatar: "Mario",
  },
  {
    name: "Luigi",
    nickname: "Green Mario",
    team: "Mushroom Kingdom",
    avatar: "Luigi",
  },
  {
    name: "Bowser",
    nickname: "King Koopa",
    team: "Koopa Troop",
    avatar: "Bowser",
  },
  {
    name: "Peach",
    nickname: "Princess",
    team: "Mushroom Kingdom",
    avatar: "Peach",
  },
  {
    name: "Yoshi",
    nickname: "Green Dino",
    team: "Yoshi Island",
    avatar: "Yoshi",
  },
  { name: "Donkey Kong", nickname: "DK", team: "DK Crew", avatar: "DK" },
  { name: "Wario", nickname: "Greedy", team: "Wario Land", avatar: "Wario" },
  {
    name: "Waluigi",
    nickname: "Purple",
    team: "Waluigi Pinball",
    avatar: "Waluigi",
  },
  {
    name: "Toad",
    nickname: "Mushroom",
    team: "Mushroom Kingdom",
    avatar: "Toad",
  },
  {
    name: "Toadette",
    nickname: "Pink Toad",
    team: "Mushroom Kingdom",
    avatar: "Toadette",
  },
  {
    name: "Rosalina",
    nickname: "Star Princess",
    team: "Comet Observatory",
    avatar: "Rosalina",
  },
  {
    name: "Bowser Jr.",
    nickname: "Junior",
    team: "Koopa Troop",
    avatar: "BowserJr",
  },
  {
    name: "Daisy",
    nickname: "Flower Princess",
    team: "Sarasaland",
    avatar: "Daisy",
  },
  {
    name: "Koopa Troopa",
    nickname: "Shell Slider",
    team: "Koopa Troop",
    avatar: "Koopa",
  },
  {
    name: "Shy Guy",
    nickname: "Masked",
    team: "Shy Guy Guild",
    avatar: "ShyGuy",
  },
  {
    name: "Dry Bones",
    nickname: "Bony",
    team: "Koopa Troop",
    avatar: "DryBones",
  },
  {
    name: "King Boo",
    nickname: "Ghost King",
    team: "Paranormal",
    avatar: "KingBoo",
  },
  {
    name: "Petey Piranha",
    nickname: "Plant",
    team: "Flora",
    avatar: "Petey",
  },
  {
    name: "Funky Kong",
    nickname: "Surfer Kong",
    team: "DK Crew",
    avatar: "Funky",
  },
  {
    name: "Diddy Kong",
    nickname: "Chimpy",
    team: "DK Crew",
    avatar: "Diddy",
  },
  { name: "Link", nickname: "Hero of Time", team: "Hyrule", avatar: "Link" },
  {
    name: "Zelda",
    nickname: "Princess Zelda",
    team: "Hyrule",
    avatar: "Zelda",
  },
  {
    name: "Isabelle",
    nickname: "Secretary",
    team: "Animal Crossing",
    avatar: "Isabelle",
  },
  {
    name: "Villager",
    nickname: "Mayor",
    team: "Animal Crossing",
    avatar: "Villager",
  },
  {
    name: "Inkling",
    nickname: "Kid-Squid",
    team: "Inkopolis",
    avatar: "Inkling",
  },
];

function createMockRaceParticipants(): RaceParticipant[] {
  return MOCK_CHARACTERS.map((char, index) => {
    const rank = index + 1;
    const lapCount = Math.max(1, 10 - Math.floor(index / 2));
    const bestLap = 2.0 + index * 0.1;
    const lastLap = bestLap + 0.1 + (index % 3) * 0.05;
    const avgLap = bestLap + 0.3;
    const medianLap = bestLap + 0.2;
    const totalTime = 100 + index * 5;
    const analysisStats = createMockAnalysisStats(bestLap, index);

    const participant = {
      id: `p${rank}`,
      objectId: `p${rank}`,
      driver: new Driver(
        `d${rank}`,
        char.name,
        char.nickname,
        `https://api.dicebear.com/7.x/pixel-art/svg?seed=${char.avatar}`,
      ),
      lane: rank <= 16 ? rank : 0,
      total_time: totalTime,
      totalTime: totalTime,
      lap_count: lapCount,
      totalLaps: lapCount,
      last_lap_time: lastLap,
      lastLapTime: lastLap,
      best_lap_time: bestLap,
      bestLapTime: bestLap,
      average_lap_time: avgLap,
      averageLapTime: avgLap,
      median_lap_time: medianLap,
      medianLapTime: medianLap,
      overallBestLapTime: bestLap,
      overallAverageLapTime: avgLap,
      overallMedianLapTime: medianLap,
      rank: rank,
      reaction_time: 0.05 + index * 0.01,
      gap_leader: index === 0 ? 0 : index * 1.5,
      gap_position: index === 0 ? 0 : 1.5,
      fuelLevel: Math.max(0, 100 - index * 4),
      stepUpStatus: ["Stepping up", "Active", "Eliminated", "Pending"][
        index % 4
      ],
      seed: rank,
      team: char.team
        ? {
            entity_id: `t_${char.team.toLowerCase().replace(/[^a-z0-9]/g, "_")}`,
            name: char.team,
            driverIds: [`d${rank}`],
          }
        : undefined,
    } as unknown as RaceParticipant;
    applyMockAnalysisStats(participant, analysisStats);
    return participant;
  });
}

const MOCK_NEXT_HEAT_CHARACTERS = [
  {
    id: "p5",
    driverId: "d5",
    name: "Yoshi",
    nickname: "Green Dino",
    avatar: "Yoshi",
    lane: 1,
    rank: 5,
    team: undefined,
  },
  {
    id: "p6",
    driverId: "d6",
    name: "Donkey Kong",
    nickname: "DK",
    avatar: "DK",
    lane: 2,
    rank: 6,
    team: { entity_id: "t_dk_crew", name: "DK Crew", driverIds: ["d6"] },
  },
  {
    id: "p7",
    driverId: "d7",
    name: "Wario",
    nickname: "Greedy",
    avatar: "Wario",
    lane: 3,
    rank: 7,
    team: { entity_id: "t_wario_land", name: "Wario Land", driverIds: ["d7"] },
  },
  {
    id: "p8",
    driverId: "d8",
    name: "Waluigi",
    nickname: "Purple",
    avatar: "Waluigi",
    lane: 4,
    rank: 8,
    team: {
      entity_id: "t_waluigi_pinball",
      name: "Waluigi Pinball",
      driverIds: ["d8"],
    },
  },
];

function createMockNextHeatParticipants(): RaceParticipant[] {
  return MOCK_NEXT_HEAT_CHARACTERS.map((char, index) => {
    const bestLap = 2.4 + index * 0.1;
    const lastLap = bestLap + 0.15;
    const avgLap = bestLap + 0.35;
    const medianLap = bestLap + 0.25;
    const totalTime = 85 + index * 4;
    const analysisStats = createMockAnalysisStats(bestLap, index + 4);

    const participant = {
      id: char.id,
      objectId: char.id,
      driver: new Driver(
        char.driverId,
        char.name,
        char.nickname,
        `https://api.dicebear.com/7.x/pixel-art/svg?seed=${char.avatar}`,
      ),
      lane: char.lane,
      total_time: totalTime,
      totalTime: totalTime,
      lap_count: 8,
      totalLaps: 8,
      last_lap_time: lastLap,
      lastLapTime: lastLap,
      best_lap_time: bestLap,
      bestLapTime: bestLap,
      average_lap_time: avgLap,
      averageLapTime: avgLap,
      median_lap_time: medianLap,
      medianLapTime: medianLap,
      overallBestLapTime: bestLap,
      overallAverageLapTime: avgLap,
      overallMedianLapTime: medianLap,
      rank: char.rank,
      reaction_time: 0.15,
      gap_leader: 0,
      gap_position: 0,
      fuelLevel: 100,
      stepUpStatus: ["Pending", "Active", "Stepping up", "Eliminated"][
        index % 4
      ],
      seed: char.rank,
      team: char.team,
    } as unknown as RaceParticipant;
    applyMockAnalysisStats(participant, analysisStats);
    return participant;
  });
}

interface MockAnalysisStats {
  consistencyScore: number;
  standardDeviation: number;
  averageTop5: number;
  averageTop10: number;
  averageTop15: number;
  top2Consecutive: number;
  top3Consecutive: number;
}

function createMockAnalysisStats(
  bestLap: number,
  index: number,
): MockAnalysisStats {
  return {
    consistencyScore: Number(Math.max(55, 96.4 - index * 1.6).toFixed(1)),
    standardDeviation: Number((0.115 + index * 0.028).toFixed(3)),
    averageTop5: Number((bestLap + 0.085).toFixed(3)),
    averageTop10: Number((bestLap + 0.145).toFixed(3)),
    averageTop15: Number((bestLap + 0.205).toFixed(3)),
    top2Consecutive: Number((bestLap * 2 + 0.045).toFixed(3)),
    top3Consecutive: Number((bestLap * 3 + 0.115).toFixed(3)),
  };
}

function applyMockAnalysisStats(target: any, stats: MockAnalysisStats): void {
  if (!target) {
    return;
  }
  target.consistencyScore = stats.consistencyScore;
  target.standardDeviation = stats.standardDeviation;
  target.averageTop5 = stats.averageTop5;
  target.averageTop10 = stats.averageTop10;
  target.averageTop15 = stats.averageTop15;
  target.top2Consecutive = stats.top2Consecutive;
  target.top3Consecutive = stats.top3Consecutive;
  target.overallConsistencyScore = stats.consistencyScore;
  target.overallStandardDeviation = stats.standardDeviation;
  target.overallAverageTop5 = stats.averageTop5;
  target.overallAverageTop10 = stats.averageTop10;
  target.overallAverageTop15 = stats.averageTop15;
  target.overallTop2Consecutive = stats.top2Consecutive;
  target.overallTop3Consecutive = stats.top3Consecutive;
}
