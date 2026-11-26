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
 * The flags of the lane's racer, once the race is over. If the race allows it, also once a heat
 * is over, until the next heat starts. During a heat the gaps jump around while racers cross the
 * line, so the flag always waits for a heat's final standings.
 */
export function resolveLaneTechFlags(
  parent: any,
  driver: DriverHeatData | null | undefined,
): TechFlag[] {
  if (!parent || !driver) return [];
  const state = parent.raceState;
  const options = parent.race?.tech_flag_options;
  const shown =
    state === RaceState.RACE_OVER ||
    (state === RaceState.HEAT_OVER && options?.show_after_each_heat);
  if (!shown) return [];
  const participants = parent.participants;
  const flags = participantTechFlags(participants, options);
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
