import { CommonModule } from "@angular/common";
import { Component, effect, input, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { EloSettingsPayload } from "@app/services/elo-explorer.service";

export interface EloRulesDraft {
  k_factor: number;
  start_rating: number;
  provisional_races: number;
  provisional_multiplier: number;
  teams_mode: "team" | "share" | "skip";
  groups_mode: "group" | "overall";
}

@Component({
  standalone: true,
  selector: "app-elo-rules-modal",
  templateUrl: "./elo-rules-modal.component.html",
  styleUrls: ["./elo-rules-modal.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class EloRulesModalComponent {
  visible = input<boolean>(false);
  settings = input<EloSettingsPayload | null>(null);
  canSaveDefaults = input<boolean>(false);
  isSubmitting = input<boolean>(false);

  cancelModal = output<void>();
  applyPreview = output<EloRulesDraft>();
  saveDefaults = output<EloRulesDraft>();

  kFactor = signal<number>(32);
  startRating = signal<number>(1500);
  provisionalRaces = signal<number>(5);
  provisionalMultiplier = signal<number>(2);
  teamsMode = signal<"team" | "share" | "skip">("team");
  groupsMode = signal<"group" | "overall">("group");

  constructor() {
    effect(
      () => {
        if (this.visible()) {
          const s = this.settings();
          this.kFactor.set(s?.k_factor ?? 32);
          this.startRating.set(s?.start_rating ?? 1500);
          this.provisionalRaces.set(s?.provisional_races ?? 5);
          this.provisionalMultiplier.set(s?.provisional_multiplier ?? 2);
          this.teamsMode.set(s?.teams_mode ?? "team");
          this.groupsMode.set(s?.groups_mode ?? "group");
        }
      },
      { allowSignalWrites: true },
    );
  }

  restoreFactoryDefaults(): void {
    this.kFactor.set(32);
    this.startRating.set(1500);
    this.provisionalRaces.set(5);
    this.provisionalMultiplier.set(2);
    this.teamsMode.set("team");
    this.groupsMode.set("group");
  }

  onPreview(): void {
    this.applyPreview.emit(this.buildDraft());
  }

  onSave(): void {
    if (!this.canSaveDefaults() || this.isSubmitting()) return;
    this.saveDefaults.emit(this.buildDraft());
  }

  private buildDraft(): EloRulesDraft {
    return {
      k_factor: Math.max(1, Number(this.kFactor()) || 32),
      start_rating: Math.max(100, Number(this.startRating()) || 1500),
      provisional_races: Math.max(
        0,
        Math.round(Number(this.provisionalRaces()) || 0),
      ),
      provisional_multiplier: Math.max(
        1,
        Number(this.provisionalMultiplier()) || 1,
      ),
      teams_mode: this.teamsMode(),
      groups_mode: this.groupsMode(),
    };
  }
}
