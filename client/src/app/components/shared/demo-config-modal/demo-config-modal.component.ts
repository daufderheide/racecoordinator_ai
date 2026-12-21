import { Component, effect, input, OnInit, output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DataService } from "@app/data.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { IDemoConfig } from "@app/proto/antigravity";

/** One number field of the dialog: its uiConfig key, label and step (seconds fields use 0.5). */
interface DemoConfigField {
  key: string;
  labelKey: string;
  step?: string;
}

@Component({
  standalone: true,
  selector: "app-demo-config-modal",
  template: `
    @if (visible()) {
      <div class="rc-dialog-backdrop modal-overlay">
        <div
          class="rc-dialog rc-dialog-wide demo-config-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-config-title"
        >
          <div class="rc-dialog-header">
            <span class="rc-dialog-icon" aria-hidden="true">
              <span class="material-icons">smart_toy</span>
            </span>
            <div class="rc-dialog-titles">
              <h2 class="rc-dialog-title" id="demo-config-title">
                {{ "RDS_DEMO_CONFIG_TITLE" | translate }}
              </h2>
              <p class="rc-dialog-subtitle">
                {{ "RDS_DEMO_CONFIG_SUBTITLE" | translate }}
              </p>
            </div>
            <button
              type="button"
              class="rc-dialog-close close-btn"
              [attr.aria-label]="'COMMON_CLOSE' | translate"
              (click)="onCancel()"
            >
              <span class="material-icons">close</span>
            </button>
          </div>
          <div class="rc-dialog-body">
            @for (group of fieldGroups; track group.titleKey) {
              <h3 class="rc-dialog-section">
                {{ group.titleKey | translate }}
              </h3>
              <div class="rc-dialog-grid config-grid">
                @for (field of group.fields; track field.key) {
                  <div class="rc-dialog-field config-group">
                    <label
                      class="rc-dialog-label"
                      [for]="'demo-cfg-' + field.key"
                      >{{ field.labelKey | translate }}</label
                    >
                    <input
                      class="rc-dialog-input"
                      type="number"
                      [id]="'demo-cfg-' + field.key"
                      [attr.step]="field.step ?? null"
                      [(ngModel)]="uiConfig[field.key]"
                    />
                  </div>
                }
              </div>
            }
          </div>
          <div class="rc-dialog-footer">
            <button
              type="button"
              class="rc-dialog-btn danger modal-btn reset"
              (click)="onReset()"
            >
              {{ "RDS_DEMO_BTN_RESET_DEFAULTS" | translate }}
            </button>
            <div class="rc-dialog-spacer"></div>
            <button
              type="button"
              class="rc-dialog-btn modal-btn cancel"
              (click)="onCancel()"
            >
              {{ "RDS_BTN_CANCEL" | translate }}
            </button>
            <button
              type="button"
              class="rc-dialog-btn primary modal-btn confirm"
              (click)="onConfirm()"
            >
              @if (startMode()) {
                <span class="material-icons" aria-hidden="true"
                  >play_arrow</span
                >
                {{ "RDS_DEMO_BTN_START" | translate }}
              } @else {
                {{ "GEN_OK" | translate }}
              }
            </button>
          </div>
        </div>
      </div>
    }
  `,
  imports: [FormsModule, TranslatePipe],
})
export class DemoConfigModalComponent implements OnInit {
  /** The 11 fields under the sub-headings Laps, Pit stops and Reactions. */
  readonly fieldGroups: { titleKey: string; fields: DemoConfigField[] }[] = [
    {
      titleKey: "RDS_DEMO_GROUP_LAPS",
      fields: [
        { key: "minLapTime", labelKey: "RDS_DEMO_MIN_LAP_TIME", step: "0.5" },
        { key: "maxLapTime", labelKey: "RDS_DEMO_MAX_LAP_TIME", step: "0.5" },
        { key: "numSegments", labelKey: "RDS_DEMO_NUM_SEGMENTS" },
      ],
    },
    {
      titleKey: "RDS_DEMO_GROUP_PITS",
      fields: [
        {
          key: "minLapsBetweenPits",
          labelKey: "RDS_DEMO_MIN_LAPS_BETWEEN_PITS",
        },
        {
          key: "maxLapsBetweenPits",
          labelKey: "RDS_DEMO_MAX_LAPS_BETWEEN_PITS",
        },
        {
          key: "minRefuelTime",
          labelKey: "RDS_DEMO_MIN_REFUEL_TIME",
          step: "0.5",
        },
        {
          key: "maxRefuelTime",
          labelKey: "RDS_DEMO_MAX_REFUEL_TIME",
          step: "0.5",
        },
        {
          key: "minPitEntryOffset",
          labelKey: "RDS_DEMO_MIN_PIT_ENTRY_OFFSET",
          step: "0.5",
        },
        {
          key: "maxPitEntryOffset",
          labelKey: "RDS_DEMO_MAX_PIT_ENTRY_OFFSET",
          step: "0.5",
        },
      ],
    },
    {
      titleKey: "RDS_DEMO_GROUP_REACTIONS",
      fields: [
        {
          key: "minReactionTime",
          labelKey: "RDS_DEMO_MIN_REACTION_TIME",
          step: "0.5",
        },
        {
          key: "maxReactionTime",
          labelKey: "RDS_DEMO_MAX_REACTION_TIME",
          step: "0.5",
        },
      ],
    },
  ];

  visible = input(false);
  initialConfig = input<IDemoConfig | undefined>();
  /** Opened by the Demo Race button: the OK button starts the demo. */
  startMode = input(false);

  cancel = output<void>();
  confirm = output<IDemoConfig>();

  config: IDemoConfig = {};
  uiConfig: any = {};

  constructor(private dataService: DataService) {
    effect(() => {
      if (this.visible()) {
        this.resetToInitial();
      }
    });
  }

  ngOnInit() {
    this.resetToInitial();
  }

  resetToInitial() {
    const initial = this.initialConfig();
    this.loadConfig(
      initial || this.dataService?.getDefaultDemoConfig?.() || {},
    );
  }

  loadConfig(config: IDemoConfig) {
    this.config = { ...config };
    this.uiConfig = {
      minLapTime: (config.minLapTimeMs || 0) / 1000,
      maxLapTime: (config.maxLapTimeMs || 0) / 1000,
      minRefuelTime: (config.minRefuelTimeMs || 0) / 1000,
      maxRefuelTime: (config.maxRefuelTimeMs || 0) / 1000,
      numSegments: config.numSegments,
      minLapsBetweenPits: config.minLapsBetweenPits,
      maxLapsBetweenPits: config.maxLapsBetweenPits,
      minReactionTime: (config.minReactionTimeMs || 0) / 1000,
      maxReactionTime: (config.maxReactionTimeMs || 0) / 1000,
      minPitEntryOffset: (config.minPitEntryOffsetMs || 0) / 1000,
      maxPitEntryOffset: (config.maxPitEntryOffsetMs || 0) / 1000,
    };
  }

  onReset() {
    this.loadConfig(this.dataService?.getDefaultDemoConfig?.() || {});
  }

  onCancel() {
    this.cancel.emit();
  }

  onConfirm() {
    this.config.minLapTimeMs = Math.round(
      (this.uiConfig.minLapTime || 0) * 1000,
    );
    this.config.maxLapTimeMs = Math.round(
      (this.uiConfig.maxLapTime || 0) * 1000,
    );
    this.config.minRefuelTimeMs = Math.round(
      (this.uiConfig.minRefuelTime || 0) * 1000,
    );
    this.config.maxRefuelTimeMs = Math.round(
      (this.uiConfig.maxRefuelTime || 0) * 1000,
    );
    this.config.numSegments = this.uiConfig.numSegments;
    this.config.minLapsBetweenPits = this.uiConfig.minLapsBetweenPits;
    this.config.maxLapsBetweenPits = this.uiConfig.maxLapsBetweenPits;
    this.config.minReactionTimeMs = Math.round(
      (this.uiConfig.minReactionTime || 0) * 1000,
    );
    this.config.maxReactionTimeMs = Math.round(
      (this.uiConfig.maxReactionTime || 0) * 1000,
    );
    this.config.minPitEntryOffsetMs = Math.round(
      (this.uiConfig.minPitEntryOffset || 0) * 1000,
    );
    this.config.maxPitEntryOffsetMs = Math.round(
      (this.uiConfig.maxPitEntryOffset || 0) * 1000,
    );

    this.confirm.emit(this.config);
  }
}
