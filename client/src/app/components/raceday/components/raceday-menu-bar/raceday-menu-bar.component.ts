import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  HostListener,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  ViewEncapsulation,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { of } from "rxjs";
import { LanguageSelectorComponent } from "@app/components/shared/language-selector/language-selector.component";
import {
  getCustomUiDisplayNameKey,
  getThemeDisplayNameKey,
} from "@app/components/ui-editor/ui-editor-crud.helper";
import { sortCustomUisForDisplay } from "@app/components/ui-editor/ui-editor-custom-ui.helper";
import { sortThemesForDisplay } from "@app/components/ui-editor/ui-editor-theme.helper";
import { DataService } from "@app/data.service";
import {
  getPartHorizontalOffset,
  getPartVerticalOffset,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import { CustomUI } from "@app/models/custom-ui";
import { Role } from "@app/models/role";
import {
  AbsoluteWidgetNode,
  BuiltinWindowAction,
  DEFAULT_WINDOWS_MENU_ITEMS,
  WindowsMenuItemConfig,
} from "@app/models/settings";
import { Theme } from "@app/models/theme";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AuthService } from "@app/services/auth.service";
import { CustomUiService } from "@app/services/custom-ui.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { KeyboardShortcutsService } from "@app/services/keyboard-shortcuts.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";

@Component({
  standalone: true,
  selector: "app-raceday-menu-bar",
  templateUrl: "./raceday-menu-bar.component.html",
  styleUrls: ["./raceday-menu-bar.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    LanguageSelectorComponent,
    PartTextStyleDirective,
    TranslatePipe,
  ],
  host: {
    "[class.has-open-menu]": "hasOpenMenu",
  },
})
export class RacedayMenuBarComponent implements OnInit, OnDestroy {
  widget = input<AbsoluteWidgetNode | null>(null);
  track = input<Track | undefined>(undefined);

  get menuHorizontalOffset(): number | null {
    return getPartHorizontalOffset(this.widget());
  }

  get menuVerticalOffset(): number | null {
    return getPartVerticalOffset(this.widget());
  }

  get showFile(): boolean {
    return this.widget()?.customSettings?.["showFile"] !== false;
  }

  get showRaceDirector(): boolean {
    return this.widget()?.customSettings?.["showRaceDirector"] !== false;
  }

  get showManage(): boolean {
    return this.widget()?.customSettings?.["showManage"] !== false;
  }

  get showOptions(): boolean {
    return this.widget()?.customSettings?.["showOptions"] !== false;
  }

  get showWindows(): boolean {
    return this.widget()?.customSettings?.["showWindows"] !== false;
  }

  get showBorderGlow(): boolean {
    return this.widget()?.customSettings?.["borderGlow"] !== false;
  }
  race = input<any | undefined>(undefined);
  isSeasonRace = computed(() => {
    const r = this.race();
    return Boolean(r?.season_id || r?.seasonId || r?.is_season || r?.isSeason);
  });
  participants = input<any[]>([]);
  isSaveDisabled = input<boolean>(false);
  isStartResumeDisabled = input<boolean>(false);
  isPauseDisabled = input<boolean>(false);
  isNextHeatDisabled = input<boolean>(false);
  isRestartHeatDisabled = input<boolean>(false);
  isDeferHeatDisabled = input<boolean>(false);
  isSkipHeatDisabled = input<boolean>(false);
  isSkipRaceDisabled = input<boolean>(false);
  isRaceAgainDisabled = input<boolean>(true);
  isAddLapDisabled = input<boolean>(false);
  isModifyDisabled = input<boolean>(false);
  /** Race day "Slotcars…" (#1210): shown only when the Slotcar database has cars. */
  hasSlotcars = input<boolean>(false);
  isDisallowLapRecordsDisabled = input<boolean>(false);
  isBackDisabled = input<boolean | undefined>(undefined);

  private navigationService = inject(NavigationService, { optional: true });
  private readonly shortcuts = inject(KeyboardShortcutsService);
  public canGoBack = toSignal(this.navigationService?.canGoBack$ || of(false), {
    initialValue: this.navigationService?.canGoBack?.() ?? false,
  });
  public isBackActionDisabled = computed(() => {
    const override = this.isBackDisabled();
    if (override !== undefined) {
      return override;
    }
    return !this.canGoBack();
  });

  startResumeShortcut = input<string>("");
  pauseShortcut = input<string>("");

  hardwareAlertClick = output<void>();
  private raceConnectionService = inject(RaceConnectionService, {
    optional: true,
  });
  public hardwareAlert = toSignal(
    this.raceConnectionService?.hardwareAlert$ || of(null),
    { initialValue: null },
  );
  public hardwareAlertCount = computed(() => {
    return this.hardwareAlert()?.occurrenceCount ?? 0;
  });

  onHardwareAlertClick(): void {
    this.hardwareAlertClick.emit();
  }
  nextHeatShortcut = input<string>("");
  restartHeatShortcut = input<string>("");
  skipHeatShortcut = input<string>("");
  deferHeatShortcut = input<string>("");

  fileMenuSelect = output<string>();
  menuSelect = output<string>();
  laneMenuSelect = output<number>();
  windowsMenuSelect = output<string>();
  driverViewMenuSelect = output<string>();
  layoutMenuSelect = output<string>();
  themeMenuSelect = output<string>();
  windowTitleSelect = output<string>();
  manageMenuSelect = output<string>();
  optionsMenuSelect = output<string>();
  languageSelected = output<void>();

  trackPowerMainSelect = output<boolean>();
  trackPowerLaneSelect = output<{ lane: number; on: boolean }>();

  isFileMenuOpen = false;
  isMenuOpen = false;
  isManageMenuOpen = false;
  isDriversStationOpen = false;
  isWindowsMenuOpen = false;
  isDriversViewOpen = false;
  isOptionsMenuOpen = false;
  isHelpMenuOpen = false;
  isTrackPowerMenuOpen = false;

  get hasOpenMenu(): boolean {
    return (
      this.isFileMenuOpen ||
      this.isMenuOpen ||
      this.isManageMenuOpen ||
      this.isDriversStationOpen ||
      this.isDriversViewOpen ||
      this.isWindowsMenuOpen ||
      this.isOptionsMenuOpen ||
      this.isHelpMenuOpen ||
      this.isTrackPowerMenuOpen
    );
  }

  themes: Theme[] = [];
  customUIs: CustomUI[] = [];

  get hasCustomWindowsMenuItems(): boolean {
    const items = this.widget()?.customSettings?.["windowsMenuItems"];
    return Array.isArray(items);
  }

  get configuredWindowsMenuItems(): WindowsMenuItemConfig[] {
    const customItems = this.widget()?.customSettings?.["windowsMenuItems"];
    const source = Array.isArray(customItems)
      ? customItems
      : DEFAULT_WINDOWS_MENU_ITEMS;
    const renderable = source.filter((item: WindowsMenuItemConfig) =>
      this.isWindowMenuItemRenderable(item),
    );
    return this.normalizeMenuSeparators(renderable);
  }

  private isWindowMenuItemRenderable(item: WindowsMenuItemConfig): boolean {
    if (!item || item.visible === false) return false;
    if (item.kind === "separator") return true;
    if (item.kind === "layout") return Boolean(item.layoutId);
    if (item.kind === "theme") return Boolean(item.themeId);
    if (item.kind !== "builtin" || !item.action) return false;
    if (item.action === "DRIVERS_STATION" || item.action === "DRIVERS_VIEW") {
      return Boolean(this.track()?.lanes);
    }
    return true;
  }

  private normalizeMenuSeparators(
    items: WindowsMenuItemConfig[],
  ): WindowsMenuItemConfig[] {
    const result: WindowsMenuItemConfig[] = [];
    for (const item of items) {
      if (item.kind === "separator") {
        if (
          result.length === 0 ||
          result[result.length - 1].kind === "separator"
        ) {
          continue;
        }
      }
      result.push(item);
    }
    while (
      result.length > 0 &&
      result[result.length - 1].kind === "separator"
    ) {
      result.pop();
    }
    return result;
  }

  getBuiltinWindowDefaultLabelKey(action?: BuiltinWindowAction): string {
    switch (action) {
      case "HEAT_RESULTS":
        return "RD_WIN_HEAT_RESULTS";
      case "RACE_RESULTS":
        return "RD_WIN_RACE_RESULTS";
      case "SEASON_RESULTS":
        return "RD_WIN_SEASON_RESULTS";
      case "PREDICTION_RESULTS":
        return "RD_WIN_PREDICTION_RESULTS";
      case "ELO_RANKINGS":
        return "RD_WIN_ELO_RANKINGS";
      case "DRIVERS_STATION":
        return "RD_MENU_DRIVERS_STATION";
      case "DRIVERS_VIEW":
        return "RD_MENU_DRIVERS_VIEW";
      default:
        return "";
    }
  }

  getThemeDisplayKeyById(themeId: string): string {
    const match = this.themes.find((t) => t.entity_id === themeId);
    return match ? this.getThemeDisplayNameKey(match) : themeId;
  }

  getLayoutDisplayNameKey(ui: CustomUI): string {
    return getCustomUiDisplayNameKey(ui, this.translationService);
  }

  getLayoutDisplayKeyById(layoutId: string): string {
    const match =
      this.customUIs.find((u) => u.entity_id === layoutId) ||
      this.customUiService?.getCustomUI?.(layoutId);
    return match ? this.getLayoutDisplayNameKey(match) : layoutId;
  }

  getWindowMenuItemTitle(item: WindowsMenuItemConfig): string {
    const overrideLabel = (item?.label || "").trim();
    if (overrideLabel) {
      return overrideLabel;
    }
    let key = "";
    if (item.kind === "layout" && item.layoutId) {
      key = this.getLayoutDisplayKeyById(item.layoutId);
    } else if (item.kind === "theme" && item.themeId) {
      key = this.getThemeDisplayKeyById(item.themeId);
    } else if (item.kind === "builtin" && item.action) {
      key = this.getBuiltinWindowDefaultLabelKey(item.action);
    }
    if (!key) {
      return "";
    }
    return this.translationService?.translate?.(key) || key;
  }

  get driverViewMenuOptions(): { id: string; value: string; label: string }[] {
    const options: { id: string; value: string; label: string }[] = [];
    for (const p of this.participants()) {
      if (p.team && p.team.name) {
        const teamId = p.team.entity_id || p.team.name;
        if (teamId && !options.find((o) => o.value === teamId)) {
          options.push({
            id: teamId,
            value: teamId,
            label: p.team.name,
          });

          // Add all team members if we have their names loaded
          if (p.team.driverIds && p.team.driverIds.length > 0) {
            for (const driverId of p.team.driverIds) {
              const d = this.allDrivers.find(
                (d) => d.objectId === driverId || d.entity_id === driverId,
              );
              if (d && !options.find((o) => o.id === `${teamId}_${driverId}`)) {
                const name = d.nickname || d.name;
                options.push({
                  id: `${teamId}_${driverId}`,
                  value: d.entity_id || d.name || driverId,
                  label: ` - ${name}`,
                });
              }
            }
          }
        }
      } else if (!p.team && p.driver && !p.driver.isEmpty()) {
        const name = p.driver.nickname || p.driver.name;
        const driverId = p.driver.entity_id || p.driver.name || p.objectId;
        if (driverId && !options.find((o) => o.value === driverId)) {
          options.push({
            id: driverId,
            value: driverId,
            label: name,
          });
        }
      }
    }
    return options;
  }

  Role = Role;
  private allDrivers: any[] = [];
  private subscriptions: any[] = [];
  private customUiService = inject(CustomUiService, { optional: true });

  constructor(
    public authService: AuthService,
    public dataService: DataService,
    private themeService?: ThemeService,
    private translationService?: TranslationService,
  ) {
    if (!this.themeService) {
      this.themeService = inject(ThemeService, { optional: true }) ?? undefined;
    }
    if (!this.translationService) {
      this.translationService =
        inject(TranslationService, { optional: true }) ?? undefined;
    }
  }

  ngOnInit() {
    this.subscriptions.push(
      this.dataService.getDrivers().subscribe((drivers) => {
        this.allDrivers = drivers || [];
      }),
    );
    if (this.translationService?.getTranslationsLoaded) {
      this.subscriptions.push(
        this.translationService.getTranslationsLoaded().subscribe((loaded) => {
          if (loaded && this.themes.length > 0) {
            this.themes = sortThemesForDisplay(
              this.themes,
              this.translationService,
            );
          }
        }),
      );
    }
    if (this.themeService?.activeTheme$) {
      this.subscriptions.push(
        this.themeService.activeTheme$.subscribe(() => {
          // Trigger view update when active theme changes
        }),
      );
    }
    if (this.customUiService?.customUIs$) {
      this.subscriptions.push(
        this.customUiService.customUIs$.subscribe((uis) => {
          this.customUIs = sortCustomUisForDisplay(uis || []);
        }),
      );
    }
    this.loadThemes();
    this.loadCustomUIs();
  }

  loadCustomUIs(): void {
    const loaded = this.customUiService?.getCustomUIs?.() || [];
    this.customUIs = sortCustomUisForDisplay(loaded);
  }

  ngOnDestroy() {
    this.subscriptions.forEach((s) => s.unsubscribe());
  }

  getThemeDisplayNameKey(theme: Theme): string {
    return getThemeDisplayNameKey(theme, this.translationService);
  }

  async loadThemes() {
    this.themes = sortThemesForDisplay(
      this.themeService?.getThemes?.() || [],
      this.translationService,
    );
    if (this.themes.length === 0 && this.themeService?.initialize) {
      try {
        await this.themeService.initialize();
        this.themes = sortThemesForDisplay(
          this.themeService?.getThemes?.() || [],
          this.translationService,
        );
      } catch {
        // Fallback to dataService if initialize fails
      }
    }
    if (this.themes.length === 0 && this.dataService) {
      this.subscriptions.push(
        this.dataService.getThemes().subscribe((themes) => {
          if (themes && themes.length > 0) {
            this.themes = sortThemesForDisplay(themes, this.translationService);
          }
        }),
      );
    }
  }

  trackPowerShortcut(digit: number, off: boolean): string {
    if (digit > 9) return "";
    const key =
      navigator.userAgent.toUpperCase().indexOf("MAC") >= 0 ? "Option" : "Alt";
    return off ? `${key}-Shift-${digit}` : `${key}-${digit}`;
  }

  hasMainRelay(): boolean {
    const s = this.dataService.getSystemStateValue();
    return s ? !!s.hasMainRelay || !!s.hasPerLaneRelays : false;
  }

  hasPerLaneRelays(): boolean {
    const s = this.dataService.getSystemStateValue();
    return s ? !!s.hasPerLaneRelays : false;
  }

  toggleFileMenu() {
    if (!this.showFile) return;
    this.isFileMenuOpen = !this.isFileMenuOpen;
    this.closeOthers("file");
  }

  toggleMenu() {
    if (!this.showRaceDirector) return;
    this.isMenuOpen = !this.isMenuOpen;
    this.closeOthers("menu");
  }

  toggleTrackPowerMenu() {
    this.isTrackPowerMenuOpen = !this.isTrackPowerMenuOpen;
  }

  toggleDriversStationMenu() {
    this.isDriversStationOpen = !this.isDriversStationOpen;
    if (this.isDriversStationOpen) {
      this.isDriversViewOpen = false;
    }
  }

  toggleDriversViewMenu() {
    this.isDriversViewOpen = !this.isDriversViewOpen;
    if (this.isDriversViewOpen) {
      this.isDriversStationOpen = false;
    }
  }

  toggleManageMenu() {
    if (!this.showManage) return;
    this.isManageMenuOpen = !this.isManageMenuOpen;
    this.closeOthers("manage");
  }

  toggleWindowsMenu() {
    if (!this.showWindows) return;
    this.isWindowsMenuOpen = !this.isWindowsMenuOpen;
    this.closeOthers("windows");
  }

  toggleOptionsMenu() {
    if (!this.showOptions) return;
    this.isOptionsMenuOpen = !this.isOptionsMenuOpen;
    this.closeOthers("options");
  }

  toggleHelpMenu() {
    this.isHelpMenuOpen = !this.isHelpMenuOpen;
    this.closeOthers("help");
  }

  onMenuItemHover(menu: string) {
    if (
      this.isFileMenuOpen ||
      this.isMenuOpen ||
      this.isManageMenuOpen ||
      this.isWindowsMenuOpen ||
      this.isOptionsMenuOpen ||
      this.isHelpMenuOpen
    ) {
      this.isFileMenuOpen = menu === "file" && this.showFile;
      this.isMenuOpen = menu === "race" && this.showRaceDirector;
      this.isManageMenuOpen = menu === "manage" && this.showManage;
      this.isWindowsMenuOpen = menu === "windows" && this.showWindows;
      this.isOptionsMenuOpen = menu === "options" && this.showOptions;
      this.isHelpMenuOpen = menu === "help";
      if (!this.isWindowsMenuOpen) {
        this.isDriversStationOpen = false;
        this.isDriversViewOpen = false;
      }
      if (!this.isMenuOpen) {
        this.isTrackPowerMenuOpen = false;
      }
    }
  }

  onFileMenuSelect(action: string) {
    if (action === "BACK" && this.isBackActionDisabled()) return;
    if (action === "RACE_AGAIN" && this.isRaceAgainDisabled()) return;
    this.fileMenuSelect.emit(action);
    this.closeAll();
  }

  /** Help → Keyboard Shortcuts. */
  openShortcuts(): void {
    this.closeAll();
    this.shortcuts.open();
  }

  onMenuSelect(action: string) {
    this.menuSelect.emit(action);
    this.closeAll();
  }

  onTrackPowerSelect(action: string) {
    if (!this.hasMainRelay()) return;
    this.trackPowerMainSelect.emit(action === "MAIN_ON");
    this.closeAll();
  }

  onLanePowerSelect(laneIndex: number, on: boolean) {
    if (!this.hasPerLaneRelays()) return;
    this.trackPowerLaneSelect.emit({ lane: laneIndex, on });
    this.closeAll();
  }

  onLaneMenuSelect(laneIndex: number) {
    this.laneMenuSelect.emit(laneIndex);
    this.closeAll();
  }

  onWindowsMenuSelect(action: string, windowTitle?: string) {
    if (windowTitle) {
      this.windowTitleSelect.emit(windowTitle);
    }
    this.windowsMenuSelect.emit(action);
    this.closeAll();
  }

  onDriverViewMenuSelect(driverId: string) {
    this.driverViewMenuSelect.emit(driverId);
    this.closeAll();
  }

  onLayoutMenuSelect(layoutId: string, windowTitle?: string) {
    if (windowTitle) {
      this.windowTitleSelect.emit(windowTitle);
    }
    this.layoutMenuSelect.emit(layoutId);
    this.windowsMenuSelect.emit(`LAYOUT:${layoutId}`);
    this.closeAll();
  }

  onThemeMenuSelect(themeId: string, windowTitle?: string) {
    if (windowTitle) {
      this.windowTitleSelect.emit(windowTitle);
    }
    this.themeMenuSelect.emit(themeId);
    this.windowsMenuSelect.emit(`THEME:${themeId}`);
    this.closeAll();
  }

  onManageSelect(action: string) {
    this.manageMenuSelect.emit(action);
    this.closeAll();
  }

  onOptionsSelect(action: string) {
    this.optionsMenuSelect.emit(action);
    this.closeAll();
  }

  onLanguageSelected() {
    this.languageSelected.emit();
    this.closeAll();
  }

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const isInsideMenu =
      target &&
      typeof target.closest === "function" &&
      (target.closest(".menu-wrapper") || target.closest(".teammate-select"));
    if (!isInsideMenu) {
      this.closeAll();
    }
  }

  private closeOthers(active: string) {
    if (active !== "file") this.isFileMenuOpen = false;
    if (active !== "menu") {
      this.isMenuOpen = false;
      this.isTrackPowerMenuOpen = false;
    }
    if (active !== "manage") this.isManageMenuOpen = false;
    if (active !== "windows") {
      this.isWindowsMenuOpen = false;
      this.isDriversStationOpen = false;
      this.isDriversViewOpen = false;
    }
    if (active !== "options") this.isOptionsMenuOpen = false;
    if (active !== "help") this.isHelpMenuOpen = false;
  }

  private helpLinkService = inject(HelpLinkService, { optional: true });

  onBrandingClick() {
    this.closeAll();
    this.helpLinkService?.openHelp("");
  }

  onBrandingKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.onBrandingClick();
    }
  }

  private closeAll() {
    this.isFileMenuOpen = false;
    this.isMenuOpen = false;
    this.isManageMenuOpen = false;
    this.isDriversStationOpen = false;
    this.isDriversViewOpen = false;
    this.isWindowsMenuOpen = false;
    this.isOptionsMenuOpen = false;
    this.isHelpMenuOpen = false;
    this.isTrackPowerMenuOpen = false;
  }
}
