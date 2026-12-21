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
 * The Race Editor's Practice Format card: one never-ending session, or timed sessions (#471).
 * It changes the race's own heat and scoring settings, so the other cards show the same values.
 */
@Component({
  standalone: true,
  selector: "app-race-practice-format",
  templateUrl: "./race-practice-format.component.html",
  styleUrls: ["./race-practice-format.component.css"],
  imports: [FormsModule, TranslatePipe],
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
    return RaceEditorPracticeHelper.format(this.race());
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

  private get length(): number {
    return RaceEditorPracticeHelper.seconds(this.race());
  }

  get minutes(): number {
    return Math.floor(this.length / 60);
  }

  get seconds(): number {
    return Math.round(this.length % 60);
  }

  pick(format: "endless" | "sessions"): void {
    if (this.locked() || format === this.format) return;
    if (format === "endless") {
      if (this.format === "sessions") this.lastSeconds = this.length;
      RaceEditorPracticeHelper.setEndless(this.race(), this.rotationAssets());
    } else {
      RaceEditorPracticeHelper.setSessions(this.race(), this.lastSeconds);
    }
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
    if (n < 1) return;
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
