import { DriverHeatData } from "@app/race/driver_heat_data";
import {
  TechFlag,
  techFlagsOf,
  techFlagTooltip,
} from "@app/utils/tech-flags.utils";

/** The tech-inspection flag inset (#1262). */
export function isTechFlagProperty(key: string | undefined): boolean {
  return Boolean(key && key.split("_")[0] === "techFlag");
}

/**
 * The flags of the lane's racer, as the server sent them with the standings. The server only sends
 * them once the race is over, or once a heat is over if the race allows it (#1262).
 */
export function resolveLaneTechFlags(
  parent: any,
  driver: DriverHeatData | null | undefined,
): TechFlag[] {
  if (!parent || !driver) return [];
  return techFlagsOf(parent.participants, driver.participant);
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
