import { ChangeDetectorRef, Component, inject, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { DataService } from "@app/data.service";
import { CustomUI } from "@app/models/custom-ui";
import { DEFAULT_CUSTOM_UI_ID } from "@app/models/race-media";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { CustomUiService } from "@app/services/custom-ui.service";

@Component({
  selector: "app-display-client",
  standalone: true,
  imports: [
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
  template: `
    <div class="display-client-container">
      <div class="display-card">
        <div class="card-header">
          <h2>{{ "DC_TITLE" | translate }}</h2>
        </div>
        <div class="card-content">
          <p>{{ "DC_DESCRIPTION" | translate }}</p>
          <div class="form-group">
            <label for="layoutSelect">{{
              "DC_LAYOUT_LABEL" | translate
            }}</label>
            <app-custom-select
              id="layoutSelect"
              [(ngModel)]="selectedLayoutId"
              class="rc-select"
            >
              <app-custom-option value="" [disabled]="true">
                {{ "DC_SELECT_LAYOUT" | translate }}
              </app-custom-option>
              @for (layout of layouts; track layout.entity_id) {
                <app-custom-option [value]="layout.entity_id">{{
                  layout.name
                }}</app-custom-option>
              }
            </app-custom-select>
          </div>
        </div>
        <div class="card-actions">
          <button
            id="launch-display-btn"
            class="rc-button primary"
            [disabled]="!selectedLayoutId"
            (click)="launchDisplay()"
          >
            {{ "DC_LAUNCH_BUTTON" | translate }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .display-client-container {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100vh;
        background-color: var(--background-color, #1e1e1e);
        color: var(--text-color, #ffffff);
        font-family: var(--font-family, sans-serif);
      }
      .display-card {
        width: 400px;
        padding: 2rem;
        background-color: var(--card-bg-color, #2a2a2a);
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
      }
      .card-header h2 {
        margin-top: 0;
        margin-bottom: 1rem;
        font-size: 1.5rem;
      }
      .card-content p {
        margin-bottom: 1.5rem;
        color: var(--text-muted, #b0b0b0);
      }
      .form-group {
        display: flex;
        flex-direction: column;
        margin-bottom: 2rem;
      }
      .form-group label {
        margin-bottom: 0.5rem;
        font-weight: 500;
      }
      .rc-select {
        padding: 0.75rem;
        border-radius: 4px;
        border: 1px solid var(--border-color, #444);
        background-color: var(--input-bg-color, #333);
        color: var(--text-color, #ffffff);
        font-size: 1rem;
      }
      .card-actions {
        display: flex;
        justify-content: flex-end;
      }
      .rc-button {
        padding: 0.75rem 1.5rem;
        border: none;
        border-radius: 4px;
        font-size: 1rem;
        cursor: pointer;
        transition: background-color 0.2s;
      }
      .rc-button.primary {
        background-color: var(--primary-color, #007bff);
        color: white;
      }
      .rc-button.primary:hover:not(:disabled) {
        background-color: var(--primary-color-hover, #0056b3);
      }
      .rc-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ],
})
export class DisplayClient implements OnInit {
  layouts: CustomUI[] = [];
  selectedLayoutId: string = "";
  private childWindowManager = inject(ChildWindowManagerService, {
    optional: true,
  });

  constructor(
    private customUiService: CustomUiService,
    private router: Router,
    private dataService?: DataService,
    private cdr?: ChangeDetectorRef,
  ) {
    if (!this.dataService) {
      this.dataService = inject(DataService, { optional: true }) ?? undefined;
    }
    if (!this.cdr) {
      this.cdr = inject(ChangeDetectorRef, { optional: true }) ?? undefined;
    }
  }

  async ngOnInit(): Promise<void> {
    if (
      typeof window !== "undefined" &&
      window.opener &&
      window.opener !== window
    ) {
      this.childWindowManager?.announceAsChildWindow(
        "DISPLAY_CLIENT",
        this.router?.url || "/display-client",
      );
    }
    await this.loadLayouts();
  }

  async loadLayouts(): Promise<void> {
    this.layouts = this.customUiService?.getCustomUIs?.() || [];
    if (this.layouts.length === 0 && this.customUiService?.initialize) {
      try {
        await this.customUiService.initialize();
        this.layouts = this.customUiService.getCustomUIs() || [];
      } catch {
        // ignore error and try fallback
      }
    }

    if (this.layouts.length === 0 && this.dataService) {
      try {
        const fetched = await firstValueFrom(this.dataService.getCustomUIs());
        if (fetched && fetched.length > 0) {
          this.layouts = fetched;
        }
      } catch {
        // ignore error
      }
    }

    const currentValid = this.layouts.some(
      (l) => l.entity_id === this.selectedLayoutId,
    );
    if (!currentValid && this.layouts.length > 0) {
      this.selectedLayoutId =
        this.layouts.find((l) => l.entity_id === DEFAULT_CUSTOM_UI_ID)
          ?.entity_id ||
        this.layouts.find((l) => l.is_default)?.entity_id ||
        this.layouts[0]?.entity_id ||
        "";
    }

    this.cdr?.markForCheck();
  }

  launchDisplay(): void {
    if (this.selectedLayoutId) {
      this.router.navigate(["/default-raceday"], {
        queryParams: { layoutId: this.selectedLayoutId },
      });
    }
  }
}
