/** Pages that can be opened from Race Day without ending the race. */
export const RACE_KEPT_OPEN_ROUTES = [
  "/modify-heats",
  "/team-editor",
  "/team-manager",
  "/driver-editor",
  "/driver-manager",
  "/ui-editor",
  "/layout-editor",
  "/layout-manager",
  "/driver-station",
  "/driver-view",
];

/** True when leaving Race Day for this URL keeps the race running. */
export function isRaceKeptOpenRoute(url: string): boolean {
  return RACE_KEPT_OPEN_ROUTES.some((route) => url.includes(route));
}
