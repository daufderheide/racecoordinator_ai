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

  /** Opens the Demo Race Setup modal pre-populated with saved settings. */
  open(): void {
    this.config.set(this.settingsService.getSettings().demoConfig);
    this.isOpen.set(true);
  }

  /** Closes the modal without saving changes. */
  close(): void {
    this.isOpen.set(false);
  }

  /** Persists updated demo settings and closes the modal. */
  save(config: IDemoConfig): void {
    const settings = this.settingsService.getSettings();
    settings.demoConfig = config;
    this.settingsService.saveSettings(settings);
    this.config.set(config);
    this.isOpen.set(false);
  }
}
