import { AudioConfig } from "./driver";

export type ImportRowStatus = "VALID" | "CONFLICT" | "ERROR";
export type ConflictType =
  | "NONE"
  /** The file's driver (or car) has the global id of one that's already here (#1328). */
  | "SAME_ID"
  | "DUPLICATE_NAME"
  | "DUPLICATE_NICKNAME"
  | "DUPLICATE_IN_FILE";
export type ConflictResolution = "SKIP" | "OVERWRITE" | "AUTO_RENAME";

export interface DriverImportRow {
  rowIndex: number;
  rawName: string;
  rawNickname?: string;
  resolvedName: string;
  resolvedNickname: string;
  avatarUrl?: string;
  audioSlots?: Record<string, AudioConfig>;
  defaultAudioMode?: string;
  status: ImportRowStatus;
  conflictType: ConflictType;
  message?: string;
  selectedResolution: ConflictResolution;
  existingDriverId?: string;
  labels?: string[];
  labelIds?: string[];
  hasLabelColumns?: boolean;
  /** The global id from the file (#1328), when it has one. */
  uid?: string;
}

export interface ExistingDriverSummary {
  entityId: string;
  name: string;
  nickname: string;
  uid?: string;
}

export interface DriverImportPreview {
  rows: DriverImportRow[];
  totalRows: number;
  validCount: number;
  conflictCount: number;
  errorCount: number;
  importedAssetNames: string[];
  detectedAudioDefault: string;
  existingDrivers?: ExistingDriverSummary[];
}

export interface DriverImportCommitRequest {
  rows: DriverImportRow[];
}

export interface DriverImportResult {
  success: boolean;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  createdDriverIds: string[];
  updatedDriverIds?: string[];
  messages: string[];
}
