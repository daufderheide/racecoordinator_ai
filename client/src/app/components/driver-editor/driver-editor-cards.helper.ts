import {
  DRIVER_AUDIO_GROUPS,
  DriverAudioConfigGroup,
} from "@app/components/shared/driver-audio-config/driver-audio-config.constants";
import { CardNavGroup } from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  buildEditorNavOptions,
  EditorOptionDef,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { EloDriverClubId } from "@app/services/elo-explorer.service";
import { TranslationService } from "@app/services/translation.service";

/** One Sounds card: the card's element id and the sound group it shows. */
export interface DriverSoundCard {
  id: string;
  icon: string;
  group: DriverAudioConfigGroup;
}

const SOUND_CARD_IDS: Record<string, { id: string; icon: string }> = {
  "driver-personal-lap-group": {
    id: "driver-sounds-personal-card",
    icon: "person",
  },
  "driver-race-best-lap-group": {
    id: "driver-sounds-race-card",
    icon: "flag",
  },
  "driver-overall-best-lap-group": {
    id: "driver-sounds-overall-card",
    icon: "emoji_events",
  },
  "driver-event-sounds-group": {
    id: "driver-sounds-events-card",
    icon: "campaign",
  },
};

/** The four Sounds cards, one per group of driver-audio-config.constants.ts. */
export const DRIVER_SOUND_CARDS: readonly DriverSoundCard[] =
  DRIVER_AUDIO_GROUPS.map((group) => ({
    ...(SOUND_CARD_IDS[group.groupId] ?? {
      id: `${group.groupId}-card`,
      icon: "volume_up",
    }),
    group,
  }));

/** The section menu of the Driver Editor: Driver (Profile, Labels, Club Sync) and Sounds. */
export const DRIVER_CARD_NAV_GROUPS: CardNavGroup[] = [
  {
    id: "driver",
    labelKey: "DE_GROUP_DRIVER",
    sections: [
      { id: "driver-profile-card", titleKey: "DE_CARD_PROFILE" },
      { id: "driver-labels-card", titleKey: "DE_SECTION_LABELS" },
      { id: "driver-club-sync-card", titleKey: "DE_CARD_CLUB_SYNC" },
    ],
  },
  {
    id: "sounds",
    labelKey: "DE_GROUP_SOUNDS",
    sections: DRIVER_SOUND_CARDS.map((c) => ({
      id: c.id,
      titleKey: c.group.titleKey,
    })),
  },
];

const DRIVER_STATIC_OPTION_DEFS: EditorOptionDef[] = [
  {
    id: "driver-avatar-section",
    sectionId: "driver-profile-card",
    labelKey: "DE_HELP_AVATAR_TITLE",
    hintKey: "DE_CARD_PROFILE",
    keywordKeys: ["UE_KIT_IMAGE"],
    extraKeywords: "avatar",
  },
  {
    id: "driver-link-toggle-btn",
    sectionId: "driver-profile-card",
    labelKey: "DE_HELP_LINK_TITLE",
    hintKey: "DE_CARD_PROFILE",
    keywordKeys: ["DE_LINKED", "DE_UNLINKED"],
  },
  {
    id: "driver-nickname-input",
    sectionId: "driver-profile-card",
    labelKey: "RDS_LABEL_NICKNAME",
    hintKey: "DE_CARD_PROFILE",
  },
  {
    id: "driver-assigned-labels-list",
    sectionId: "driver-labels-card",
    labelKey: "DE_SECTION_LABELS",
    hintKey: "DE_SECTION_LABELS",
  },
  {
    id: "driver-manage-labels-btn",
    sectionId: "driver-labels-card",
    labelKey: "DE_MANAGE_LABELS",
    hintKey: "DE_SECTION_LABELS",
    keywordKeys: ["DE_MANAGE_LABELS_TOOLTIP"],
  },
  {
    id: "driver-club-id-value",
    sectionId: "driver-club-sync-card",
    labelKey: "DE_CLUB_ID_LABEL",
    hintKey: "DE_CARD_CLUB_SYNC",
  },
  {
    id: "driver-club-id-input",
    sectionId: "driver-club-sync-card",
    labelKey: "DE_CLUB_ID_PASTE_LABEL",
    hintKey: "DE_CARD_CLUB_SYNC",
    keywordKeys: ["DE_CLUB_ID_LINK"],
  },
];

/** Searchable options across all Driver Editor cards, including per-slot sounds. */
export function driverNavOptions(t: TranslationService): EditorNavOption[] {
  const soundDefs: EditorOptionDef[] = DRIVER_SOUND_CARDS.flatMap((card) =>
    card.group.items.map((item) => ({
      id: item.elementId,
      sectionId: card.id,
      labelKey: item.labelKey,
      hintKey: card.group.titleKey,
      keywordKeys: ["DE_GROUP_SOUNDS"],
    })),
  );
  return buildEditorNavOptions([...DRIVER_STATIC_OPTION_DEFS, ...soundDefs], t);
}

/** "Nickname Jay · name and nickname linked". */
export function driverProfileSummary(
  t: TranslationService,
  driver: Driver | undefined,
  linked: boolean,
): string {
  const nickname = (driver?.nickname || "").trim();
  const nick = nickname
    ? t.translate("DE_SUMMARY_NICKNAME", { nickname })
    : t.translate("DE_SUMMARY_NO_NICKNAME");
  const link = t.translate(
    linked ? "DE_SUMMARY_LINKED" : "DE_SUMMARY_NOT_LINKED",
  );
  return `${nick} · ${link}`;
}

/** "2 labels: Club, Junior" or "No labels". */
export function driverLabelsSummary(
  t: TranslationService,
  labels: DriverLabel[],
): string {
  if (labels.length === 0) return t.translate("DE_SUMMARY_NO_LABELS");
  return t.translate(
    labels.length === 1 ? "DE_SUMMARY_LABEL_ONE" : "DE_SUMMARY_LABELS",
    { count: labels.length, names: labels.map((l) => l.name).join(", ") },
  );
}

/** "ID 7F3K-29QD · not linked", "ID 7F3K-29QD · linked to 2 drivers" or "No Club Sync ID yet". */
export function driverClubSyncSummary(
  t: TranslationService,
  info: EloDriverClubId | null | undefined,
): string {
  if (!info?.uid) return t.translate("DE_SUMMARY_CLUB_NONE");
  const id = t.translate("DE_SUMMARY_CLUB_ID", { id: info.uid });
  const count = info.links?.length ?? 0;
  const links =
    count === 0
      ? t.translate("DE_SUMMARY_CLUB_NOT_LINKED")
      : t.translate("DE_SUMMARY_CLUB_LINKED", { count });
  return `${id} · ${links}`;
}

/** "3 of 5 on": a sound is on unless its type is "none". */
export function driverSoundsSummary(
  t: TranslationService,
  driver: Driver | undefined,
  group: DriverAudioConfigGroup,
): string {
  const record = (driver ?? {}) as unknown as Record<
    string,
    { type?: string } | undefined
  >;
  const on = group.items.filter(
    (item) => (record[item.key]?.type ?? "preset") !== "none",
  ).length;
  return t.translate("DE_SUMMARY_SOUNDS_ON", {
    on,
    total: group.items.length,
  });
}
