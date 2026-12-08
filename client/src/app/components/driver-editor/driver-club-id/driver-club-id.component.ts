import { HttpErrorResponse } from "@angular/common/http";
import {
  Component,
  effect,
  inject,
  input,
  OnDestroy,
  OnInit,
  signal,
  untracked,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Subscription } from "rxjs";
import { isAtLeast, Role } from "@app/models/role";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AuthService } from "@app/services/auth.service";
import {
  EloClubPerson,
  EloDriverClubId,
  EloExplorerService,
} from "@app/services/elo-explorer.service";

/**
 * A driver's Club Sync id in the Driver Editor (#1328). Anyone can copy it; a director can paste
 * the id of the same driver from another PC to link the two, and unlink them again. A link is a
 * "Same person" answer, so the club's other PCs get it with the next sync. Hidden for a driver
 * that isn't saved yet, or when the server can't say.
 */
@Component({
  selector: "app-driver-club-id",
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  templateUrl: "./driver-club-id.component.html",
  styleUrl: "./driver-club-id.component.css",
})
export class DriverClubIdComponent implements OnInit, OnDestroy {
  /** The driver's local id; nothing shows without one. */
  readonly driverId = input("");

  private readonly elo = inject(EloExplorerService);
  private readonly auth = inject(AuthService, { optional: true });
  private readonly subs = new Subscription();

  readonly info = signal<EloDriverClubId | null>(null);
  readonly isDirector = signal(false);
  readonly preview = signal<EloClubPerson | null>(null);
  readonly error = signal("");
  readonly busy = signal(false);
  readonly copied = signal(false);
  pasted = "";

  constructor() {
    // A different driver opened in the editor: start over with that driver's id.
    effect(() => {
      const id = this.driverId();
      untracked(() => {
        this.reset();
        this.load(id);
      });
    });
  }

  ngOnInit(): void {
    if (this.auth?.currentRole$) {
      this.subs.add(
        this.auth.currentRole$.subscribe((role) =>
          this.isDirector.set(isAtLeast(role, Role.DIRECTOR)),
        ),
      );
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  load(driverId = this.driverId()): void {
    const id = (driverId || "").trim();
    if (!id || id === "new") {
      this.info.set(null);
      return;
    }
    this.subs.add(
      this.elo.getDriverClubId(id).subscribe({
        next: (view) => this.info.set(view?.uid ? view : null),
        error: () => this.info.set(null),
      }),
    );
  }

  copy(): void {
    const uid = this.info()?.uid;
    if (!uid) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(uid).catch(() => {});
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  onPasted(): void {
    this.preview.set(null);
    this.error.set("");
  }

  /** Looks the pasted id up first, so the director sees who they're linking. */
  check(): void {
    const uid = this.pasted.trim();
    const own = this.info()?.uid || "";
    if (!uid || this.busy()) return;
    this.error.set("");
    this.preview.set(null);
    if (uid.toLowerCase() === own.toLowerCase()) {
      this.error.set("DE_CLUB_ID_ERROR_OWN");
      return;
    }
    this.busy.set(true);
    this.subs.add(
      this.elo.lookupClubPerson(uid).subscribe({
        next: (person) => {
          this.busy.set(false);
          if (person.here) {
            this.error.set("DE_CLUB_ID_ERROR_HERE");
          } else {
            this.preview.set(person);
          }
        },
        error: (e: HttpErrorResponse) => {
          this.busy.set(false);
          this.error.set(
            e?.status === 404
              ? "DE_CLUB_ID_ERROR_UNKNOWN"
              : "DE_CLUB_ID_ERROR_FAILED",
          );
        },
      }),
    );
  }

  link(): void {
    const person = this.preview();
    const info = this.info();
    if (!person || !info || this.busy()) return;
    this.busy.set(true);
    this.subs.add(
      this.elo.linkDriverClubId(info.driver_id, person.uid).subscribe({
        next: (view) => {
          this.busy.set(false);
          this.info.set(view);
          this.reset();
        },
        error: () => {
          this.busy.set(false);
          this.error.set("DE_CLUB_ID_ERROR_FAILED");
        },
      }),
    );
  }

  /** Unlinking is a "Different people" answer for that pair. */
  unlink(person: EloClubPerson): void {
    const info = this.info();
    if (!info || this.busy()) return;
    this.busy.set(true);
    this.subs.add(
      this.elo.answerSyncPerson(info.uid, person.uid, false).subscribe({
        next: () => {
          this.busy.set(false);
          this.load();
        },
        error: () => {
          this.busy.set(false);
          this.error.set("DE_CLUB_ID_ERROR_FAILED");
        },
      }),
    );
  }

  private reset(): void {
    this.pasted = "";
    this.preview.set(null);
    this.error.set("");
  }
}
