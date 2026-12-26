import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  NgZone,
  OnDestroy,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs";
import { LanguageSelectorComponent } from "@app/components/shared/language-selector/language-selector.component";
import { PreviewBadgeComponent } from "@app/components/shared/preview-badge/preview-badge.component";
import { UpdateSelectorComponent } from "@app/components/shared/update-selector/update-selector.component";
import { DataService } from "@app/data.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { BugReportService } from "@app/services/bug-report.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { KeyboardShortcutsService } from "@app/services/keyboard-shortcuts.service";
import { LoggerService } from "@app/services/logger.service";
import { SettingsService } from "@app/services/settings.service";

import {
  MainMenuAction,
  mainMenuPlace,
  MainMenuService,
} from "./main-menu.service";

/** The five top menus. */
export type MainMenuId =
  | "home"
  | "racers"
  | "setup"
  | "customize"
  | "settings"
  | "help";

interface MainMenuItem {
  id: MainMenuId;
  label: string;
  tooltip: string;
}

/**
 * The main menu bar (Home, Race Setup, Customization, Settings, Help) and the
 * RaceCoordinator 2 logo. It sits in the title row of every page.
 */
@Component({
  standalone: true,
  selector: "app-main-menu",
  templateUrl: "./main-menu.component.html",
  styleUrls: ["./main-menu.component.css"],
  imports: [
    TranslatePipe,
    LanguageSelectorComponent,
    UpdateSelectorComponent,
    PreviewBadgeComponent,
  ],
})
export class MainMenuComponent implements AfterViewInit, OnDestroy {
  private readonly menu = inject(MainMenuService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly elementRef = inject(ElementRef);
  private readonly ngZone = inject(NgZone);
  private readonly settingsService = inject(SettingsService);
  private readonly dataService = inject(DataService);
  private readonly logger = inject(LoggerService);
  private readonly helpLinkService = inject(HelpLinkService);
  private readonly bugReportService = inject(BugReportService, {
    optional: true,
  });
  private readonly router = inject(Router);
  private readonly shortcuts = inject(KeyboardShortcutsService);

  /** The URL of the page this menu sits on. */
  private readonly url = signal(this.router.url);
  /** The top menu and entry of the current page ("you are here"). */
  readonly place = computed(() => mainMenuPlace(this.url()));

  readonly menuItems: MainMenuItem[] = [
    { id: "home", label: "MENU_HOME", tooltip: "MENU_TOOLTIP_HOME" },
    {
      id: "setup",
      label: "MENU_RACE_SETUP",
      tooltip: "MENU_TOOLTIP_RACE_SETUP",
    },
    {
      id: "racers",
      label: "MENU_DRIVERS_CARS",
      tooltip: "MENU_TOOLTIP_DRIVERS_CARS",
    },
    {
      id: "customize",
      label: "MENU_CUSTOMIZATION",
      tooltip: "MENU_TOOLTIP_CUSTOMIZATION",
    },
    {
      id: "settings",
      label: "MENU_SETTINGS",
      tooltip: "MENU_TOOLTIP_SETTINGS",
    },
    { id: "help", label: "MENU_HELP", tooltip: "MENU_TOOLTIP_HELP" },
  ];

  readonly clientLogLevels = ["DEBUG", "INFO", "WARN", "ERROR"];
  readonly serverLogLevels = ["TRACE", "DEBUG", "INFO", "WARN", "ERROR"];
  readonly quitShortcut =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "")
      ? "Cmd+Q"
      : "Ctrl+Q";

  /**
   * Narrow windows: the logo hides first, so the menu never runs into the
   * page's buttons. A long title shrinks its font size after that so it fits
   * without truncating.
   */
  readonly compact = signal(false);
  private logoSpace = 0;
  private resizeObserver: ResizeObserver | null = null;
  private titleObserver: MutationObserver | null = null;
  private rafId: number | null = null;
  private destroyed = false;

  openMenu: MainMenuId | null = null;
  private hoverOpenedMenu: MainMenuId | null = null;
  isLogDropdownOpen = false;
  isClientLogOpen = false;
  isServerLogOpen = false;
  currentClientLogLevel = "INFO";
  currentServerLogLevel = "INFO";

  constructor() {
    if (typeof document !== "undefined") {
      const onClick = (e: MouseEvent): void => this.onDocumentClick(e);
      document.addEventListener("click", onClick, true);
      inject(DestroyRef).onDestroy(() =>
        document.removeEventListener("click", onClick, true),
      );
    }
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((e) => this.url.set((e as NavigationEnd).urlAfterRedirects));
    const settings = this.settingsService.getSettings();
    this.currentClientLogLevel = settings?.clientLogLevel || "INFO";
    this.currentServerLogLevel = settings?.serverLogLevel || "INFO";
  }

  ngAfterViewInit(): void {
    const host = this.elementRef.nativeElement as HTMLElement;
    const row = host.parentElement;
    if (!row) return;
    this.fit();
    const title = this.titleElement();
    this.ngZone.runOutsideAngular(() => {
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => this.scheduleFit());
        this.resizeObserver.observe(row);
        host
          .querySelectorAll(".setup-menu-item")
          .forEach((el) => this.resizeObserver!.observe(el));
        if (title) {
          this.resizeObserver.observe(title);
        }
      }
      if (title && typeof MutationObserver !== "undefined") {
        this.titleObserver = new MutationObserver(() => this.scheduleFit());
        this.titleObserver.observe(title, {
          characterData: true,
          childList: true,
          subtree: true,
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.rafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.titleObserver?.disconnect();
    this.titleObserver = null;
  }

  private scheduleFit(): void {
    if (this.destroyed) return;
    if (typeof requestAnimationFrame === "undefined") {
      this.fit();
      return;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      if (!this.destroyed) {
        this.fit();
      }
    });
  }

  /** The page title next to this menu (it gives way after the logo). */
  private titleElement(): HTMLElement | null {
    const row = (this.elementRef.nativeElement as HTMLElement).parentElement;
    return (row?.querySelector(".title-main") ??
      row?.querySelector(".page-title")) as HTMLElement | null;
  }

  /** Hides the logo when the row is too narrow, and shrinks the title font size if needed. */
  fit(): void {
    const host = this.elementRef.nativeElement as HTMLElement;
    const title = this.titleElement();
    const nav = host.querySelector(".setup-menu-bar") as HTMLElement | null;
    if (!title || !nav) return;

    title.style.removeProperty("font-size");
    const naturalTitleCut =
      title.clientWidth > 0 && title.scrollWidth > title.clientWidth + 1;

    if (!this.compact()) {
      const logo = host.querySelector(".rc2-branding") as HTMLElement | null;
      const navOverflow =
        nav.clientWidth > 0 && nav.scrollWidth > nav.clientWidth + 1;
      if (naturalTitleCut || navOverflow) {
        this.logoSpace = (logo?.offsetWidth ?? 0) + 32;
        this.compact.set(true);
        this.fitTitleFontSize(title);
      }
      return;
    }

    const items = host.querySelectorAll(".setup-menu-item-wrapper");
    const last = items[items.length - 1] as HTMLElement | undefined;
    const used = last ? last.offsetLeft + last.offsetWidth : 0;
    const spare = nav.clientWidth - used;
    if (!naturalTitleCut && spare >= this.logoSpace) {
      this.compact.set(false);
      return;
    }
    if (naturalTitleCut) {
      this.fitTitleFontSize(title);
    }
  }

  private fitTitleFontSize(title: HTMLElement): void {
    if (title.clientWidth <= 0 || title.scrollWidth <= title.clientWidth + 1) {
      return;
    }
    const basePx = parseFloat(getComputedStyle(title).fontSize);
    if (!Number.isFinite(basePx) || basePx <= 0) return;

    const minPx = 16;
    let nextPx = Math.max(
      minPx,
      Math.floor((basePx * title.clientWidth) / title.scrollWidth),
    );
    title.style.fontSize = `${nextPx}px`;
    while (title.scrollWidth > title.clientWidth + 1 && nextPx > minPx) {
      nextPx -= 1;
      title.style.fontSize = `${nextPx}px`;
    }
  }

  /** True for the top menu that holds the current page. */
  isCurrentMenu(id: MainMenuId): boolean {
    return this.place()?.menu === id;
  }

  /** True for the menu entry of the current page. */
  isCurrent(action: MainMenuAction): boolean {
    return this.place()?.action === action;
  }

  isOpen(id: MainMenuId): boolean {
    return this.openMenu === id;
  }

  toggleMenu(id: MainMenuId, event: Event): void {
    event.stopPropagation();
    // Hovering onto another top menu already opened it; clicking right after
    // landing should keep it open rather than immediately toggling it shut.
    if (this.hoverOpenedMenu === id && this.openMenu === id) {
      this.hoverOpenedMenu = null;
      return;
    }
    const wasOpen = this.openMenu === id;
    this.closeAll();
    if (!wasOpen) this.openMenu = id;
    this.cdr.detectChanges();
  }

  /** Moving over another top menu while one is open switches to it. */
  onMenuItemHover(id: MainMenuId): void {
    if (this.openMenu === null || this.openMenu === id) return;
    this.closeAll();
    this.openMenu = id;
    this.hoverOpenedMenu = id;
    this.cdr.detectChanges();
  }

  closeAll(): void {
    this.openMenu = null;
    this.hoverOpenedMenu = null;
    this.isLogDropdownOpen = false;
    this.isClientLogOpen = false;
    this.isServerLogOpen = false;
  }

  run(action: MainMenuAction): void {
    this.closeAll();
    this.cdr.detectChanges();
    if (action === "help-center") {
      this.helpLinkService.openHelp("");
      return;
    }
    if (action === "report-bug") {
      this.bugReportService?.open();
      return;
    }
    if (action === "keyboard-shortcuts") {
      this.shortcuts.open();
      return;
    }
    this.menu.run(action);
  }

  onBrandingClick(): void {
    this.run("help-center");
  }

  onBrandingKeyDown(event: KeyboardEvent): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.onBrandingClick();
    }
  }

  onLanguageSelected(): void {
    this.closeAll();
  }

  onCheckForUpdates(): void {
    this.run("check-updates");
  }

  toggleLogDropdown(event: Event): void {
    event.stopPropagation();
    this.isLogDropdownOpen = !this.isLogDropdownOpen;
    if (!this.isLogDropdownOpen) {
      this.isClientLogOpen = false;
      this.isServerLogOpen = false;
    }
  }

  toggleClientLogDropdown(event: Event): void {
    event.stopPropagation();
    this.isClientLogOpen = !this.isClientLogOpen;
    if (this.isClientLogOpen) this.isServerLogOpen = false;
  }

  toggleServerLogDropdown(event: Event): void {
    event.stopPropagation();
    this.isServerLogOpen = !this.isServerLogOpen;
    if (this.isServerLogOpen) this.isClientLogOpen = false;
  }

  setClientLogLevel(level: string): void {
    const settings = this.settingsService.getSettings();
    settings.clientLogLevel = level;
    this.settingsService.saveSettings(settings);
    this.currentClientLogLevel = level;
    this.logger.setLevel(level as any);
    this.closeAll();
  }

  setServerLogLevel(level: string): void {
    const settings = this.settingsService.getSettings();
    settings.serverLogLevel = level;
    this.settingsService.saveSettings(settings);
    this.currentServerLogLevel = level;
    this.dataService.setServerLogLevel(level).subscribe({
      next: () => this.logger.info(`Server log level set to ${level}`),
      error: (err: any) =>
        this.logger.error("Failed to set server log level", err),
    });
    this.closeAll();
  }

  /**
   * The menu without a mouse: Tab to a menu, Enter / Space / ↓ opens it,
   * ↑ ↓ move, ← → go to the next menu, Esc closes and Tab leaves it.
   * Handled keys stop here, so the page doesn't also act on them.
   */
  @HostListener("keydown", ["$event"])
  onMenuKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const topEl = target.closest(".setup-menu-item") as HTMLElement | null;
    const inDropdown = !!target.closest(".setup-menu-dropdown");
    if (!topEl && !inDropdown) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const tops = this.topItems();
    const current = topEl
      ? tops.indexOf(topEl)
      : this.menuItems.findIndex((m) => m.id === this.openMenu);
    const id = this.menuItems[current]?.id;
    if (!id) return;
    let handled = true;

    switch (event.key) {
      case "Enter":
      case " ":
        if (topEl) this.openWithKeyboard(id, "first");
        else target.click();
        break;
      case "ArrowDown":
        if (topEl) this.openWithKeyboard(id, "first");
        else this.moveInDropdown(target, 1);
        break;
      case "ArrowUp":
        if (topEl) this.openWithKeyboard(id, "last");
        else this.moveInDropdown(target, -1);
        break;
      case "ArrowRight":
      case "ArrowLeft": {
        const step = event.key === "ArrowRight" ? 1 : -1;
        const next = (current + step + tops.length) % tops.length;
        const wasOpen = this.openMenu !== null;
        this.closeAll();
        this.cdr.detectChanges();
        tops[next]?.focus();
        if (wasOpen) this.openWithKeyboard(this.menuItems[next].id, "first");
        break;
      }
      case "Escape":
        this.closeAll();
        this.cdr.detectChanges();
        tops[current]?.focus();
        break;
      case "Tab":
        this.closeAll();
        this.cdr.detectChanges();
        handled = false;
        break;
      default:
        handled = false;
    }
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  private topItems(): HTMLElement[] {
    const host = this.elementRef.nativeElement as HTMLElement;
    return Array.from(host.querySelectorAll<HTMLElement>(".setup-menu-item"));
  }

  /** The entries of the open dropdown that can be chosen, top to bottom. */
  private dropdownItems(): HTMLElement[] {
    const host = this.elementRef.nativeElement as HTMLElement;
    return Array.from(
      host.querySelectorAll<HTMLElement>(
        ".setup-menu-dropdown .setup-menu-dropdown-item",
      ),
    ).filter((el) => !el.classList.contains("disabled") && el.offsetParent);
  }

  private focusItem(el: HTMLElement | undefined): void {
    if (!el) return;
    el.tabIndex = -1;
    el.focus();
  }

  private openWithKeyboard(id: MainMenuId, at: "first" | "last"): void {
    if (this.openMenu !== id) {
      this.closeAll();
      this.openMenu = id;
      this.cdr.detectChanges();
    }
    const items = this.dropdownItems();
    this.focusItem(at === "first" ? items[0] : items[items.length - 1]);
  }

  private moveInDropdown(from: HTMLElement, step: number): void {
    const items = this.dropdownItems();
    if (!items.length) return;
    const own = from.closest(".setup-menu-dropdown-item") as HTMLElement;
    const at = items.indexOf(own);
    const next = at < 0 ? (step > 0 ? 0 : items.length - 1) : at + step;
    this.focusItem(items[(next + items.length) % items.length]);
  }

  /**
   * Any click outside the menu closes it. Listened for in the capture phase,
   * so it still works when the clicked control stops the click from bubbling
   * (e.g. the race picker on Race Day Setup).
   */
  onDocumentClick(event: MouseEvent): void {
    if (this.openMenu === null) return;
    if (this.elementRef.nativeElement.contains(event.target as Node)) return;
    this.closeAll();
    this.cdr.detectChanges();
  }

  @HostListener("document:keydown.escape")
  onEscape(): void {
    if (this.openMenu === null) return;
    this.closeAll();
    this.cdr.detectChanges();
  }
}
