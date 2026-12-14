import { ChangeDetectorRef } from "@angular/core";
import { EditorNavScroll } from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import {
  EditorNavGroup,
  EditorNavOption,
} from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

/** The Theme Editor's sections, keyed like its saved open/closed state. */
export interface ThemeEditorSections extends Record<string, boolean> {
  general: boolean;
  flags: boolean;
  countdown: boolean;
  fuelGauge: boolean;
  audio: boolean;
  driverAudioOverrides: boolean;
}

/** Section element id, its expander key and its title. */
export const THEME_SECTIONS: {
  id: string;
  key: keyof ThemeEditorSections;
  titleKey: string;
}[] = [
  { id: "theme-general-section", key: "general", titleKey: "THM_CARD_GENERAL" },
  { id: "theme-flags-section", key: "flags", titleKey: "THM_CARD_FLAGS" },
  {
    id: "theme-countdown-section",
    key: "countdown",
    titleKey: "THM_CARD_START_LIGHTS",
  },
  { id: "theme-fuel-section", key: "fuelGauge", titleKey: "THM_CARD_FUEL" },
  { id: "theme-audio-section", key: "audio", titleKey: "THM_CARD_SOUNDS" },
  {
    id: "theme-driver-audio-section",
    key: "driverAudioOverrides",
    titleKey: "THM_CARD_DRIVER_SOUNDS",
  },
];

/** The menu: the sections in two groups. */
export const THEME_NAV_GROUPS: {
  id: string;
  labelKey: string;
  items: string[];
}[] = [
  {
    id: "look",
    labelKey: "THM_NAV_GROUP_LOOK",
    items: [
      "theme-general-section",
      "theme-flags-section",
      "theme-countdown-section",
      "theme-fuel-section",
    ],
  },
  {
    id: "sound",
    labelKey: "THM_NAV_GROUP_SOUND",
    items: ["theme-audio-section", "theme-driver-audio-section"],
  },
];

/** A labelled slot on the page (a flag, a lamp or a sound) that search can find. */
export interface ThemeSearchSlot {
  /** Element id of the slot's control. */
  id: string;
  labelKey: string;
}

/** Where the settings scroll; the section in view is worked out against it. */
const SECTIONS_CONTAINER = ".theme-sections-wrapper";

/** Element id for a flag or lamp slot, e.g. "flag.racing" → "theme-slot-flag-racing". */
export function themeSlotElementId(slot: string): string {
  return `theme-slot-${slot.replace(/[^a-z0-9]+/gi, "-")}`;
}

export class ThemeEditorNavHelper {
  static sectionIds(): string[] {
    return THEME_NAV_GROUPS.flatMap((g) => g.items);
  }

  static sectionKeyOf(id: string): keyof ThemeEditorSections | undefined {
    return THEME_SECTIONS.find((s) => s.id === id)?.key;
  }

  /** The menu's groups, with the sections' own titles. */
  static getNavGroups(t: TranslationService): EditorNavGroup[] {
    return THEME_NAV_GROUPS.map((g) => ({
      id: g.id,
      label: t.translate(g.labelKey),
      items: g.items.map((id) => ({
        id,
        label: t.translate(THEME_SECTIONS.find((s) => s.id === id)!.titleKey),
      })),
    }));
  }

  /** Every flag, lamp and sound by name, so the search box can jump straight to it. */
  static getNavOptions(
    t: TranslationService,
    slotsBySection: Record<string, ThemeSearchSlot[]>,
  ): EditorNavOption[] {
    const options: EditorNavOption[] = [
      {
        id: "theme-ui-selector",
        sectionId: "theme-general-section",
        label: t.translate("THM_UI_LAYOUT"),
        hint: t.translate("THM_CARD_GENERAL"),
      },
    ];
    for (const section of THEME_SECTIONS) {
      for (const slot of slotsBySection[section.id] ?? []) {
        options.push({
          id: slot.id,
          sectionId: section.id,
          label: t.translate(slot.labelKey),
          hint: t.translate(section.titleKey),
        });
      }
    }
    return options;
  }

  /** The section the page is scrolled to. */
  static sectionInView(container: Element | null): string | null {
    return EditorNavScroll.sectionInView(container, this.sectionIds());
  }

  /** Opens a section (never closes one) and scrolls to it. */
  static openSection(id: string, sections: ThemeEditorSections): boolean {
    const opened = this.ensureOpen(id, sections);
    setTimeout(() =>
      EditorNavScroll.scrollContainerTo(
        SECTIONS_CONTAINER,
        document.getElementById(id),
        24,
      ),
    );
    return opened;
  }

  /** Opens the option's section, scrolls to the option and highlights it briefly. */
  static openOption(
    option: EditorNavOption,
    sections: ThemeEditorSections,
  ): boolean {
    const opened = this.ensureOpen(option.sectionId, sections);
    setTimeout(() => {
      const optionEl = document.getElementById(option.id);
      const target = optionEl ?? document.getElementById(option.sectionId);
      EditorNavScroll.scrollContainerTo(
        SECTIONS_CONTAINER,
        target,
        optionEl ? 96 : 24,
      );
      if (target) EditorNavScroll.flashHighlight(target);
    });
    return opened;
  }

  /** Opens the section if it was closed; says whether it changed. */
  private static ensureOpen(
    id: string,
    sections: ThemeEditorSections,
  ): boolean {
    const key = this.sectionKeyOf(id);
    if (!key || sections[key]) return false;
    sections[key] = true;
    return true;
  }
}

export interface ThemeNavHost {
  sectionsExpanded: ThemeEditorSections;
  translationService: TranslationService;
  cdr: ChangeDetectorRef;
  /** Saves the open/closed state after the menu opened a section. */
  saveSections(): void;
  /** The searchable slots of each section, by section id. */
  searchSlots(): Record<string, ThemeSearchSlot[]>;
}

/** The left column's state: the menu, the section in view and the last option picked. */
export class ThemeEditorNavState {
  activeSectionId: string | null = "theme-general-section";
  activeOptionId: string | null = null;
  private scrollUntil = 0;
  private cache?: {
    lang: string;
    groups: EditorNavGroup[];
    options: EditorNavOption[];
  };

  constructor(private readonly host: ThemeNavHost) {}

  get groups(): EditorNavGroup[] {
    return this.translated().groups;
  }

  get options(): EditorNavOption[] {
    return this.translated().options;
  }

  openSection(id: string): void {
    if (ThemeEditorNavHelper.openSection(id, this.host.sectionsExpanded)) {
      this.host.saveSections();
    }
    this.activeSectionId = id;
    this.activeOptionId = null;
    this.scrollUntil = Date.now() + EditorNavScroll.SCROLL_SETTLE_MS;
    this.host.cdr.detectChanges();
  }

  openOption(option: EditorNavOption): void {
    if (ThemeEditorNavHelper.openOption(option, this.host.sectionsExpanded)) {
      this.host.saveSections();
    }
    this.activeSectionId = option.sectionId;
    this.activeOptionId = option.id;
    this.scrollUntil = Date.now() + EditorNavScroll.SCROLL_SETTLE_MS;
    this.host.cdr.detectChanges();
  }

  onScroll(event: Event): void {
    if (Date.now() < this.scrollUntil) return;
    const id = ThemeEditorNavHelper.sectionInView(event.target as Element);
    if (id && id !== this.activeSectionId) this.activeSectionId = id;
  }

  /** Groups and options in the current language, rebuilt when the language changes. */
  private translated() {
    const lang = this.host.translationService.translate("THM_NAV_GROUP_LOOK");
    if (this.cache?.lang !== lang) {
      const t = this.host.translationService;
      this.cache = {
        lang,
        groups: ThemeEditorNavHelper.getNavGroups(t),
        options: ThemeEditorNavHelper.getNavOptions(t, this.host.searchSlots()),
      };
    }
    return this.cache;
  }
}
