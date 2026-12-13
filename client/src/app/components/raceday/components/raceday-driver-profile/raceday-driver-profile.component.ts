import { CommonModule } from "@angular/common";
import { Component, computed, inject, input } from "@angular/core";
import { DriverResultsLookupHelper } from "@app/components/raceday/utils/driver-results-lookup.helper";
import { TechFlagIconComponent } from "@app/components/shared/tech-flag-icon/tech-flag-icon.component";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { AvatarUrlPipe } from "@app/pipes/avatar-url.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import {
  TechFlag,
  techFlagsOf,
  techFlagTooltip,
} from "@app/utils/tech-flags.utils";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-driver-profile",
  templateUrl: "./raceday-driver-profile.component.html",
  styleUrls: ["./raceday-driver-profile.component.css"],
  imports: [CommonModule, TranslatePipe, AvatarUrlPipe, TechFlagIconComponent],
})
export class RacedayDriverProfileComponent {
  private readonly translationService = inject(TranslationService, {
    optional: true,
  });

  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  private cachedMockData: ReturnType<
    typeof DriverResultsLookupHelper.getEditorMockData
  > | null = null;

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  private ensureMockData() {
    if (!this.cachedMockData) {
      this.cachedMockData = DriverResultsLookupHelper.getEditorMockData();
    }
    return this.cachedMockData;
  }

  get activeDriver(): any {
    const p = this.parent();
    const participants = p?.participants || [];
    const heats = p?.heats || [];
    const driverId = DriverResultsLookupHelper.resolveDriverId(p);
    const resolved = DriverResultsLookupHelper.resolveDriverModel(
      participants,
      heats,
      driverId,
    );
    if (resolved) return resolved;
    if (p?.isUIEditorMode?.()) {
      return this.ensureMockData().participants[0]?.driver;
    }
    return undefined;
  }

  get overallRank(): number {
    const p = this.parent();
    const participants = p?.participants || [];
    const driverId = DriverResultsLookupHelper.resolveDriverId(p);
    const row = DriverResultsLookupHelper.resolveOverallRow(
      participants,
      p?.race,
      driverId,
    );
    if (row) return row.rank;
    if (p?.isUIEditorMode?.()) return 1;
    return 0;
  }

  get displayName(): string {
    const d = this.activeDriver;
    return d?.nickname || d?.name || "---";
  }

  get subName(): string | null {
    const d = this.activeDriver;
    if (d?.nickname && d?.name && d.nickname !== d.name) {
      return d.name;
    }
    return null;
  }

  get avatarUrl(): string | undefined {
    return this.activeDriver?.avatarUrl;
  }

  get techFlags(): TechFlag[] {
    const p = this.parent();
    const participants = p?.participants || [];
    const driverId = DriverResultsLookupHelper.resolveDriverId(p);
    const participant = DriverResultsLookupHelper.resolveParticipant(
      participants,
      driverId,
    );
    return techFlagsOf(participants, participant);
  }

  techFlagTooltip(flags: TechFlag[]): string {
    return techFlagTooltip(flags, (key, params) =>
      this.translationService
        ? this.translationService.translate(key, params)
        : key,
    );
  }
}
