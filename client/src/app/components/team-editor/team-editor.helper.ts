import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { getEditorToolbarHelpStep } from "@app/components/shared/toolbar/toolbar.component";
import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { Team } from "@app/models/team";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";
import { firstByName, isEntityNameUnique } from "@app/utils/editor-utils";
import { naturalSortCompare } from "@app/utils/sorting.utils";

export function cloneTeam(team: Team): Team {
  return new Team(
    team.entity_id,
    team.name,
    team.avatarUrl,
    [...team.driverIds],
    [...(team.labelIds || [])],
  );
}

export function areTeamsEqual(a: Team, b: Team): boolean {
  if (a.name !== b.name) return false;
  if (a.avatarUrl !== b.avatarUrl) return false;
  if (a.driverIds.length !== b.driverIds.length) return false;
  if (!a.driverIds.every((id, i) => id === b.driverIds[i])) return false;
  const aLabels = a.labelIds || [];
  const bLabels = b.labelIds || [];
  if (aLabels.length !== bLabels.length) return false;
  return aLabels.every((id, i) => id === bLabels[i]);
}

export function generateUniqueTeamName(
  baseName: string,
  allTeams: Team[],
  forceSuffix: boolean = false,
): string {
  let counter = forceSuffix ? 1 : 0;
  const pattern = /(_\d+)$/;
  const base = (baseName || "").replace(pattern, "").trim();

  while (true) {
    const candidate = counter === 0 ? base : `${base}_${counter}`;
    if (
      !allTeams.some((t) => t.name.toLowerCase() === candidate.toLowerCase())
    ) {
      return candidate;
    }
    counter++;
  }
}

export function resolveTeamAvatarUrl(
  url?: string,
  dataService?: { serverUrl?: string; resolveAssetUrl?: (u: string) => string },
): string {
  if (!url) return "assets/images/default_avatar.svg";
  const resolved = dataService?.resolveAssetUrl
    ? dataService.resolveAssetUrl(url)
    : url;
  if (resolved && resolved.startsWith("/")) {
    return `${dataService?.serverUrl || ""}${resolved}`;
  }
  return resolved;
}

export function getTeamUnsavedReasons(
  editingTeam: Team | undefined,
  allTeams: Team[],
  isSaving: boolean,
  isDirtyState: boolean,
): string[] {
  const reasons: string[] = [];
  if (!editingTeam) return reasons;

  const nameTrimmed = editingTeam.name?.trim() || "";
  if (!nameTrimmed) {
    reasons.push("DISCARD_REASON_TEAM_NAME_EMPTY");
  } else if (
    !isEntityNameUnique(editingTeam.name, editingTeam.entity_id, allTeams, true)
  ) {
    reasons.push("DISCARD_REASON_TEAM_NAME_DUPLICATE");
  }

  if (isSaving) {
    reasons.push("DISCARD_REASON_SAVING");
  } else if (reasons.length === 0 && isDirtyState) {
    reasons.push("DISCARD_REASON_EXIT_TOO_QUICKLY");
  }

  return reasons;
}

export function getTeamEditorHelpSteps(
  translationService: TranslationService,
  nav?: EditorCardNav,
): GuideStep[] {
  const t = translationService;
  const openCard = (id: string) => () => nav?.highlightForHelp(id);
  return [
    // 1) Team editor: Brief overview of the team editor and a link to the help center
    {
      title: t.translate("TEM_HELP_WELCOME_TITLE"),
      content: t.translate("TEM_HELP_WELCOME_CONTENT"),
      position: "center",
    },
    // 2) Select team: Setup same as the driver editor. Highlight the selector and count
    {
      targetId: "editor-object-nav",
      selector: "#editor-object-nav",
      title: t.translate("TEM_HELP_SELECTOR_TITLE"),
      content: t.translate("TEM_HELP_SELECTOR_CONTENT"),
      position: "bottom",
    },
    // 3) Toolbar: use the same text and help center link as the driver. Point to the pencil directly.
    getEditorToolbarHelpStep(t, true),
    // 4) LHS: Team name and section navigation menu
    {
      targetId: "team-config-panel",
      selector: "#team-config-panel",
      title: t.translate("TEM_HELP_LHS_TITLE"),
      content: t.translate("TEM_HELP_LHS_CONTENT"),
      position: "right",
    },
    // 5) Team profile card (avatar selector)
    {
      targetId: "team-profile-panel",
      selector: "#team-profile-panel",
      title: t.translate("TEM_HELP_PROFILE_TITLE"),
      content: t.translate("TEM_HELP_PROFILE_CONTENT"),
      position: "left",
      onEnter: openCard("team-profile-panel"),
    },
    // 6) Team labels card
    {
      targetId: "team-labels-card",
      selector: "#team-labels-card",
      title: t.translate("TEM_HELP_LABELS_TITLE"),
      content: t.translate("TEM_HELP_LABELS_CONTENT"),
      position: "left",
      onEnter: openCard("team-labels-card"),
    },
    // 7) Point to the entire team member section and quickly explain it
    {
      targetId: "assigned-drivers-section",
      selector: "#assigned-drivers-section",
      title: t.translate("TEM_HELP_MEMBERS_TITLE"),
      content: t.translate("TEM_HELP_MEMBERS_CONTENT"),
      position: "left",
      onEnter: openCard("team-members-card"),
    },
    // 8) Point to the available driver section with a brief description and help center link
    {
      targetId: "available-drivers-section",
      selector: "#available-drivers-section",
      title: t.translate("TEM_HELP_AVAILABLE_TITLE"),
      content: t.translate("TEM_HELP_AVAILABLE_CONTENT"),
      position: "left",
      onEnter: openCard("team-members-card"),
    },
  ];
}

/** Maps raw server team payloads into `Team` model instances. */
export function mapRawTeams(teams: any[]): Team[] {
  return teams.map(
    (t: any) =>
      new Team(
        t.entity_id || t.entityId || "",
        t.name || "",
        t.avatarUrl || undefined,
        t.driverIds || [],
        t.labelIds || [],
      ),
  );
}

/** Resolves which team should be selected on load (if any) and whether to store it as last edited. */
export function resolveInitialTeam(
  allTeams: Team[],
  idParam: string | null,
  initialLastEditedId: string | null,
  currentLastEditedId: string | null,
): { team?: Team; saveLastEditedId?: string } {
  if (idParam) {
    const found = allTeams.find((t) => t.entity_id === idParam);
    if (found) return { team: found, saveLastEditedId: found.entity_id };

    const lastEdited =
      initialLastEditedId && initialLastEditedId !== idParam
        ? initialLastEditedId
        : currentLastEditedId !== idParam
          ? currentLastEditedId
          : null;
    const foundLast = lastEdited
      ? allTeams.find((t) => t.entity_id === lastEdited)
      : undefined;
    const fallback = foundLast ?? firstByName(allTeams) ?? undefined;
    return fallback
      ? { team: fallback, saveLastEditedId: fallback.entity_id }
      : {};
  }

  const found = currentLastEditedId
    ? allTeams.find((t) => t.entity_id === currentLastEditedId)
    : undefined;
  if (found) return { team: found };

  const first = firstByName(allTeams) ?? undefined;
  return first ? { team: first, saveLastEditedId: first.entity_id } : {};
}

/** Returns assigned drivers for a team in the team's member order. */
export function filterAssignedDrivers(
  team: Team | undefined,
  allDrivers: Driver[],
): Driver[] {
  if (!team) return [];
  return team.driverIds
    .map((id) => allDrivers.find((d) => d.entity_id === id))
    .filter((d): d is Driver => !!d);
}

/** Returns drivers not currently assigned to the team, sorted naturally by name. */
export function filterAvailableDrivers(
  team: Team | undefined,
  allDrivers: Driver[],
): Driver[] {
  if (!allDrivers) return [];
  return allDrivers
    .filter((d) => !team || !team.driverIds.includes(d.entity_id))
    .sort((a, b) => naturalSortCompare(a.name, b.name));
}

/** Filters `allLabels` to those matching `labelIds`. */
export function filterLabelsByIds(
  labelIds: string[] | undefined,
  allLabels: DriverLabel[],
): DriverLabel[] {
  if (!labelIds) return [];
  const ids = new Set(labelIds);
  return allLabels.filter((l) => ids.has(l.entity_id));
}
