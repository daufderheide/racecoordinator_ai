import { Season, SeasonStandingItem } from "./season";

export interface RaceGraphPoint {
  x: number;
  y: number;
  lap_number: number;
}

export interface RaceLapBarPoint {
  lap_number: number;
  lap_time: number;
  average_lap_time: number;
  is_best: boolean;
  segments?: number[];
  driver_id?: string;
}

export interface RaceGraphSeries {
  id: string;
  driver_id: string;
  name: string;
  color: string;
  lane: number;
  visible: boolean;
  lap_time_points: RaceGraphPoint[];
  ranking_points: RaceGraphPoint[];
  lap_bars: RaceLapBarPoint[];
}

export interface RaceGraphData {
  heat_index: number;
  heat_count: number;
  scoring_method: string;
  max_x: number;
  max_lap_time: number;
  max_rank_x: number;
  max_rank: number;
  series: RaceGraphSeries[];
}

export interface LiveSeasonStandingsResponse {
  season: Season;
  standings: SeasonStandingItem[];
}
