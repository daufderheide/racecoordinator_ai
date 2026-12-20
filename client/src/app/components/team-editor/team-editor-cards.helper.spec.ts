import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { Team } from "@app/models/team";
import { TranslationService } from "@app/services/translation.service";

import {
  createTeamEditorNav,
  TeamCardsHost,
  TeamEditorCards,
  teamLabelsSummary,
  teamMembersSummary,
  teamNavOptions,
  teamProfileSummary,
} from "./team-editor-cards.helper";

describe("team-editor-cards.helper", () => {
  const t = {
    translate: (k: string, p?: Record<string, unknown>) =>
      p ? `${k}(${Object.values(p).join("|")})` : k,
  } as unknown as TranslationService;

  const label = (name: string) => ({ name }) as DriverLabel;
  const driver = (name: string) => ({ name }) as Driver;
  const team = (avatarUrl?: string) => ({ avatarUrl }) as Team;

  beforeEach(() => localStorage.removeItem("team_editor_cards"));
  afterEach(() => localStorage.removeItem("team_editor_cards"));

  it("builds the menu: one band with Profile, Labels, and Members", () => {
    const nav = createTeamEditorNav(t);
    expect(nav.sectionIds()).toEqual([
      "team-profile-panel",
      "team-labels-card",
      "team-members-card",
    ]);
    expect(nav.groups).toEqual([
      {
        id: "team",
        label: "TEM_GROUP_TEAM",
        items: [
          { id: "team-profile-panel", label: "TEM_CARD_PROFILE" },
          { id: "team-labels-card", label: "TEM_SECTION_LABELS" },
          { id: "team-members-card", label: "TEM_CARD_MEMBERS" },
        ],
      },
    ]);
  });

  describe("teamProfileSummary", () => {
    it("says no picture when the team or avatarUrl is missing", () => {
      expect(teamProfileSummary(undefined, t)).toBe("TEM_SUMMARY_NO_PICTURE");
      expect(teamProfileSummary(team(""), t)).toBe("TEM_SUMMARY_NO_PICTURE");
    });

    it("says picture set when avatarUrl is set", () => {
      expect(teamProfileSummary(team("pic.png"), t)).toBe(
        "TEM_SUMMARY_PICTURE",
      );
    });
  });

  describe("teamLabelsSummary", () => {
    it("says no labels when empty", () => {
      expect(teamLabelsSummary([], t)).toBe("TEM_SUMMARY_NO_LABELS");
    });

    it("names a single label", () => {
      expect(teamLabelsSummary([label("Club")], t)).toBe(
        "TEM_SUMMARY_ONE_LABEL(Club)",
      );
    });

    it("counts and names several labels in order", () => {
      expect(teamLabelsSummary([label("Club"), label("Junior")], t)).toBe(
        "TEM_SUMMARY_LABELS(2|Club, Junior)",
      );
    });
  });

  describe("teamMembersSummary", () => {
    it("says there are no drivers", () => {
      expect(teamMembersSummary([], t)).toBe("TEM_SUMMARY_NO_DRIVERS");
    });

    it("names one driver", () => {
      expect(teamMembersSummary([driver("Robin")], t)).toBe(
        "TEM_SUMMARY_ONE_DRIVER(Robin)",
      );
    });

    it("counts and names several drivers in order", () => {
      expect(
        teamMembersSummary([driver("Sam"), driver("Robin"), driver("Jo")], t),
      ).toBe("TEM_SUMMARY_DRIVERS(3|Sam, Robin, Jo)");
    });
  });

  describe("TeamEditorCards", () => {
    it("builds the menu and reads the summaries from the host live", () => {
      const host: TeamCardsHost = {
        editingTeam: team("p"),
        assignedDrivers: [driver("Robin")],
        getAssignedLabels: () => [label("Club")],
      };
      const cards = new TeamEditorCards(host, t);
      expect(cards.nav.sectionIds().length).toBe(3);
      expect(cards.profileSummary).toBe("TEM_SUMMARY_PICTURE");
      expect(cards.labelsSummary).toBe("TEM_SUMMARY_ONE_LABEL(Club)");
      expect(cards.membersSummary).toBe("TEM_SUMMARY_ONE_DRIVER(Robin)");
      host.editingTeam = undefined;
      expect(cards.profileSummary).toBe("TEM_SUMMARY_NO_PICTURE");
    });

    it("provides searchable options for profile, labels, and members cards", () => {
      const options = createTeamEditorNav(t).options;
      expect(options).toEqual(teamNavOptions(t));
      expect(options.map((o) => o.id)).toEqual([
        "avatar-selector",
        "team-labels-section",
        "team-manage-labels-btn",
        "assigned-drivers-section",
        "available-drivers-section",
      ]);
      expect(
        options.find((o) => o.id === "team-labels-section")?.sectionId,
      ).toBe("team-labels-card");
      expect(
        options.find((o) => o.id === "team-manage-labels-btn")?.sectionId,
      ).toBe("team-labels-card");
    });
  });
});
