import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  EloCommunityStatus,
  EloExplorerService,
} from "@app/services/elo-explorer.service";

/**
 * Shares the club's ELO rankings on the Race Coordinator AI community rankings website (#1252).
 * Switching it on registers the club; after that the app sends its ratings, exactly as they are
 * here, when it starts and after every race.
 */
@Component({
  standalone: true,
  selector: "app-elo-community-card",
  templateUrl: "./elo-community-card.component.html",
  styleUrls: ["./elo-community-card.component.css"],
  imports: [CommonModule, FormsModule, TranslatePipe, LocalDatePipe],
})
export class EloCommunityCardComponent {
  private readonly elo = inject(EloExplorerService);

  /** Only a race director can change the sharing. */
  canEdit = input<boolean>(false);
  /** Load the status when the card is shown. */
  active = input<boolean>(true);

  status = signal<EloCommunityStatus | null>(null);
  enabled = signal<boolean>(false);
  clubName = signal<string>("");
  clubLocation = signal<string>("");
  busy = signal<boolean>(false);
  error = signal<string | null>(null);

  isDirty = computed(() => {
    const st = this.status();
    if (!st) return false;
    return (
      this.enabled() !== st.enabled ||
      this.clubName().trim() !== (st.club_name || "") ||
      this.clubLocation().trim() !== (st.club_location || "")
    );
  });

  canSave = computed(
    () =>
      this.canEdit() &&
      !this.busy() &&
      this.isDirty() &&
      (!this.enabled() || this.clubName().trim().length > 0),
  );

  canSend = computed(() => {
    const st = this.status();
    return Boolean(
      this.canEdit() &&
      !this.busy() &&
      !this.isDirty() &&
      st?.available &&
      st.enabled &&
      st.registered,
    );
  });

  constructor() {
    effect(() => {
      if (this.active()) this.load();
    });
  }

  load(): void {
    this.elo.getCommunityStatus().subscribe({
      next: (st) => this.apply(st),
      error: () => this.error.set("ELO_COMMUNITY_ERROR_LOAD"),
    });
  }

  private apply(st: EloCommunityStatus): void {
    this.status.set(st);
    this.enabled.set(st.enabled);
    this.clubName.set(st.club_name || "");
    this.clubLocation.set(st.club_location || "");
  }

  save(): void {
    if (!this.canSave()) return;
    this.busy.set(true);
    this.error.set(null);
    this.elo
      .updateCommunity({
        enabled: this.enabled(),
        club_name: this.clubName().trim(),
        club_location: this.clubLocation().trim(),
      })
      .subscribe({
        next: (st) => {
          this.apply(st);
          this.busy.set(false);
        },
        error: () => {
          this.error.set("ELO_COMMUNITY_ERROR_SAVE");
          this.busy.set(false);
        },
      });
  }

  sendNow(): void {
    if (!this.canSend()) return;
    this.busy.set(true);
    this.error.set(null);
    this.elo.sendCommunityNow().subscribe({
      next: (st) => {
        this.apply(st);
        this.busy.set(false);
      },
      error: () => {
        this.error.set("ELO_COMMUNITY_ERROR_SEND");
        this.busy.set(false);
      },
    });
  }
}
