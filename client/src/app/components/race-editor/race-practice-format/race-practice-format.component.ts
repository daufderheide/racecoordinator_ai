import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  DEFAULT_HEAT_SECONDS,
  DEFAULT_PAUSE_SECONDS,
  PracticeFormat,
  PracticeLanes,
  RaceEditorPracticeHelper,
} from "@app/components/race-editor/race-editor-practice.helper";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

/**
 * The Race Editor's Practice Format card: open practice, or drivers who take turns (#471).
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
  private readonly translation = inject(TranslationService);

  race = input.required<any>();
  locked = input(false);
  /** For the example: the drivers of the heat preview, and the lanes of the track. */
  drivers = input(0);
  lanes = input(0);
  /** A setting changed. */
  changed = output<void>();

  /** What to go back to when the other choice was only tried. */
  private lastSeconds = DEFAULT_HEAT_SECONDS;
  private lastPause = DEFAULT_PAUSE_SECONDS;
  private lastTimes = 1;

  get format(): PracticeFormat {
    return RaceEditorPracticeHelper.format(this.race());
  }

  get repeats(): boolean {
    return RaceEditorPracticeHelper.repeats(this.race());
  }

  get driverLanes(): PracticeLanes {
    return RaceEditorPracticeHelper.lanes(this.race());
  }

  get pause(): number {
    return RaceEditorPracticeHelper.pause(this.race());
  }

  get example(): string {
    return RaceEditorPracticeHelper.example(
      this.race(),
      this.drivers(),
      this.lanes(),
      this.translation,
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

  pick(format: "open" | "turns"): void {
    if (this.locked() || format === this.format) return;
    if (format === "open") {
      if (this.format === "turns") {
        this.lastSeconds = this.length;
        this.lastPause = this.pause;
      }
      RaceEditorPracticeHelper.setOpen(this.race());
    } else {
      RaceEditorPracticeHelper.setTurns(
        this.race(),
        this.lastSeconds,
        this.lastPause,
      );
    }
    this.changed.emit();
  }

  /** Stays at least one second: 0 would turn it into an open practice. */
  setTime(minutes: number | null, seconds: number | null): void {
    const total = Math.round(
      (Number(minutes) || 0) * 60 + (Number(seconds) || 0),
    );
    if (total < 1 || total === this.length) return;
    this.race().heat_scoring.finish_value = total;
    this.changed.emit();
  }

  setLanes(lanes: "one" | "every"): void {
    if (this.locked()) return;
    RaceEditorPracticeHelper.setLanes(this.race(), lanes);
    this.changed.emit();
  }

  setTimes(times: number | null): void {
    const n = Math.floor(Number(times) || 0);
    if (n < 1) return;
    this.lastTimes = n;
    this.race().heat_times_through = n;
    this.changed.emit();
  }

  setRepeats(on: boolean): void {
    if (on && !this.repeats) this.lastTimes = this.race().heat_times_through;
    this.race().heat_times_through = on ? 0 : this.lastTimes;
    this.changed.emit();
  }

  setPause(seconds: number | null): void {
    RaceEditorPracticeHelper.setPause(this.race(), Number(seconds) || 0);
    this.changed.emit();
  }
}
