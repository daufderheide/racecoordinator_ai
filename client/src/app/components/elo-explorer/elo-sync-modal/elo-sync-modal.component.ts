import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { EloCommunityCardComponent } from "@app/components/elo-explorer/elo-community-card/elo-community-card.component";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  EloSyncBundlePayload,
  EloSyncConfigUpdate,
  EloSyncStatus,
} from "@app/services/elo-explorer.service";

@Component({
  standalone: true,
  selector: "app-elo-sync-modal",
  templateUrl: "./elo-sync-modal.component.html",
  styleUrls: ["./elo-sync-modal.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    LocalDatePipe,
    EloCommunityCardComponent,
  ],
})
export class EloSyncModalComponent {
  visible = input<boolean>(false);
  status = input<EloSyncStatus | null>(null);
  canEdit = input<boolean>(false);
  isBusy = input<boolean>(false);
  feedbackMessage = input<string | null>(null);
  feedbackIsError = input<boolean>(false);

  cancelModal = output<void>();
  saveConfig = output<EloSyncConfigUpdate>();
  syncNow = output<boolean>();
  exportBundle = output<boolean>();
  importBundle = output<EloSyncBundlePayload>();
  relayBundle = output<EloSyncBundlePayload>();

  enabled = signal<boolean>(false);
  cloudEnabled = signal<boolean>(false);
  hubUrl = signal<string>("");
  clubId = signal<string>("default-club");
  trackId = signal<string>("");
  trackName = signal<string>("");
  trackKey = signal<string>("");
  autoSync = signal<boolean>(true);
  exportAllLocal = signal<boolean>(false);
  pushAllOnSync = signal<boolean>(false);
  showTrackKey = signal<boolean>(false);
  parseError = signal<string | null>(null);

  isDirty = computed<boolean>(() => {
    const st = this.status();
    if (!st) {
      return false;
    }
    const normalizedClub = (this.clubId() || "").trim() || "default-club";
    const savedClub = (st.club_id || "").trim() || "default-club";
    return (
      this.enabled() !== Boolean(st.enabled) ||
      this.cloudEnabled() !== Boolean(st.cloud_enabled) ||
      (this.hubUrl() || "").trim() !== (st.hub_url || "").trim() ||
      normalizedClub !== savedClub ||
      (this.trackName() || "").trim() !== (st.track_name || "").trim() ||
      this.autoSync() !== (st.auto_sync !== false) ||
      (this.trackKey() || "").trim().length > 0
    );
  });

  isUsbReady = computed<boolean>(() => {
    const st = this.status();
    return Boolean(
      this.canEdit() &&
      !this.isBusy() &&
      !this.isDirty() &&
      st?.enabled &&
      (st.club_id || "").trim(),
    );
  });

  isCloudReady = computed<boolean>(() => {
    const st = this.status();
    return Boolean(
      this.isUsbReady() && st?.cloud_enabled && (st.hub_url || "").trim(),
    );
  });

  constructor() {
    effect(
      () => {
        if (!this.visible()) {
          return;
        }
        const st = this.status();
        if (!st) {
          return;
        }
        this.enabled.set(Boolean(st.enabled));
        this.cloudEnabled.set(Boolean(st.cloud_enabled));
        this.hubUrl.set(st.hub_url || "");
        this.clubId.set(st.club_id || "default-club");
        this.trackId.set(st.track_id || "");
        this.trackName.set(st.track_name || "");
        this.trackKey.set("");
        this.autoSync.set(st.auto_sync !== false);
        this.parseError.set(null);
      },
      { allowSignalWrites: true },
    );
  }

  onSaveConfig(): void {
    const payload: EloSyncConfigUpdate = {
      enabled: this.enabled(),
      cloud_enabled: this.cloudEnabled(),
      hub_url: (this.hubUrl() || "").trim(),
      club_id: (this.clubId() || "").trim() || "default-club",
      track_id: (this.trackId() || "").trim() || undefined,
      track_name: (this.trackName() || "").trim(),
      auto_sync: this.autoSync(),
    };
    const key = (this.trackKey() || "").trim();
    if (key) {
      payload.track_key = key;
    }
    this.saveConfig.emit(payload);
  }

  onBundleFileSelected(event: Event, mode: "import" | "relay"): void {
    this.parseError.set(null);
    const inputEl = event.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(
          String(reader.result || ""),
        ) as EloSyncBundlePayload;
        if (!parsed || !Array.isArray(parsed.races)) {
          this.parseError.set("ELO_SYNC_INVALID_BUNDLE");
          return;
        }
        if (mode === "relay") {
          this.relayBundle.emit(parsed);
        } else {
          this.importBundle.emit(parsed);
        }
      } catch {
        this.parseError.set("ELO_SYNC_INVALID_BUNDLE");
      } finally {
        if (inputEl) {
          inputEl.value = "";
        }
      }
    };
    reader.readAsText(file);
  }
}
