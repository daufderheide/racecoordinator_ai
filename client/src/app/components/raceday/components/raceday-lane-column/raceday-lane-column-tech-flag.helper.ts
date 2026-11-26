import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import {
  participantTechFlags,
  TechFlag,
  techFlagsOf,
  techFlagTooltip,
} from "@app/utils/tech-flags.utils";

/** The tech-inspection flag inset (#1262). */
export function isTechFlagProperty(key: string | undefined): boolean {
  return Boolean(key && key.split("_")[0] === "techFlag");
}

/**
 * The flags of the lane's racer, once the heat is over. During a heat the gaps jump around
 * while racers cross the line, so the flag waits for the heat's final standings. It stays up
 * until the next heat starts.
 */
export function resolveLaneTechFlags(
  parent: any,
  driver: DriverHeatData | null | undefined,
): TechFlag[] {
  if (!parent || !driver) return [];
  const state = parent.raceState;
  if (state !== RaceState.HEAT_OVER && state !== RaceState.RACE_OVER) {
    return [];
  }
  const participants = parent.participants;
  const flags = participantTechFlags(
    participants,
    parent.race?.tech_flag_options,
  );
  return techFlagsOf(flags, participants, driver.participant);
}

/** The tooltip of the lane flag; in the UI editor, a sample shows where it goes. */
export function laneTechFlagTitle(
  flags: TechFlag[],
  translate: (key: string, params?: { [key: string]: any }) => string,
): string {
  return flags.length > 0
    ? techFlagTooltip(flags, translate)
    : translate("RR_TECH_FLAG_BADGE");
}
