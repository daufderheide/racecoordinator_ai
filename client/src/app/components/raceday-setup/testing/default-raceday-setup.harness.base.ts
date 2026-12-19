export abstract class DefaultRacedaySetupHarnessBase {
  static readonly hostSelector = "app-default-raceday-setup";

  static readonly selectors = {
    /** Steps page: tiles to add (pool) and the drivers on the lanes. */
    poolDriver: "#rdl-driver-pool .rdl-drv",
    laneDriver: "#rdl-racing-list .rdl-lane:not(.empty)",
    /** Either of the two. */
    driverItem:
      "#rdl-driver-pool .rdl-drv, #rdl-racing-list .rdl-lane:not(.empty)",
    driverName: ".rdl-name",
    menuDropdown: ".setup-menu-dropdown, .menu-dropdown",
    menuDropdownItem: ".setup-menu-dropdown-item, .menu-dropdown-item",
    removeAllBtn: "#rdl-remove-all",
    addAllBtn: "#rdl-add-all",
    randomizeBtn: "#rdl-shuffle",
    sortByRankingBtn: "#rdl-sort-elo",
    viewRosterBtn: "#rdl-roster",
    startBtn: "#start-race-btn",
    raceCard: ".rdl-fmt",
    dropdownTrigger:
      "app-custom-select[aria-labelledby='rdl-race-select-label'] .custom-select-trigger",
    optionsMenu: '[data-testid="setup-menu-settings"]',
    fileMenu: '[data-testid="setup-menu-home"]',
    configMenu: '[data-testid="setup-menu-racers"]',
    helpMenu: '[data-testid="setup-menu-help"]',
    driverActionBarBtn: ".header-actions .action-btn",
    seasonSelect:
      "app-custom-select[aria-labelledby='rdl-season-select-label']",
  };

  abstract clickRemoveAll(): Promise<void>;
  abstract clickAddAll(): Promise<void>;
  abstract clickRandomize(): Promise<void>;
  abstract clickOpenRoster(): Promise<void>;
  abstract isStartEnabled(): Promise<boolean>;
  abstract clickStart(): Promise<void>;

  abstract getUnselectedDriverCount(): Promise<number>;
  abstract getSelectedDriverCount(): Promise<number>;
  abstract getUnselectedDriverName(index: number): Promise<string>;
  abstract doubleClickUnselectedDriver(index: number): Promise<void>;
  abstract clickUnselectedDriver(index: number): Promise<void>;
  abstract clickSelectedDriver(index: number): Promise<void>;
  abstract getRaceCardCount(): Promise<number>;
  abstract clickRaceDropdown(): Promise<void>;
  abstract selectSeason(name: string): Promise<void>;
  abstract openOptionsMenu(): Promise<void>;
  abstract clickOptionsMenuOptionByText(text: string): Promise<void>;
  abstract openLocalizationSubMenu(): Promise<void>;
  abstract openAutomaticUpdatesSubMenu(): Promise<void>;
  abstract openFileMenu(): Promise<void>;
  abstract openConfigMenu(): Promise<void>;
  abstract openHelpMenu(): Promise<void>;
  abstract isMenuDropdownVisible(menuClass: string): Promise<boolean>;
}
