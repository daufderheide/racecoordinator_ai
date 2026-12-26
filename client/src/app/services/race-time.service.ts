import { Injectable, NgZone, OnDestroy, Optional } from "@angular/core";
import { BehaviorSubject, Observable, Subscription } from "rxjs";
import { FinishMethod } from "@app/models/heat_scoring";
import { IRaceTime, RaceState } from "@app/proto/antigravity";
import {
  isRacingState,
  supportsRaceOverCooldown,
} from "@app/utils/race-state.utils";
import {
  formatTimerDisplay,
  TimerFormatOptions,
} from "@app/utils/timer-format.utils";

import { RaceService } from "./race.service";
import { RaceConnectionService } from "./race-connection.service";

@Injectable({
  providedIn: "root",
})
export class RaceTimeService implements OnDestroy {
  private _time: number = 0;
  private _autoStartRemaining: number = 0;
  private _autoAdvanceRemaining: number = 0;
  private _allowFinishDnfRemaining: number = 0;
  private _raceState: RaceState = RaceState.UNKNOWN_STATE;
  private _isRestarting: boolean = false;
  private _showCountdownOverlay: boolean = false;
  private _timeFormat: string = "1.0-0";
  private countdownOverlayTimeout: any = null;

  private animFrameId: number | null = null;
  private lastServerTime: number = 0;
  private lastServerTimestamp: number = 0;

  private previousTime: number = 0;
  private subsecondThreshold: number = 10;
  private subsecondDecimals: number = 2;
  private timerFormatOptions: TimerFormatOptions = {
    format: "dynamic",
    subsecondMode: "threshold",
    subsecondThreshold: 10,
    subsecondDecimals: 2,
  };

  private timeSubject = new BehaviorSubject<number>(0);
  public time$: Observable<number> = this.timeSubject.asObservable();

  private formattedTimeSubject = new BehaviorSubject<string>("--");
  public formattedTime$: Observable<string> =
    this.formattedTimeSubject.asObservable();

  private interpolatedFormattedTimeSubject = new BehaviorSubject<string>("--");
  public interpolatedFormattedTime$: Observable<string> =
    this.interpolatedFormattedTimeSubject.asObservable();

  private autoStatusLabelSubject = new BehaviorSubject<string>("");
  public autoStatusLabel$: Observable<string> =
    this.autoStatusLabelSubject.asObservable();

  private isWarmupSubject = new BehaviorSubject<boolean>(false);
  public isWarmup$: Observable<boolean> = this.isWarmupSubject.asObservable();

  private isCooldownSubject = new BehaviorSubject<boolean>(false);
  public isCooldown$: Observable<boolean> =
    this.isCooldownSubject.asObservable();

  private isAllowFinishSubject = new BehaviorSubject<boolean>(false);
  public isAllowFinish$: Observable<boolean> =
    this.isAllowFinishSubject.asObservable();

  private raceStateSubject = new BehaviorSubject<RaceState>(
    RaceState.UNKNOWN_STATE,
  );
  public raceState$: Observable<RaceState> =
    this.raceStateSubject.asObservable();

  private subscriptions = new Subscription();

  constructor(
    private raceConnectionService: RaceConnectionService,
    private raceService: RaceService,
    @Optional() private ngZone?: NgZone,
  ) {
    if (this.raceConnectionService?.raceTime$) {
      this.subscriptions.add(
        this.raceConnectionService.raceTime$.subscribe((raceTime) => {
          this.handleRaceTimeUpdate(raceTime);
        }),
      );
    }

    if (this.raceConnectionService?.raceState$) {
      this.subscriptions.add(
        this.raceConnectionService.raceState$.subscribe((state) => {
          this.handleRaceStateChange(state);
        }),
      );
    }

    if (this.raceService?.selectedRace$) {
      this.subscriptions.add(
        this.raceService.selectedRace$.subscribe((race) => {
          if (
            (race as any)?.state === RaceState.RACE_OVER ||
            (race as any)?.raceState === RaceState.RACE_OVER ||
            (race as any)?.is_finished
          ) {
            this.handleRaceStateChange(RaceState.RACE_OVER);
          } else if (
            (race as any)?.state !== undefined &&
            (race as any)?.state !== null &&
            (race as any)?.state !== RaceState.UNKNOWN_STATE
          ) {
            this.handleRaceStateChange((race as any).state);
          } else {
            this.notifySubscribers();
          }
        }),
      );
    }
  }

  ngOnDestroy(): void {
    if (this.countdownOverlayTimeout) {
      clearTimeout(this.countdownOverlayTimeout);
      this.countdownOverlayTimeout = null;
    }
    this.stopInterpolationLoop();
    this.subscriptions.unsubscribe();
  }

  get time(): number {
    return this._time;
  }

  set time(val: number) {
    this._time = val;
    this.notifySubscribers();
  }

  get autoStartRemaining(): number {
    return this._autoStartRemaining;
  }

  set autoStartRemaining(val: number) {
    this._autoStartRemaining = val;
    this.notifySubscribers();
  }

  get autoAdvanceRemaining(): number {
    return this._autoAdvanceRemaining;
  }

  set autoAdvanceRemaining(val: number) {
    this._autoAdvanceRemaining = val;
    this.notifySubscribers();
  }

  get allowFinishDnfRemaining(): number {
    return this._allowFinishDnfRemaining;
  }

  set allowFinishDnfRemaining(val: number) {
    this._allowFinishDnfRemaining = val;
    this.notifySubscribers();
  }

  get raceState(): RaceState {
    return this._raceState;
  }

  set raceState(val: RaceState) {
    this.handleRaceStateChange(val);
  }

  get isRestarting(): boolean {
    return this._isRestarting;
  }

  set isRestarting(val: boolean) {
    this._isRestarting = val;
    this.notifySubscribers();
  }

  get showCountdownOverlay(): boolean {
    return this._showCountdownOverlay;
  }

  set showCountdownOverlay(val: boolean) {
    this._showCountdownOverlay = val;
    this.notifySubscribers();
  }

  get timeFormat(): string {
    return this._timeFormat;
  }

  set timeFormat(val: string) {
    this._timeFormat = val;
    this.notifySubscribers();
  }

  setTimerFormatOptions(options: TimerFormatOptions): void {
    if (
      this.timerFormatOptions.format === options.format &&
      this.timerFormatOptions.subsecondMode === options.subsecondMode &&
      this.timerFormatOptions.subsecondThreshold ===
        options.subsecondThreshold &&
      this.timerFormatOptions.subsecondDecimals === options.subsecondDecimals
    ) {
      return;
    }
    this.timerFormatOptions = {
      ...this.timerFormatOptions,
      ...options,
    };
    if (options.subsecondThreshold !== undefined) {
      this.subsecondThreshold = options.subsecondThreshold;
    }
    if (options.subsecondDecimals !== undefined) {
      this.subsecondDecimals = options.subsecondDecimals;
    }
    this.notifySubscribers();
  }

  setSubsecondSettings(threshold: number, decimals: number): void {
    this.subsecondThreshold = threshold;
    this.subsecondDecimals = decimals;
    this.timerFormatOptions.subsecondThreshold = threshold;
    this.timerFormatOptions.subsecondDecimals = decimals;
    this.notifySubscribers();
  }

  handleRaceTimeUpdate(raceTime: IRaceTime): void {
    if (!raceTime) return;

    const race = this.raceService?.getRace();
    const canKeepCooldown =
      supportsRaceOverCooldown(race) &&
      (raceTime.autoAdvanceRemaining ?? 0) > 0;
    if (this._raceState === RaceState.RACE_OVER && !canKeepCooldown) {
      this.stopInterpolationLoop();
      this._autoStartRemaining = 0;
      this._autoAdvanceRemaining = 0;
      this._allowFinishDnfRemaining = 0;
      this._time = 0;
      this.previousTime = 0;
      this._timeFormat = "1.0-0";
      this.notifySubscribers();
      return;
    }

    this.updatePhaseRemainingTimes(raceTime);

    const now = performance.now();
    let time = this.applyBackwardsJitterGuard(
      this.resolveActiveDisplayTime(raceTime.time || 0),
      now,
    );

    this.lastServerTime = time;
    this.lastServerTimestamp = now;

    this.updateTimeFormat(time);

    if (
      time === 0 &&
      this.previousTime > 0 &&
      this._showCountdownOverlay &&
      this._autoStartRemaining <= 0 &&
      this._autoAdvanceRemaining <= 0
    ) {
      time = this.previousTime;
    }

    this._time = time;
    this.previousTime = time;

    if (this.shouldInterpolate) {
      this.startInterpolationLoop();
    } else {
      this.stopInterpolationLoop();
    }

    this.notifySubscribers();
  }

  private updatePhaseRemainingTimes(raceTime: IRaceTime): void {
    if (
      this._raceState === RaceState.NOT_STARTED ||
      this._raceState === RaceState.UNKNOWN_STATE ||
      this._raceState === RaceState.STARTING
    ) {
      this._autoStartRemaining = raceTime.autoStartRemaining ?? 0;
    } else {
      this._autoStartRemaining = 0;
    }

    const race = this.raceService?.getRace();
    if (
      this._raceState === RaceState.HEAT_OVER ||
      (this._raceState === RaceState.RACE_OVER &&
        supportsRaceOverCooldown(race)) ||
      this._raceState === RaceState.UNKNOWN_STATE
    ) {
      this._autoAdvanceRemaining =
        raceTime.autoAdvanceRemaining != null
          ? raceTime.autoAdvanceRemaining
          : ((race as any)?.auto_advance_remaining_seconds ?? 0);
    } else {
      this._autoAdvanceRemaining = 0;
    }

    if (
      isRacingState(this._raceState) ||
      this._raceState === RaceState.PAUSED
    ) {
      this._allowFinishDnfRemaining = raceTime.allowFinishDnfRemaining ?? 0;
    } else {
      this._allowFinishDnfRemaining = 0;
    }
  }

  private isAutoStartDisplayActive(): boolean {
    return (
      (this._raceState === RaceState.NOT_STARTED ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoStartRemaining > 0 &&
      !this._isRestarting
    );
  }

  private isAutoAdvanceDisplayActive(): boolean {
    return (
      (this._raceState === RaceState.HEAT_OVER ||
        this._raceState === RaceState.RACE_OVER ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoAdvanceRemaining > 0
    );
  }

  private isAllowFinishDisplayActive(): boolean {
    return (
      (isRacingState(this._raceState) ||
        this._raceState === RaceState.PAUSED) &&
      this._allowFinishDnfRemaining > 0
    );
  }

  private resolveActiveDisplayTime(actualRaceTime: number): number {
    if (this.isAutoStartDisplayActive()) return this._autoStartRemaining;
    if (this.isAutoAdvanceDisplayActive()) return this._autoAdvanceRemaining;
    if (this.isAllowFinishDisplayActive()) return this._allowFinishDnfRemaining;
    return actualRaceTime;
  }

  private applyBackwardsJitterGuard(time: number, now: number): number {
    if (
      this.animFrameId === null ||
      this.lastServerTimestamp <= 0 ||
      time <= 0
    ) {
      return time;
    }
    const elapsedSec = Math.max(0, (now - this.lastServerTimestamp) / 1000);
    const expectedCurrent = this.isCountDown
      ? Math.max(0, this.lastServerTime - elapsedSec)
      : this.lastServerTime + elapsedSec;
    const drift = time - expectedCurrent;
    const isBackwardsJitter =
      (this.isCountDown && drift > 0 && drift < 0.5) ||
      (!this.isCountDown && drift < 0 && drift > -0.5);
    if (!isBackwardsJitter) {
      return time;
    }
    if (this.isAutoStartDisplayActive()) {
      this._autoStartRemaining = expectedCurrent;
    } else if (this.isAutoAdvanceDisplayActive()) {
      this._autoAdvanceRemaining = expectedCurrent;
    } else if (
      isRacingState(this._raceState) &&
      this._allowFinishDnfRemaining > 0
    ) {
      this._allowFinishDnfRemaining = expectedCurrent;
    }
    return expectedCurrent;
  }

  handleRaceStateChange(state: RaceState): void {
    if (state === this._raceState) {
      return;
    }

    const previousState = this._raceState;
    this._raceState = state;

    if (this.countdownOverlayTimeout) {
      clearTimeout(this.countdownOverlayTimeout);
      this.countdownOverlayTimeout = null;
    }

    this.clearInactiveStateTimers(state);
    this.seedStateEntryTimers(state, previousState);

    if (this.shouldInterpolate) {
      this.startInterpolationLoop();
    } else {
      this.stopInterpolationLoop();
    }

    this.notifySubscribers();
  }

  private clearInactiveStateTimers(state: RaceState): void {
    if (
      state !== RaceState.NOT_STARTED &&
      state !== RaceState.UNKNOWN_STATE &&
      state !== RaceState.STARTING
    ) {
      this._autoStartRemaining = 0;
    }
    if (
      state !== RaceState.HEAT_OVER &&
      state !== RaceState.RACE_OVER &&
      state !== RaceState.UNKNOWN_STATE
    ) {
      this._autoAdvanceRemaining = 0;
    }
    if (!isRacingState(state) && state !== RaceState.PAUSED) {
      this._allowFinishDnfRemaining = 0;
    }

    if (
      state === RaceState.NOT_STARTED ||
      state === RaceState.UNKNOWN_STATE ||
      state === RaceState.HEAT_OVER ||
      state === RaceState.RACE_OVER ||
      state === RaceState.PAUSED
    ) {
      this._showCountdownOverlay = false;
    }
  }

  private seedAutoAdvanceTimer(race: any): void {
    const autoAdvance =
      race?.auto_advance_remaining_seconds ||
      race?.auto_advance_time ||
      race?.autoAdvanceTime ||
      0;
    if (autoAdvance > 0 && !race?.auto_advance_fired) {
      this._autoAdvanceRemaining = autoAdvance;
      this._time = autoAdvance;
      this.lastServerTime = autoAdvance;
      this.lastServerTimestamp = performance.now();
    }
  }

  private seedStateEntryTimers(
    state: RaceState,
    previousState: RaceState,
  ): void {
    const race = this.raceService?.getRace();

    if (state === RaceState.RACE_OVER) {
      this._autoStartRemaining = 0;
      this._allowFinishDnfRemaining = 0;
      if (
        supportsRaceOverCooldown(race) &&
        !(race as any)?.auto_advance_fired
      ) {
        this.seedAutoAdvanceTimer(race);
      } else {
        this._autoAdvanceRemaining = 0;
        this._time = 0;
        this.previousTime = 0;
        this._timeFormat = "1.0-0";
      }
      return;
    }

    if (state === RaceState.HEAT_OVER) {
      this.seedAutoAdvanceTimer(race);
      return;
    }

    if (state === RaceState.NOT_STARTED) {
      const autoStart =
        (race as any)?.auto_start_remaining_seconds ||
        (race as any)?.auto_start_time ||
        0;
      if (autoStart > 0 && !(race as any)?.auto_start_fired) {
        this._autoStartRemaining = autoStart;
        this._time = autoStart;
        this.lastServerTime = autoStart;
        this.lastServerTimestamp = performance.now();
      }
      return;
    }

    if (state === RaceState.STARTING) {
      if (previousState === RaceState.PAUSED) {
        this._isRestarting = true;
      } else if (previousState !== RaceState.STARTING) {
        this._isRestarting = false;
      }
      this._showCountdownOverlay = true;
      this._autoAdvanceRemaining = 0;
      return;
    }

    if (isRacingState(state)) {
      if (previousState === RaceState.STARTING && !this._isRestarting) {
        const scoring = race?.heat_scoring;
        if (scoring?.finishMethod === FinishMethod.Timed) {
          this._time = scoring.finishValue;
        }
      }
      this._isRestarting = false;
      this.lastServerTime = this._time;
      this.lastServerTimestamp = performance.now();

      this.countdownOverlayTimeout = setTimeout(() => {
        if (isRacingState(this._raceState)) {
          this._showCountdownOverlay = false;
          this.notifySubscribers();
        }
      }, 1000);
    }
  }

  private get shouldInterpolate(): boolean {
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return false;
    }
    if (isRacingState(this._raceState)) {
      return true;
    }
    if (
      (this._raceState === RaceState.NOT_STARTED ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoStartRemaining > 0 &&
      !this._isRestarting
    ) {
      return true;
    }
    if (
      (this._raceState === RaceState.HEAT_OVER ||
        this._raceState === RaceState.RACE_OVER ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoAdvanceRemaining > 0
    ) {
      return true;
    }
    if (
      (isRacingState(this._raceState) ||
        this._raceState === RaceState.PAUSED) &&
      this._allowFinishDnfRemaining > 0
    ) {
      return true;
    }
    return false;
  }

  private get isCountDown(): boolean {
    if (
      (this._raceState === RaceState.NOT_STARTED ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoStartRemaining > 0 &&
      !this._isRestarting
    ) {
      return true;
    }
    if (
      (this._raceState === RaceState.HEAT_OVER ||
        this._raceState === RaceState.RACE_OVER ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoAdvanceRemaining > 0
    ) {
      return true;
    }
    if (
      (isRacingState(this._raceState) ||
        this._raceState === RaceState.PAUSED) &&
      this._allowFinishDnfRemaining > 0
    ) {
      return true;
    }
    const race = this.raceService?.getRace();
    const scoring = race?.heat_scoring;
    if (scoring) {
      const isTimed = scoring.finishMethod === FinishMethod.Timed;
      const limit = scoring.finishValue || 0;
      return isTimed && limit > 0;
    }
    return this._time <= this.previousTime && this._time > 0;
  }

  private updateTimeFormat(time: number): void {
    if (this.timerFormatOptions.subsecondMode === "always") {
      this._timeFormat = `1.${this.subsecondDecimals}-${this.subsecondDecimals}`;
    } else if (this.timerFormatOptions.subsecondMode === "never") {
      this._timeFormat = "1.0-0";
    } else if (
      this._autoStartRemaining > 0 ||
      this._autoAdvanceRemaining > 0 ||
      this._raceState === RaceState.NOT_STARTED ||
      this._raceState === RaceState.STARTING ||
      this._raceState === RaceState.HEAT_OVER
    ) {
      this._timeFormat = "1.0-0";
    } else if (this.isCountDown || time < this.previousTime) {
      if (time < this.subsecondThreshold && this.subsecondDecimals > 0) {
        this._timeFormat = `1.${this.subsecondDecimals}-${this.subsecondDecimals}`;
      } else {
        this._timeFormat = "1.0-0";
      }
    } else if (time > this.previousTime) {
      this._timeFormat = "1.0-0";
    } else {
      if (time === 0) this._timeFormat = "1.0-0";
    }
  }

  private startInterpolationLoop(): void {
    if (
      this.animFrameId !== null ||
      typeof window === "undefined" ||
      typeof window.requestAnimationFrame !== "function"
    ) {
      return;
    }

    const start = () => {
      const loop = () => {
        if (!this.shouldInterpolate) {
          this.stopInterpolationLoop();
          return;
        }

        this.tickInterpolation();
        this.animFrameId = window.requestAnimationFrame(loop);
      };
      this.animFrameId = window.requestAnimationFrame(loop);
    };

    if (this.ngZone) {
      this.ngZone.runOutsideAngular(start);
    } else {
      start();
    }
  }

  private stopInterpolationLoop(): void {
    if (this.animFrameId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  private tickInterpolation(): void {
    if (this.lastServerTimestamp === 0 || !this.shouldInterpolate) {
      return;
    }

    const now = performance.now();
    const elapsedSec = (now - this.lastServerTimestamp) / 1000;
    let currentTime: number;

    if (this.isCountDown) {
      currentTime = Math.max(0, this.lastServerTime - elapsedSec);
    } else {
      currentTime = this.lastServerTime + elapsedSec;
    }

    this._time = currentTime;

    if (
      (this._raceState === RaceState.NOT_STARTED ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoStartRemaining > 0
    ) {
      this._autoStartRemaining = currentTime;
    } else if (
      (this._raceState === RaceState.HEAT_OVER ||
        this._raceState === RaceState.RACE_OVER ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoAdvanceRemaining > 0
    ) {
      this._autoAdvanceRemaining = currentTime;
    } else if (
      isRacingState(this._raceState) &&
      this._allowFinishDnfRemaining > 0
    ) {
      this._allowFinishDnfRemaining = currentTime;
    }

    this.updateTimeFormat(currentTime);

    const newFormatted = this.formattedTime;
    if (newFormatted !== this.interpolatedFormattedTimeSubject.value) {
      this.interpolatedFormattedTimeSubject.next(newFormatted);
    }

    const newIsWarmup = this.isWarmup;
    const warmupChanged = newIsWarmup !== this.isWarmupSubject.value;
    const newIsCooldown = this.isCooldown;
    const cooldownChanged = newIsCooldown !== this.isCooldownSubject.value;
    const newIsAllowFinish = this.isAllowFinish;
    const allowFinishChanged =
      newIsAllowFinish !== this.isAllowFinishSubject.value;
    const newStatusLabel = this.autoStatusLabel;
    const statusChanged = newStatusLabel !== this.autoStatusLabelSubject.value;

    if (
      warmupChanged ||
      cooldownChanged ||
      allowFinishChanged ||
      statusChanged
    ) {
      const emitFlags = () => {
        if (warmupChanged) {
          this.isWarmupSubject.next(newIsWarmup);
        }
        if (cooldownChanged) {
          this.isCooldownSubject.next(newIsCooldown);
        }
        if (allowFinishChanged) {
          this.isAllowFinishSubject.next(newIsAllowFinish);
        }
        if (statusChanged) {
          this.autoStatusLabelSubject.next(newStatusLabel);
        }
      };
      if (this.ngZone && !NgZone.isInAngularZone()) {
        this.ngZone.run(emitFlags);
      } else {
        emitFlags();
      }
    }
  }

  get autoStatusLabel(): string {
    if (
      this._raceState === RaceState.PAUSED ||
      isRacingState(this._raceState) ||
      this._raceState === RaceState.STARTING
    ) {
      return "";
    }
    if (
      (this._raceState === RaceState.NOT_STARTED ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoStartRemaining > 0
    ) {
      return "RD_AUTO_STARTING";
    }
    if (
      (this._raceState === RaceState.HEAT_OVER ||
        (this._raceState === RaceState.RACE_OVER &&
          supportsRaceOverCooldown(this.raceService?.getRace()))) &&
      this._autoAdvanceRemaining > 0
    ) {
      return "RD_AUTO_ADVANCING";
    }
    return "";
  }

  get isWarmup(): boolean {
    if (
      this._raceState === RaceState.RACE_OVER ||
      this._raceState === RaceState.PAUSED ||
      isRacingState(this._raceState) ||
      this._raceState === RaceState.STARTING
    ) {
      return false;
    }
    const race = this.raceService?.getRace();
    if (
      (this._raceState === RaceState.NOT_STARTED ||
        this._raceState === RaceState.UNKNOWN_STATE) &&
      this._autoStartRemaining > 0 &&
      race
    ) {
      const warmupTime = race.auto_start_warmup_time || 0;
      const totalTime = race.auto_start_time || 0;
      if (warmupTime > 0 && totalTime > 0) {
        return totalTime - this._autoStartRemaining < warmupTime;
      }
    }
    return false;
  }

  get isCooldown(): boolean {
    if (
      this._raceState === RaceState.PAUSED ||
      isRacingState(this._raceState) ||
      this._raceState === RaceState.STARTING
    ) {
      return false;
    }
    const race = this.raceService?.getRace();
    if (
      (this._raceState === RaceState.HEAT_OVER ||
        (this._raceState === RaceState.RACE_OVER &&
          supportsRaceOverCooldown(race))) &&
      this._autoAdvanceRemaining > 0 &&
      race
    ) {
      const warmupTime =
        race.auto_advance_warmup_time ??
        (race as any).autoAdvanceWarmupTime ??
        0;
      const totalTime =
        race.auto_advance_time ?? (race as any).autoAdvanceTime ?? 0;
      if (warmupTime > 0 && totalTime > 0) {
        return this._autoAdvanceRemaining <= warmupTime;
      }
    }
    return false;
  }

  get isAllowFinish(): boolean {
    return isRacingState(this._raceState) && this._allowFinishDnfRemaining > 0;
  }

  get formattedTime(): string {
    const s = this._raceState;
    const race = this.raceService?.getRace();

    const showDurationOnly =
      race?.heat_scoring?.finishMethod === FinishMethod.Timed &&
      ((s === RaceState.NOT_STARTED &&
        this._autoStartRemaining <= 0 &&
        this._autoAdvanceRemaining <= 0) ||
        (s === RaceState.STARTING && !this._isRestarting));

    if (showDurationOnly) {
      const duration = race?.heat_scoring?.finishValue || 0;
      return formatTimerDisplay(duration, {
        ...this.timerFormatOptions,
        subsecondMode: "never",
      });
    }

    if (
      (s === RaceState.NOT_STARTED || s === RaceState.UNKNOWN_STATE) &&
      this._autoStartRemaining <= 0 &&
      this._autoAdvanceRemaining <= 0
    ) {
      return "--";
    }

    const time = this._time || 0;

    if ((s === RaceState.HEAT_OVER || s === RaceState.RACE_OVER) && time <= 0) {
      return formatTimerDisplay(0, {
        ...this.timerFormatOptions,
        subsecondMode:
          this.timerFormatOptions.subsecondMode === "always"
            ? "always"
            : "never",
      });
    }

    const parts = this._timeFormat.split(".");
    const fractionDigits =
      parts.length > 1 ? Number(parts[1].split("-")[1]) : 0;

    const effOptions: TimerFormatOptions = { ...this.timerFormatOptions };
    if (fractionDigits > 0 && effOptions.subsecondMode !== "never") {
      effOptions.subsecondDecimals = fractionDigits;
      if (
        effOptions.subsecondMode === "threshold" &&
        time > (effOptions.subsecondThreshold ?? 10)
      ) {
        effOptions.subsecondMode = "always";
      }
    } else if (
      fractionDigits === 0 &&
      effOptions.subsecondMode === "threshold"
    ) {
      effOptions.subsecondDecimals = 0;
    }

    return formatTimerDisplay(time, effOptions);
  }

  reset(): void {
    if (this.countdownOverlayTimeout) {
      clearTimeout(this.countdownOverlayTimeout);
      this.countdownOverlayTimeout = null;
    }
    this.stopInterpolationLoop();
    this.lastServerTime = 0;
    this.lastServerTimestamp = 0;
    this._time = 0;
    this.previousTime = 0;
    this._autoStartRemaining = 0;
    this._autoAdvanceRemaining = 0;
    this._allowFinishDnfRemaining = 0;
    this._timeFormat = "1.0-0";
    this._showCountdownOverlay = false;
    this._isRestarting = false;
    this._raceState = RaceState.UNKNOWN_STATE;
    this.notifySubscribers();
  }

  private notifySubscribers(): void {
    const formatted = this.formattedTime;
    if (formatted !== this.interpolatedFormattedTimeSubject.value) {
      this.interpolatedFormattedTimeSubject.next(formatted);
    }

    const timeChanged = this._time !== this.timeSubject.value;
    const stateChanged = this._raceState !== this.raceStateSubject.value;
    const formattedChanged = formatted !== this.formattedTimeSubject.value;
    const nextStatus = this.autoStatusLabel;
    const statusChanged = nextStatus !== this.autoStatusLabelSubject.value;
    const nextWarmup = this.isWarmup;
    const warmupChanged = nextWarmup !== this.isWarmupSubject.value;
    const nextCooldown = this.isCooldown;
    const cooldownChanged = nextCooldown !== this.isCooldownSubject.value;
    const nextAllowFinish = this.isAllowFinish;
    const allowFinishChanged =
      nextAllowFinish !== this.isAllowFinishSubject.value;

    const emitUpdates = () => {
      if (timeChanged) {
        this.timeSubject.next(this._time);
      }
      if (stateChanged) {
        this.raceStateSubject.next(this._raceState);
      }
      if (formattedChanged) {
        this.formattedTimeSubject.next(formatted);
      }
      if (statusChanged) {
        this.autoStatusLabelSubject.next(nextStatus);
      }
      if (warmupChanged) {
        this.isWarmupSubject.next(nextWarmup);
      }
      if (cooldownChanged) {
        this.isCooldownSubject.next(nextCooldown);
      }
      if (allowFinishChanged) {
        this.isAllowFinishSubject.next(nextAllowFinish);
      }
    };

    const needsAngularNotification =
      stateChanged ||
      statusChanged ||
      warmupChanged ||
      cooldownChanged ||
      allowFinishChanged ||
      (formattedChanged && !isRacingState(this._raceState));

    if (needsAngularNotification && this.ngZone && !NgZone.isInAngularZone()) {
      this.ngZone.run(emitUpdates);
    } else {
      emitUpdates();
    }
  }
}
