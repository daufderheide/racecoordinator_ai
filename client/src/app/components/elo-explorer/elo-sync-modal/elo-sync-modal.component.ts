import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  EloExplorerService,
  EloSyncBundlePayload,
  EloSyncConfigUpdate,
  EloSyncStatus,
} from "@app/services/elo-explorer.service";

@Component({
  standalone: true,
  selector: "app-elo-sync-modal",
  templateUrl: "./elo-sync-modal.component.html",
  styleUrls: ["./elo-sync-modal.component.css"],
  imports: [CommonModule, FormsModule, TranslatePipe, LocalDatePipe],
})
export class EloSyncModalComponent {
  private readonly eloExplorerService = inject(EloExplorerService, {
    optional: true,
  });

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
  /** A "Same person?" answer, or Unlink (same: false) for a linked pair (#1328). */
  answerPerson = output<{ uidA: string; uidB: string; same: boolean }>();

  enabled = signal<boolean>(false);
  cloudEnabled = signal<boolean>(false);
  hubUrl = signal<string>("");
  clubId = signal<string>("");
  clubName = signal<string>("");
  trackId = signal<string>("");
  location = signal<string>("");
  trackKey = signal<string>("");
  savedKeySnapshot = signal<string>("");
  copiedKey = signal<boolean>(false);
  autoSync = signal<boolean>(true);
  /** Share every lap time with the club's website (#1328); off unless the club switches it on. */
  sendLapTimes = signal<boolean>(false);
  exportAllLocal = signal<boolean>(false);
  pushAllOnSync = signal<boolean>(false);
  showTrackKey = signal<boolean>(false);
  parseError = signal<string | null>(null);

  isFormValid = computed<boolean>(
    () => !this.enabled() || this.clubName().trim().length > 0,
  );

  isDirty = computed<boolean>(() => {
    const st = this.status();
    if (!st) {
      return false;
    }
    const typedKey = (this.trackKey() || "").trim();
    const keyChanged =
      typedKey.length > 0 && typedKey !== this.savedKeySnapshot();
    return (
      this.enabled() !== Boolean(st.enabled) ||
      this.cloudEnabled() !== Boolean(st.cloud_enabled) ||
      (this.hubUrl() || "").trim() !== (st.hub_url || "").trim() ||
      (this.clubName() || "").trim() !== (st.club_name || "").trim() ||
      (this.location() || "").trim() !== (st.location || "").trim() ||
      this.autoSync() !== (st.auto_sync !== false) ||
      this.sendLapTimes() !== Boolean(st.send_lap_times) ||
      keyChanged
    );
  });

  isUsbReady = computed<boolean>(() => {
    const st = this.status();
    return Boolean(
      this.canEdit() &&
      !this.isBusy() &&
      !this.isDirty() &&
      st?.enabled &&
      (st.club_name || st.club_id || "").trim(),
    );
  });

  isCloudReady = computed<boolean>(() => {
    const st = this.status();
    const hasHub =
      (st?.hub_url || "").trim().length > 0 ||
      st?.default_hub_available !== false;
    return Boolean(this.isUsbReady() && st?.cloud_enabled && hasHub);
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
        this.clubId.set(st.club_id || "");
        this.clubName.set(st.club_name || "");
        this.trackId.set(st.track_id || "");
        this.location.set(st.location || "");
        this.trackKey.set("");
        this.savedKeySnapshot.set("");
        this.copiedKey.set(false);
        this.showTrackKey.set(false);
        this.autoSync.set(st.auto_sync !== false);
        this.sendLapTimes.set(Boolean(st.send_lap_times));
        this.parseError.set(null);
      },
      { allowSignalWrites: true },
    );
  }

  onSaveConfig(): void {
    if (!this.isFormValid()) {
      return;
    }
    const payload: EloSyncConfigUpdate = {
      enabled: this.enabled(),
      cloud_enabled: this.cloudEnabled(),
      hub_url: (this.hubUrl() || "").trim(),
      club_name: (this.clubName() || "").trim(),
      track_id: (this.trackId() || "").trim() || undefined,
      location: (this.location() || "").trim(),
      auto_sync: this.autoSync(),
      send_lap_times: this.sendLapTimes(),
    };
    const key = (this.trackKey() || "").trim();
    if (key && key !== this.savedKeySnapshot()) {
      payload.track_key = key;
    }
    this.saveConfig.emit(payload);
  }

  toggleKeyVisibility(): void {
    const next = !this.showTrackKey();
    this.showTrackKey.set(next);
    if (
      next &&
      !this.trackKey().trim() &&
      this.status()?.has_track_key &&
      this.canEdit() &&
      this.eloExplorerService?.getSyncKey
    ) {
      this.eloExplorerService.getSyncKey().subscribe({
        next: (res) => {
          const val = (res?.track_key || "").trim();
          if (val) {
            this.savedKeySnapshot.set(val);
            this.trackKey.set(val);
          }
        },
      });
    }
  }

  copyAccessKey(): void {
    const current = (this.trackKey() || "").trim();
    if (current) {
      this.writeClipboard(current);
      return;
    }
    if (
      this.status()?.has_track_key &&
      this.canEdit() &&
      this.eloExplorerService?.getSyncKey
    ) {
      this.eloExplorerService.getSyncKey().subscribe({
        next: (res) => {
          const val = (res?.track_key || "").trim();
          if (val) {
            this.savedKeySnapshot.set(val);
            this.writeClipboard(val);
          }
        },
      });
    }
  }

  private writeClipboard(value: string): void {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    this.copiedKey.set(true);
    setTimeout(() => this.copiedKey.set(false), 2000);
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
