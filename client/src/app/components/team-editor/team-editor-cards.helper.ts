import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  buildEditorNavOptions,
  EditorOptionDef,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { Team } from "@app/models/team";
import { TranslationService } from "@app/services/translation.service";

const TEAM_OPTION_DEFS: EditorOptionDef[] = [
  {
    id: "avatar-selector",
    sectionId: "team-profile-panel",
    labelKey: "TEM_HELP_AVATAR_TITLE",
    hintKey: "TEM_CARD_PROFILE",
    keywordKeys: ["UE_KIT_IMAGE"],
    extraKeywords: "avatar logo",
  },
  {
    id: "team-labels-section",
    sectionId: "team-labels-card",
    labelKey: "TEM_SECTION_LABELS",
    hintKey: "TEM_SECTION_LABELS",
  },
  {
    id: "team-manage-labels-btn",
    sectionId: "team-labels-card",
    labelKey: "TEM_MANAGE_LABELS",
    hintKey: "TEM_SECTION_LABELS",
    keywordKeys: ["TEM_MANAGE_LABELS_TOOLTIP"],
  },
  {
    id: "assigned-drivers-section",
    sectionId: "team-members-card",
    labelKey: "TEM_MEMBERS_IN_TEAM",
    hintKey: "TEM_CARD_MEMBERS",
  },
  {
    id: "available-drivers-section",
    sectionId: "team-members-card",
    labelKey: "TEM_HELP_AVAILABLE_TITLE",
    hintKey: "TEM_CARD_MEMBERS",
  },
];

/** Searchable options across the Team Editor's cards. */
export function teamNavOptions(t: TranslationService): EditorNavOption[] {
  return buildEditorNavOptions(TEAM_OPTION_DEFS, t);
}

/** The Team Editor's section menu: one band with Profile, Labels, and Members cards. */
export function createTeamEditorNav(
  translation: TranslationService,
): EditorCardNav {
  return new EditorCardNav({
    groups: [
      {
        id: "team",
        labelKey: "TEM_GROUP_TEAM",
        sections: [
          { id: "team-profile-panel", titleKey: "TEM_CARD_PROFILE" },
          { id: "team-labels-card", titleKey: "TEM_SECTION_LABELS" },
          { id: "team-members-card", titleKey: "TEM_CARD_MEMBERS" },
        ],
      },
    ],
    container: ".team-sections-wrapper",
    storageKey: "team_editor_cards",
    translation,
    options: () => teamNavOptions(translation),
  });
}

/** One line for the Profile card: picture set or not. */
export function teamProfileSummary(
  team: Team | undefined,
  t: TranslationService,
): string {
  return t.translate(
    team?.avatarUrl ? "TEM_SUMMARY_PICTURE" : "TEM_SUMMARY_NO_PICTURE",
  );
}

/** One line for the Labels card: how many labels, and which, in order. */
export function teamLabelsSummary(
  labels: DriverLabel[],
  t: TranslationService,
): string {
  if (labels.length === 0) {
    return t.translate("TEM_SUMMARY_NO_LABELS");
  }
  const names = labels.map((l) => l.name).join(", ");
  return labels.length === 1
    ? t.translate("TEM_SUMMARY_ONE_LABEL", { names })
    : t.translate("TEM_SUMMARY_LABELS", {
        count: labels.length,
        names,
      });
}

/** One line for the Members card: how many drivers, and who, in order. */
export function teamMembersSummary(
  drivers: Driver[],
  t: TranslationService,
): string {
  if (drivers.length === 0) return t.translate("TEM_SUMMARY_NO_DRIVERS");
  const names = drivers.map((d) => d.name).join(", ");
  return drivers.length === 1
    ? t.translate("TEM_SUMMARY_ONE_DRIVER", { names })
    : t.translate("TEM_SUMMARY_DRIVERS", { count: drivers.length, names });
}

/** What the cards need from the Team Editor. */
export interface TeamCardsHost {
  editingTeam?: Team;
  readonly assignedDrivers: Driver[];
  getAssignedLabels(): DriverLabel[];
}

/** The Team Editor's section menu and the one-line summaries of its cards. */
export class TeamEditorCards {
  readonly nav: EditorCardNav;

  constructor(
    private readonly host: TeamCardsHost,
    private readonly t: TranslationService,
  ) {
    this.nav = createTeamEditorNav(t);
  }

  get profileSummary(): string {
    return teamProfileSummary(this.host.editingTeam, this.t);
  }

  get labelsSummary(): string {
    return teamLabelsSummary(this.host.getAssignedLabels(), this.t);
  }

  get membersSummary(): string {
    return teamMembersSummary(this.host.assignedDrivers, this.t);
  }
}
