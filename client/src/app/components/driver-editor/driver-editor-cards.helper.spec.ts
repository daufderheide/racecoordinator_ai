import { DRIVER_AUDIO_GROUPS } from "@app/components/shared/driver-audio-config/driver-audio-config.constants";
import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { EloDriverClubId } from "@app/services/elo-explorer.service";
import { TranslationService } from "@app/services/translation.service";

import {
  DRIVER_CARD_NAV_GROUPS,
  DRIVER_SOUND_CARDS,
  driverClubSyncSummary,
  driverLabelsSummary,
  driverNavOptions,
  driverProfileSummary,
  driverSoundsSummary,
} from "./driver-editor-cards.helper";

describe("driver-editor-cards.helper", () => {
  const t = {
    translate: (k: string, p?: Record<string, unknown>) =>
      p ? `${k}(${Object.values(p).join("|")})` : k,
  } as unknown as TranslationService;

  const driver = (init: Record<string, unknown>) => init as unknown as Driver;
  const label = (name: string) => ({ name }) as DriverLabel;
  const club = (uid: string, links?: unknown[]) =>
    ({ driver_id: "d", uid, sync_enabled: true, links }) as EloDriverClubId;

  describe("DRIVER_SOUND_CARDS", () => {
    it("has one card per sound group, in the same order", () => {
      expect(DRIVER_SOUND_CARDS.length).toBe(DRIVER_AUDIO_GROUPS.length);
      DRIVER_SOUND_CARDS.forEach((c, i) =>
        expect(c.group).toBe(DRIVER_AUDIO_GROUPS[i]),
      );
    });

    it("gives the known groups their own card ids and icons", () => {
      expect(DRIVER_SOUND_CARDS.map((c) => [c.id, c.icon])).toEqual([
        ["driver-sounds-personal-card", "person"],
        ["driver-sounds-race-card", "flag"],
        ["driver-sounds-overall-card", "emoji_events"],
        ["driver-sounds-events-card", "campaign"],
      ]);
    });

    it("uses unique card ids", () => {
      const ids = DRIVER_SOUND_CARDS.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe("DRIVER_CARD_NAV_GROUPS", () => {
    it("has the Driver band, then the Sounds band", () => {
      expect(DRIVER_CARD_NAV_GROUPS.map((g) => [g.id, g.labelKey])).toEqual([
        ["driver", "DE_GROUP_DRIVER"],
        ["sounds", "DE_GROUP_SOUNDS"],
      ]);
    });

    it("lists Profile, Labels and Club Sync in the Driver band", () => {
      expect(DRIVER_CARD_NAV_GROUPS[0].sections).toEqual([
        { id: "driver-profile-card", titleKey: "DE_CARD_PROFILE" },
        { id: "driver-labels-card", titleKey: "DE_SECTION_LABELS" },
        { id: "driver-club-sync-card", titleKey: "DE_CARD_CLUB_SYNC" },
      ]);
    });

    it("lists the sound cards with their group titles", () => {
      expect(DRIVER_CARD_NAV_GROUPS[1].sections).toEqual(
        DRIVER_SOUND_CARDS.map((c) => ({
          id: c.id,
          titleKey: c.group.titleKey,
        })),
      );
    });
  });

  describe("driverProfileSummary", () => {
    it("shows the nickname and that it is linked", () => {
      expect(driverProfileSummary(t, driver({ nickname: " Jay " }), true)).toBe(
        "DE_SUMMARY_NICKNAME(Jay) · DE_SUMMARY_LINKED",
      );
    });

    it("says no nickname for a blank or missing driver", () => {
      expect(driverProfileSummary(t, driver({ nickname: "  " }), false)).toBe(
        "DE_SUMMARY_NO_NICKNAME · DE_SUMMARY_NOT_LINKED",
      );
      expect(driverProfileSummary(t, undefined, false)).toBe(
        "DE_SUMMARY_NO_NICKNAME · DE_SUMMARY_NOT_LINKED",
      );
    });
  });

  describe("driverLabelsSummary", () => {
    it("says no labels", () => {
      expect(driverLabelsSummary(t, [])).toBe("DE_SUMMARY_NO_LABELS");
    });

    it("uses the singular for one label", () => {
      expect(driverLabelsSummary(t, [label("Club")])).toBe(
        "DE_SUMMARY_LABEL_ONE(1|Club)",
      );
    });

    it("counts and names several labels", () => {
      expect(driverLabelsSummary(t, [label("Club"), label("Junior")])).toBe(
        "DE_SUMMARY_LABELS(2|Club, Junior)",
      );
    });
  });

  describe("driverClubSyncSummary", () => {
    it("says there is no id yet", () => {
      expect(driverClubSyncSummary(t, null)).toBe("DE_SUMMARY_CLUB_NONE");
      expect(driverClubSyncSummary(t, undefined)).toBe("DE_SUMMARY_CLUB_NONE");
      expect(driverClubSyncSummary(t, club(""))).toBe("DE_SUMMARY_CLUB_NONE");
    });

    it("shows the id and that it is not linked", () => {
      expect(driverClubSyncSummary(t, club("7F3K", []))).toBe(
        "DE_SUMMARY_CLUB_ID(7F3K) · DE_SUMMARY_CLUB_NOT_LINKED",
      );
      expect(driverClubSyncSummary(t, club("7F3K"))).toBe(
        "DE_SUMMARY_CLUB_ID(7F3K) · DE_SUMMARY_CLUB_NOT_LINKED",
      );
    });

    it("counts the links", () => {
      expect(driverClubSyncSummary(t, club("7F3K", [{}, {}]))).toBe(
        "DE_SUMMARY_CLUB_ID(7F3K) · DE_SUMMARY_CLUB_LINKED(2)",
      );
    });
  });

  describe("driverSoundsSummary", () => {
    const group = DRIVER_AUDIO_GROUPS[1];
    const total = group.items.length;

    it("counts every sound as on when nothing is set", () => {
      expect(driverSoundsSummary(t, undefined, group)).toBe(
        `DE_SUMMARY_SOUNDS_ON(${total}|${total})`,
      );
      expect(driverSoundsSummary(t, driver({}), group)).toBe(
        `DE_SUMMARY_SOUNDS_ON(${total}|${total})`,
      );
    });

    it("counts a sound as off only when its type is none", () => {
      const [first, second] = group.items;
      const d = driver({
        [first.key]: { type: "none" },
        [second.key]: { type: "tts" },
      });
      expect(driverSoundsSummary(t, d, group)).toBe(
        `DE_SUMMARY_SOUNDS_ON(${total - 1}|${total})`,
      );
    });

    it("counts none on when every sound is off", () => {
      const d = driver(
        Object.fromEntries(group.items.map((i) => [i.key, { type: "none" }])),
      );
      expect(driverSoundsSummary(t, d, group)).toBe(
        `DE_SUMMARY_SOUNDS_ON(0|${total})`,
      );
    });
  });

  describe("driverNavOptions", () => {
    it("includes profile, label, club sync, and all sound slot options", () => {
      const options = driverNavOptions(t);
      const ids = options.map((o) => o.id);
      expect(ids).toContain("driver-nickname-input");
      expect(ids).toContain("driver-manage-labels-btn");
      expect(ids).toContain("driver-club-id-input");
      const soundCount = DRIVER_AUDIO_GROUPS.reduce(
        (n, g) => n + g.items.length,
        0,
      );
      expect(options.length).toBe(7 + soundCount);
      expect(options.find((o) => o.id === "driver-lap-audio")?.sectionId).toBe(
        "driver-sounds-personal-card",
      );
      const avatar = options.find((o) => o.id === "driver-avatar-section");
      expect(avatar?.keywords?.toLowerCase()).not.toContain("race");
    });
  });
});
