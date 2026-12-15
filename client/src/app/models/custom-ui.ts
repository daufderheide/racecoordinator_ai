import { AudioConfig } from "./driver";

export interface CustomUI {
  "@id"?: number;
  _id?: string;
  entity_id: string;
  name: string;
  is_default: boolean;
  layoutJson?: string;
  columnsJson?: string;
  columnLayoutsJson?: string;
  columnVisibilityJson?: string;
  columnWidthsJson?: string;
  columnAnchorsJson?: string;
  driver_audio_overrides?: Record<string, AudioConfig>;
  driverAudioOverrides?: Record<string, AudioConfig>;
}
