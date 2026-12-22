import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  DEFAULT_SESSION_COUNT,
  DEFAULT_SESSION_SECONDS,
  MIN_STAY_SESSIONS,
  PracticeFormat,
  RaceEditorPracticeHelper,
} from "@app/components/race-editor/race-editor-practice.helper";
import { TranslatePipe } from "@app/pipes/translate.pipe";

type BreakKey =
  | "auto_advance_time"
  | "auto_advance_warmup_time"
  | "auto_start_time"
  | "auto_start_warmup_time";

/**
 * The Race Editor's Practice Format card: free practice, or driver sessions (#471).
 * It changes the race's own heat and scoring settings, so the other cards show the same values.
 */
@Component({
  standalone: true,
  selector: "app-race-practice-format",
  templateUrl: "./race-practice-format.component.html",
  styleUrls: ["./race-practice-format.component.css"],
  imports: [FormsModule, NgTemplateOutlet, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.Default,
})
export class RacePracticeFormatComponent {
  race = input.required<any>();
  locked = input(false);
  /** The custom rotation sets, to see whether the race's own one changes lanes. */
  rotationAssets = input<any[]>([]);
  /** A setting changed. */
  changed = output<void>();

  /** What to go back to when the other choice was only tried. */
  private lastSeconds = DEFAULT_SESSION_SECONDS;
  private lastCount = DEFAULT_SESSION_COUNT;
  /** The free session's length, 0 without an end. */
  private lastFree = 0;

  readonly breakFields: {
    key: BreakKey;
    id: string;
    labelKey: string;
    maxKey?: BreakKey;
  }[] = [
    {
      key: "auto_advance_time",
      id: "practice-auto-advance",
      labelKey: "RE_AUTO_ADVANCE_TIME",
    },
    {
      key: "auto_advance_warmup_time",
      id: "practice-auto-advance-cooldown",
      labelKey: "RE_AUTO_ADVANCE_COOLDOWN_TIME",
      maxKey: "auto_advance_time",
    },
    {
      key: "auto_start_time",
      id: "practice-auto-start",
      labelKey: "RE_AUTO_START_TIME",
    },
    {
      key: "auto_start_warmup_time",
      id: "practice-auto-start-warmup",
      labelKey: "RE_AUTO_START_WARMUP_TIME",
      maxKey: "auto_start_time",
    },
  ];

  get format(): PracticeFormat {
    return RaceEditorPracticeHelper.format(this.race(), this.rotationAssets());
  }

  get keepsGoing(): boolean {
    return RaceEditorPracticeHelper.keepsGoing(this.race());
  }

  get changesLanes(): boolean {
    return RaceEditorPracticeHelper.changesLanes(
      this.race(),
      this.rotationAssets(),
    );
  }

  /** Free practice that ends after a set time. */
  get freeEnds(): boolean {
    return this.length > 0;
  }

  get minCount(): number {
    return this.changesLanes ? 1 : MIN_STAY_SESSIONS;
  }

  private get length(): number {
    return RaceEditorPracticeHelper.seconds(this.race());
  }

  get minutes(): number {
    return Math.floor(this.length / 60);
  }

  get seconds(): number {
    return Math.round(this.length % 60);
  }

  pick(format: "free" | "sessions"): void {
    if (this.locked() || format === this.format) return;
    if (format === "free") {
      if (this.format === "sessions") this.lastSeconds = this.length;
      RaceEditorPracticeHelper.setFree(
        this.race(),
        this.rotationAssets(),
        this.lastFree,
      );
    } else {
      if (this.format === "free") this.lastFree = this.length;
      RaceEditorPracticeHelper.setSessions(this.race(), this.lastSeconds);
    }
    this.changed.emit();
  }

  /** Free practice: until it is stopped, or for a set time. */
  setFreeEnds(on: boolean): void {
    if (!on) this.lastFree = this.length;
    this.race().heat_scoring.finish_value = on
      ? this.lastFree || DEFAULT_SESSION_SECONDS
      : 0;
    this.changed.emit();
  }

  /** Stays at least one second: 0 would turn it into the never-ending session. */
  setTime(minutes: number | null, seconds: number | null): void {
    const total = Math.round(
      (Number(minutes) || 0) * 60 + (Number(seconds) || 0),
    );
    if (total < 1 || total === this.length) return;
    this.race().heat_scoring.finish_value = total;
    this.changed.emit();
  }

  setCount(count: number | null): void {
    const n = Math.floor(Number(count) || 0);
    if (n < this.minCount) return;
    this.lastCount = n;
    this.race().heat_times_through = n;
    this.changed.emit();
  }

  setKeepsGoing(on: boolean): void {
    if (on && !this.keepsGoing) this.lastCount = this.race().heat_times_through;
    this.race().heat_times_through = on ? 0 : this.lastCount;
    this.changed.emit();
  }

  setChangesLanes(on: boolean): void {
    RaceEditorPracticeHelper.setChangesLanes(
      this.race(),
      on,
      this.rotationAssets(),
    );
    this.changed.emit();
  }

  setBreak(key: BreakKey, value: number | null): void {
    this.race()[key] = Math.max(0, Number(value) || 0);
    this.changed.emit();
  }
}
