import { inject, Injectable, signal } from "@angular/core";
import { IDemoConfig } from "@app/proto/antigravity";
import { SettingsService } from "@app/services/settings.service";

/**
 * Controls the global Demo Race Setup modal so it can open from any page
 * without navigating away, while keeping SettingsService in sync.
 */
@Injectable({ providedIn: "root" })
export class DemoConfigService {
  private readonly settingsService = inject(SettingsService);

  readonly isOpen = signal(false);
  readonly config = signal<IDemoConfig | undefined>(undefined);
  /** True when the modal was opened by the Demo Race button: OK reads "Start Demo". */
  readonly startMode = signal(false);
  private onStart?: () => void;

  /** Opens the Demo Race Setup modal pre-populated with saved settings. */
  open(): void {
    this.onStart = undefined;
    this.startMode.set(false);
    this.config.set(this.settingsService.getSettings().demoConfig);
    this.isOpen.set(true);
  }

  /**
   * Opens the modal before a demo race: the settings show first, and
   * `start` runs once they are saved. Cancel starts nothing.
   */
  openForStart(start: () => void): void {
    this.open();
    this.onStart = start;
    this.startMode.set(true);
  }

  /** Closes the modal without saving changes. */
  close(): void {
    this.onStart = undefined;
    this.startMode.set(false);
    this.isOpen.set(false);
  }

  /** Persists updated demo settings and closes the modal. */
  save(config: IDemoConfig): void {
    const settings = this.settingsService.getSettings();
    settings.demoConfig = config;
    this.settingsService.saveSettings(settings);
    this.config.set(config);
    const start = this.onStart;
    this.close();
    start?.();
  }
}
