import { fakeAsync, TestBed, tick } from "@angular/core/testing";
import { DataService } from "@app/data.service";
import { AudioConfig } from "@app/models/driver";
import { Settings } from "@app/models/settings";
import { LoggerService } from "@app/services/logger.service";
import { SettingsService } from "@app/services/settings.service";
import {
  globalAudioBufferCache,
  resetGlobalAudioUnlockerForTesting,
  setMobileDeviceForTesting,
} from "@app/utils/audio";

import { AudioService } from "./audio.service";

describe("AudioService", () => {
  let service: AudioService;
  let mockDataService: any;
  let mockSettingsService: any;
  let mockLogger: any;
  let mockSettings: Settings;

  let mockAudioInstance: any;
  let originalAudio: any;
  let originalSpeechSynthesis: any;
  let originalSpeechSynthesisUtterance: any;
  let mockSpeechSynthesis: any;

  beforeEach(() => {
    mockSettings = Object.assign(new Settings(), {
      urgentQueueTtl: 5000,
      calloutSpacing: 500,
    });

    mockDataService = {
      serverUrl: "http://localhost:7070",
    };

    mockSettingsService = {
      getSettings: jasmine
        .createSpy("getSettings")
        .and.returnValue(mockSettings),
    };

    mockLogger = {
      debug: jasmine.createSpy("debug"),
      info: jasmine.createSpy("info"),
      warn: jasmine.createSpy("warn"),
      error: jasmine.createSpy("error"),
    };

    // Mock HTML5 Audio
    mockAudioInstance = {
      play: jasmine.createSpy("play").and.returnValue(Promise.resolve()),
      pause: jasmine.createSpy("pause"),
      load: jasmine.createSpy("load"),
      currentTime: 0,
      onended: null as any,
      onerror: null as any,
      paused: true,
      ended: false,
    };
    originalAudio = window.Audio;
    (window as any).Audio = jasmine
      .createSpy("Audio")
      .and.returnValue(mockAudioInstance);

    // Mock SpeechSynthesis
    const mockVoice = {
      name: "Alex",
      voiceURI: "Alex",
      lang: "en-US",
      default: true,
      localService: true,
    };
    mockSpeechSynthesis = {
      speak: jasmine.createSpy("speak"),
      cancel: jasmine.createSpy("cancel"),
      getVoices: jasmine.createSpy("getVoices").and.returnValue([mockVoice]),
    };
    originalSpeechSynthesis = window.speechSynthesis;
    Object.defineProperty(window, "speechSynthesis", {
      value: mockSpeechSynthesis,
      configurable: true,
      writable: true,
    });

    originalSpeechSynthesisUtterance = (window as any).SpeechSynthesisUtterance;
    (window as any).SpeechSynthesisUtterance =
      class MockSpeechSynthesisUtterance {
        text: string;
        voice: any = null;
        rate = 1;
        pitch = 1;
        volume = 1;
        onend: any = null;
        onerror: any = null;
        constructor(text?: string) {
          this.text = text || "";
        }
      };

    TestBed.configureTestingModule({
      providers: [
        AudioService,
        { provide: DataService, useValue: mockDataService },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: LoggerService, useValue: mockLogger },
      ],
    });

    service = TestBed.inject(AudioService);
  });

  afterEach(() => {
    service.reset();
    (window as any).Audio = originalAudio;
    Object.defineProperty(window, "speechSynthesis", {
      value: originalSpeechSynthesis,
      configurable: true,
      writable: true,
    });
    (window as any).SpeechSynthesisUtterance = originalSpeechSynthesisUtterance;
  });

  describe("isVoiceCallout", () => {
    it("should return false if config is undefined or type is none", () => {
      expect(service.isVoiceCallout("audio.yellowflag", undefined)).toBeFalse();
      expect(
        service.isVoiceCallout("audio.yellowflag", { type: "none" }),
      ).toBeFalse();
    });

    it("should return true for any config of type tts", () => {
      const ttsLap: AudioConfig = { type: "tts", text: "{driver.nickname}" };
      expect(service.isVoiceCallout("driver.lapAudio", ttsLap)).toBeTrue();
      expect(service.isVoiceCallout("random_slot", ttsLap)).toBeTrue();
    });

    it("should return true for verbal announcement slots regardless of preset/tts", () => {
      const presetConfig: AudioConfig = { type: "preset", url: "yellow.wav" };
      expect(
        service.isVoiceCallout("audio.yellowflag", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("audio.seconds_left", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("audio.seconds_left.halfway", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("audio.heat_over", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("audio.race_over", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("audio.min_lap_time", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("audio.drift_lap", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.driftLapAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.penaltyAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.falseStartAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.overallBestLapAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.overallLaneBestLapAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.raceBestLapAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.raceLaneBestLapAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.heatBestLapAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.newRaceLeaderAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.newHeatLeaderAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.pitInAudio", presetConfig),
      ).toBeTrue();
      expect(
        service.isVoiceCallout("driver.fuelAudio", presetConfig),
      ).toBeTrue();
    });

    it("should return false for preset action and effect slots", () => {
      const presetLap: AudioConfig = { type: "preset", url: "default_beep" };
      expect(service.isVoiceCallout("driver.lapAudio", presetLap)).toBeFalse();
      expect(
        service.isVoiceCallout("driver.bestLapAudio", presetLap),
      ).toBeFalse();
      expect(service.isVoiceCallout("audio.countdown", presetLap)).toBeFalse();
    });
  });

  describe("playSfx", () => {
    it("should do nothing if url is empty or undefined", () => {
      service.playSfx("");
      service.playSfx(undefined);
      expect((window as any).Audio).not.toHaveBeenCalled();
    });

    it("should play audio immediately and polyphonically without setting activeVoice", () => {
      mockSettings.masterVolume = 75;
      service.playSfx("default_beep");
      expect((window as any).Audio).toHaveBeenCalledWith(
        "http://localhost:7070/assets/default_beep_Lap_Beep",
      );
      expect(mockAudioInstance.volume).toBe(0.75);
      expect(mockAudioInstance.play).toHaveBeenCalled();
      expect(service.getActiveVoice()).toBeNull();
    });
  });

  describe("preload", () => {
    it("should do nothing if url is empty or undefined", () => {
      service.preload("");
      service.preload(undefined);
      expect((window as any).Audio).not.toHaveBeenCalled();
    });

    it("should create Audio instance, set preload to auto and call load", () => {
      const audio = service.preload("default_countdown_5");
      expect((window as any).Audio).toHaveBeenCalledWith(
        "http://localhost:7070/assets/default_countdown_5_Countdown_5",
      );
      expect(mockAudioInstance.load).toHaveBeenCalled();
      expect(audio).toBe(mockAudioInstance as any);
    });

    it("should return cached Audio instance without re-instantiating", () => {
      service.preload("default_countdown_5");
      (window as any).Audio.calls.reset();
      const cached = service.preload("default_countdown_5");
      expect((window as any).Audio).not.toHaveBeenCalled();
      expect(cached).toBe(mockAudioInstance as any);
    });

    it("should reuse preloaded audio instance in playSfx when paused", () => {
      service.preload("default_countdown_5");
      (window as any).Audio.calls.reset();
      mockAudioInstance.paused = true;
      mockAudioInstance.currentTime = 5;

      const played = service.playSfx("default_countdown_5");
      expect((window as any).Audio).not.toHaveBeenCalled();
      expect(played).toBe(mockAudioInstance as any);
      expect(mockAudioInstance.currentTime).toBe(0);
      expect(mockAudioInstance.play).toHaveBeenCalled();
    });

    it("should reuse preloaded audio instance in playPresetVoice when paused", () => {
      service.preload("w_heat_half.wav");
      (window as any).Audio.calls.reset();
      mockAudioInstance.paused = true;
      mockAudioInstance.currentTime = 5;

      const config: AudioConfig = { type: "preset", url: "w_heat_half.wav" };
      const played = service.playCallout(config, "high");
      expect(played).toBeTrue();
      expect((window as any).Audio).not.toHaveBeenCalled();
      expect(mockAudioInstance.currentTime).toBe(0);
      expect(mockAudioInstance.play).toHaveBeenCalled();
    });

    it("should play preset voice via Web Audio on mobile devices", () => {
      setMobileDeviceForTesting(true);
      try {
        const config: AudioConfig = {
          type: "preset",
          url: "default_yellow_flag",
        };
        const played = service.playCallout(config, "urgent");
        expect(played).toBeTrue();
        expect(service.getActiveVoice()?.priority).toBe("urgent");
      } finally {
        setMobileDeviceForTesting(false);
      }
    });

    it("should play SFX via Web Audio on mobile devices without calling HTMLAudioElement.play()", () => {
      setMobileDeviceForTesting(true);
      try {
        mockAudioInstance.play.calls.reset();
        const played = service.playSfx("default_countdown_5");
        expect(played).toBeTruthy();
        expect(mockAudioInstance.play).not.toHaveBeenCalled();
      } finally {
        setMobileDeviceForTesting(false);
      }
    });

    it("should play cached Web Audio SFX on desktop when AudioContext is running without calling HTMLAudioElement.play()", () => {
      resetGlobalAudioUnlockerForTesting();
      setMobileDeviceForTesting(false);
      const mockSource = {
        buffer: null as any,
        connect: jasmine.createSpy("connect"),
        start: jasmine.createSpy("start"),
      };
      const mockGain = {
        gain: { value: 1 },
        connect: jasmine.createSpy("connect"),
      };
      const mockAudioCtxInstance = {
        state: "running",
        currentTime: 0,
        createBufferSource: jasmine
          .createSpy("createBufferSource")
          .and.returnValue(mockSource),
        createGain: jasmine.createSpy("createGain").and.returnValue(mockGain),
        destination: {},
        close: jasmine.createSpy("close").and.returnValue(Promise.resolve()),
      };
      const originalAudioContext = window.AudioContext;
      (window as any).AudioContext = jasmine
        .createSpy("AudioContext")
        .and.returnValue(mockAudioCtxInstance);

      const dummyBuffer = {} as AudioBuffer;
      globalAudioBufferCache.set(
        "http://localhost:7070/assets/default_countdown_go_Countdown_Go",
        dummyBuffer,
      );

      try {
        mockAudioInstance.play.calls.reset();
        const played = service.playSfx("default_countdown_go");
        expect(played).toBeTruthy();
        expect(mockSource.buffer).toBe(dummyBuffer);
        expect(mockSource.start).toHaveBeenCalledWith(0);
        expect(mockAudioInstance.play).not.toHaveBeenCalled();
      } finally {
        (window as any).AudioContext = originalAudioContext;
        resetGlobalAudioUnlockerForTesting();
      }
    });

    it("should clear preloaded audio cache on reset", () => {
      service.preload("default_countdown_5");
      service.reset();
      (window as any).Audio.calls.reset();

      service.preload("default_countdown_5");
      expect((window as any).Audio).toHaveBeenCalledWith(
        "http://localhost:7070/assets/default_countdown_5_Countdown_5",
      );
    });

    it("should clear preloaded audio cache on clearCache", () => {
      service.preload("default_countdown_5");
      service.clearCache();
      (window as any).Audio.calls.reset();

      service.preload("default_countdown_5");
      expect((window as any).Audio).toHaveBeenCalledWith(
        "http://localhost:7070/assets/default_countdown_5_Countdown_5",
      );
    });
  });

  describe("playCallout - Play, Preempt, or Drop", () => {
    it("should play immediately when channel is idle", () => {
      const config: AudioConfig = { type: "preset", url: "w_heat_half.wav" };
      const played = service.playCallout(config, "high");

      expect(played).toBeTrue();
      expect(service.getActiveVoice()).not.toBeNull();
      expect(service.getActiveVoice()?.priority).toBe("high");
      expect(mockAudioInstance.play).toHaveBeenCalled();
    });

    it("should return false for none or undefined config", () => {
      expect(service.playCallout({ type: "none" }, "high")).toBeFalse();
      expect(service.playCallout(undefined, "high")).toBeFalse();
      expect(
        service.playCallout({ type: "preset", url: "" }, "high"),
      ).toBeFalse();
      expect(
        service.playCallout({ type: "tts", text: "" }, "high"),
      ).toBeFalse();
    });

    it("should drop incoming callout if channel is busy with equal or higher priority", () => {
      const highConfig: AudioConfig = { type: "preset", url: "halfway.wav" };
      expect(service.playCallout(highConfig, "high")).toBeTrue();
      expect(service.getActiveVoice()?.priority).toBe("high");

      // Attempt lower priority
      const normalConfig: AudioConfig = { type: "preset", url: "30sec.wav" };
      expect(service.playCallout(normalConfig, "normal")).toBeFalse();
      expect(service.getActiveVoice()?.priority).toBe("high");
      expect(mockLogger.debug).toHaveBeenCalledWith(
        "Dropping callout due to equal or higher active priority",
      );
      expect(mockLogger.info).toHaveBeenCalledWith(
        jasmine.stringMatching(
          /\[AUDIO\] Dropping callout due to equal or higher active priority/,
        ),
      );

      // Attempt equal priority
      const anotherHigh: AudioConfig = { type: "preset", url: "penalty.wav" };
      expect(service.playCallout(anotherHigh, "high")).toBeFalse();
      expect(service.getActiveVoice()?.priority).toBe("high");
      expect(service.getUrgentQueue().length).toBe(0);
    });

    it("should preempt active callout if incoming callout has higher priority", () => {
      const lowConfig: AudioConfig = { type: "tts", text: "Lap time 5.0" };
      service.playCallout(lowConfig, "low");
      expect(service.getActiveVoice()?.priority).toBe("low");

      const highConfig: AudioConfig = { type: "preset", url: "halfway.wav" };
      service.playCallout(highConfig, "high");

      expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
      expect(service.getActiveVoice()?.priority).toBe("high");
      expect(mockAudioInstance.play).toHaveBeenCalled();
      expect(mockLogger.info).toHaveBeenCalledWith(
        jasmine.stringMatching(
          /\[AUDIO\] Preempting active 'low' voice with higher priority 'high'/,
        ),
      );
      expect(service.getCalloutQueue().length).toBe(0);
    });

    it("should automatically retry TTS callout once after 60ms if interrupted by asynchronous cancel", fakeAsync(() => {
      const lowConfig: AudioConfig = { type: "tts", text: "Lap" };
      const normalConfig: AudioConfig = { type: "tts", text: "P Best Lap" };

      service.playCallout(lowConfig, "low");
      expect(mockSpeechSynthesis.speak).toHaveBeenCalledTimes(1);

      // Preempt with normal priority TTS callout
      service.playCallout(normalConfig, "normal");
      expect(mockSpeechSynthesis.speak).toHaveBeenCalledTimes(2);
      const secondUtterance =
        mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(secondUtterance.text).toBe("P Best Lap");

      // Simulate Chromium firing onerror "interrupted" on the newly queued utterance due to in-flight cancel()
      secondUtterance.onerror({ error: "interrupted" });

      // Active voice should remain held while retry timer is pending
      expect(service.getActiveVoice()?.priority).toBe("normal");

      tick(60);
      expect(mockSpeechSynthesis.speak).toHaveBeenCalledTimes(3);
      const retriedUtterance =
        mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(retriedUtterance.text).toBe("P Best Lap");

      retriedUtterance.onend();
      expect(service.getActiveVoice()).toBeNull();
    }));

    it("should preempt non-urgent sound immediately when URGENT callout arrives", () => {
      const highConfig: AudioConfig = { type: "preset", url: "halfway.wav" };
      service.playCallout(highConfig, "high");
      expect(service.getActiveVoice()?.priority).toBe("high");

      const urgentConfig: AudioConfig = {
        type: "preset",
        url: "yellowflag.wav",
      };
      service.playCallout(urgentConfig, "urgent");

      expect(mockAudioInstance.pause).toHaveBeenCalled();
      expect(service.getActiveVoice()?.priority).toBe("urgent");
      expect(service.getUrgentQueue().length).toBe(0);
    });

    it("should queue URGENT callout when another URGENT callout is actively playing", () => {
      const urgent1: AudioConfig = { type: "preset", url: "yellowflag.wav" };
      service.playCallout(urgent1, "urgent");
      expect(service.getActiveVoice()?.priority).toBe("urgent");

      const urgent2: AudioConfig = { type: "preset", url: "heatover.wav" };
      service.playCallout(urgent2, "urgent");

      expect(service.getUrgentQueue().length).toBe(1);
      expect(service.getUrgentQueue()[0].config.url).toBe("heatover.wav");
    });

    it("should play queued URGENT callout as soon as active URGENT callout finishes", fakeAsync(() => {
      const urgent1: AudioConfig = { type: "preset", url: "yellowflag.wav" };
      const urgent2: AudioConfig = { type: "preset", url: "heatover.wav" };

      service.playCallout(urgent1, "urgent");
      service.playCallout(urgent2, "urgent");
      expect(service.getUrgentQueue().length).toBe(1);

      // Simulate urgent1 ending
      mockAudioInstance.onended();
      expect(service.getActiveVoice()?.priority).toBe("urgent");
      expect(service.getUrgentQueue().length).toBe(0);
    }));

    it("should prune expired items from urgentQueue based on urgentQueueTtl", fakeAsync(() => {
      const urgent1: AudioConfig = { type: "preset", url: "yellowflag.wav" };
      const urgent2: AudioConfig = { type: "preset", url: "heatover.wav" };

      service.playCallout(urgent1, "urgent");
      service.playCallout(urgent2, "urgent");
      expect(service.getUrgentQueue().length).toBe(1);

      // Advance time beyond urgentQueueTtl (5000ms)
      tick(6000);

      // Finish urgent1
      mockAudioInstance.onended();
      // urgent2 was expired, so it should have been pruned
      expect(service.getUrgentQueue().length).toBe(0);
      expect(service.getActiveVoice()).toBeNull();
    }));

    it("should not prune drift lap callouts from urgentQueue when beyond normal urgentQueueTtl", fakeAsync(() => {
      const urgent1: AudioConfig = { type: "preset", url: "yellowflag.wav" };
      const driftAudio: AudioConfig = {
        type: "tts",
        text: "Drift lap for Driver 2",
      };

      service.playCallout(urgent1, "urgent");
      service.playCallout(driftAudio, "urgent", undefined, undefined, {
        eventType: "drift_lap",
      });
      expect(service.getUrgentQueue().length).toBe(1);

      // Advance time beyond normal urgentQueueTtl (5000ms)
      tick(6000);

      // Finish urgent1
      mockAudioInstance.onended();

      // Drift lap should NOT have been pruned and should now be playing
      expect(mockSpeechSynthesis.speak).toHaveBeenCalled();
      const utterance = mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(utterance.text).toBe("Drift lap for Driver 2");
    }));

    it("should play multiple drift lap TTS callouts sequentially from urgentQueue without cancelling each other", () => {
      const driftAudio1: AudioConfig = {
        type: "tts",
        text: "Drift lap for Driver 1",
      };
      const driftAudio2: AudioConfig = {
        type: "tts",
        text: "Drift lap for Driver 2",
      };

      service.playCallout(driftAudio1, "urgent", undefined, undefined, {
        eventType: "drift_lap",
      });
      expect(mockSpeechSynthesis.speak).toHaveBeenCalledTimes(1);
      const utterance1 = mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(utterance1.text).toBe("Drift lap for Driver 1");

      // While driver 1 is speaking, driver 2 drift lap arrives
      service.playCallout(driftAudio2, "urgent", undefined, undefined, {
        eventType: "drift_lap",
      });
      expect(service.getUrgentQueue().length).toBe(1);

      // Finish driver 1
      mockSpeechSynthesis.cancel.calls.reset();
      utterance1.onend();

      // Driver 2 should now be spoken without cancel() being called right before it
      expect(mockSpeechSynthesis.speak).toHaveBeenCalledTimes(2);
      const utterance2 = mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(utterance2.text).toBe("Drift lap for Driver 2");
      expect(mockSpeechSynthesis.cancel).not.toHaveBeenCalled();
    });

    it("should preempt active urgent preset and urgent TTS immediately when critical callout arrives", () => {
      const urgentPreset: AudioConfig = { type: "preset", url: "yellow.wav" };
      service.playCallout(urgentPreset, "urgent");
      expect(service.getActiveVoice()?.priority).toBe("urgent");

      const criticalTts: AudioConfig = { type: "tts", text: "Min lap time" };
      service.playCallout(criticalTts, "critical");

      expect(mockAudioInstance.pause).toHaveBeenCalled();
      expect(service.getActiveVoice()?.priority).toBe("critical");
      expect(service.getUrgentQueue().length).toBe(0);
      expect(mockSpeechSynthesis.speak).toHaveBeenCalled();

      // Now active is critical TTS; finish it and test critical preset preempting urgent TTS
      const critUtt = mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      critUtt.onend();
      service.reset();

      const urgentTts: AudioConfig = { type: "tts", text: "Yellow flag" };
      service.playCallout(urgentTts, "urgent");
      expect(service.getActiveVoice()?.priority).toBe("urgent");

      const criticalPreset: AudioConfig = {
        type: "preset",
        url: "minlap.wav",
      };
      service.playCallout(criticalPreset, "critical");

      expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
      expect(service.getActiveVoice()?.priority).toBe("critical");
      expect(service.getUrgentQueue().length).toBe(0);
    });

    it("should queue incoming urgent preset behind active critical TTS instead of playing concurrently", () => {
      const criticalTts: AudioConfig = { type: "tts", text: "Min lap time" };
      service.playCallout(criticalTts, "critical");
      expect(service.getActiveVoice()?.priority).toBe("critical");

      const urgentPreset: AudioConfig = { type: "preset", url: "yellow.wav" };
      service.playCallout(urgentPreset, "urgent");

      expect(mockAudioInstance.play).not.toHaveBeenCalled();
      expect(service.getActiveVoice()?.priority).toBe("critical");
      expect(service.getUrgentQueue().length).toBe(1);
      expect(service.getUrgentQueue()[0].priority).toBe("urgent");
    });

    it("should drain queued critical callout ahead of queued urgent callouts", fakeAsync(() => {
      const activeCritical: AudioConfig = {
        type: "preset",
        url: "minlap1.wav",
      };
      const queuedUrgent: AudioConfig = { type: "preset", url: "yellow.wav" };
      const queuedCritical: AudioConfig = {
        type: "preset",
        url: "minlap2.wav",
      };

      service.playCallout(activeCritical, "critical");
      service.playCallout(queuedUrgent, "urgent");
      service.playCallout(queuedCritical, "critical");

      expect(service.getUrgentQueue().length).toBe(2);
      expect(service.getUrgentQueue()[0].priority).toBe("critical");
      expect(service.getUrgentQueue()[1].priority).toBe("urgent");

      // Finish active critical -> queuedCritical should play first
      mockAudioInstance.onended();
      expect(service.getActiveVoice()?.priority).toBe("critical");
      expect(service.getUrgentQueue().length).toBe(1);
      expect(service.getUrgentQueue()[0].priority).toBe("urgent");
    }));

    it("should allow critical callout to break through cadence cooldown", fakeAsync(() => {
      const highConfig: AudioConfig = { type: "preset", url: "halfway.wav" };
      service.playCallout(highConfig, "high");
      mockAudioInstance.onended();
      expect(service.isCoolingDown()).toBeTrue();

      const criticalConfig: AudioConfig = {
        type: "preset",
        url: "minlap.wav",
      };
      const played = service.playCallout(criticalConfig, "critical");

      expect(played).toBeTrue();
      expect(service.isCoolingDown()).toBeFalse();
      expect(service.getActiveVoice()?.priority).toBe("critical");
    }));
  });

  describe("Cadence Spacing (Option B)", () => {
    it("should enter cadence cooldown after a voice callout finishes", fakeAsync(() => {
      const config: AudioConfig = { type: "preset", url: "halfway.wav" };
      service.playCallout(config, "high");

      mockAudioInstance.onended();
      expect(service.getActiveVoice()).toBeNull();
      expect(service.isCoolingDown()).toBeTrue();

      // Advance past calloutSpacing (500ms)
      tick(500);
      expect(service.isCoolingDown()).toBeFalse();
    }));

    it("should drop non-urgent callout during cadence cooldown", fakeAsync(() => {
      const config: AudioConfig = { type: "preset", url: "halfway.wav" };
      service.playCallout(config, "high");
      mockAudioInstance.onended();

      expect(service.isCoolingDown()).toBeTrue();

      const incoming: AudioConfig = { type: "preset", url: "30sec.wav" };
      service.playCallout(incoming, "normal");

      expect(service.getActiveVoice()).toBeNull();
      expect(mockLogger.debug).toHaveBeenCalledWith(
        "Dropping non-urgent callout during cadence pause",
      );
      expect(mockLogger.info).toHaveBeenCalledWith(
        jasmine.stringMatching(
          /\[AUDIO\] Dropping callout during cadence pause \(500ms spacing cooldown\)/,
        ),
      );

      tick(500);
      expect(service.isCoolingDown()).toBeFalse();
    }));

    it("should allow URGENT callout to break through cadence cooldown immediately", fakeAsync(() => {
      const config: AudioConfig = { type: "preset", url: "halfway.wav" };
      service.playCallout(config, "high");
      mockAudioInstance.onended();

      expect(service.isCoolingDown()).toBeTrue();

      const urgent: AudioConfig = { type: "preset", url: "yellowflag.wav" };
      service.playCallout(urgent, "urgent");

      expect(service.isCoolingDown()).toBeFalse();
      expect(service.getActiveVoice()?.priority).toBe("urgent");
    }));
  });

  describe("TTS Speech Callouts", () => {
    it("should interpolate context and speak utterance", () => {
      const config: AudioConfig = {
        type: "tts",
        text: "Driver {driver.nickname} lap {driver.lapCount}",
      };
      const context = {
        driver: { nickname: "Speedy", lapCount: 12 },
      };

      service.playCallout(config, "low", context);

      expect(mockSpeechSynthesis.speak).toHaveBeenCalled();
      const calledUtterance =
        mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(calledUtterance.text).toBe("Driver Speedy lap 12");
      expect(service.getActiveVoice()?.priority).toBe("low");
    });

    it("should apply configured TTS settings to utterance", () => {
      mockSettings.ttsVoice = "Alex";
      mockSettings.ttsRate = 1.5;
      mockSettings.ttsPitch = 0.8;
      mockSettings.ttsVolume = 80;

      const config: AudioConfig = {
        type: "tts",
        text: "Green flag",
      };

      service.playCallout(config, "normal");

      expect(mockSpeechSynthesis.speak).toHaveBeenCalled();
      const calledUtterance =
        mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(calledUtterance.text).toBe("Green flag");
      expect(calledUtterance.rate).toBe(1.5);
      expect(calledUtterance.pitch).toBe(0.8);
      expect(calledUtterance.volume).toBe(0.8);
      expect(calledUtterance.voice).toBeDefined();
      expect(calledUtterance.voice?.name).toBe("Alex");
    });

    it("should preview TTS with specified parameters", () => {
      service.previewTTS("Test message", "Alex", 1.25, 1.2, 50);

      expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
      expect(mockSpeechSynthesis.speak).toHaveBeenCalled();
      const calledUtterance =
        mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(calledUtterance.text).toBe("Test message");
      expect(calledUtterance.rate).toBe(1.25);
      expect(calledUtterance.pitch).toBe(1.2);
      expect(calledUtterance.volume).toBe(0.5);
      expect(calledUtterance.voice).toBeDefined();
      expect(calledUtterance.voice?.name).toBe("Alex");
    });

    it("should scale TTS utterance volume by masterVolume and ttsVolume", () => {
      service.previewTTS("Test message", "Alex", 1.0, 1.0, 50, 80);

      const calledUtterance =
        mockSpeechSynthesis.speak.calls.mostRecent().args[0];
      expect(calledUtterance.volume).toBeCloseTo(0.4, 2);
    });

    it("should return masterVolume setting and respect override", () => {
      mockSettings.masterVolume = 75;
      expect(service.getMasterVolume()).toBe(75);
      expect(service.getMasterVolume(40)).toBe(40);
    });

    it("should match voices by voiceURI or case-insensitively", () => {
      const mockVoice1 = {
        name: "Google US English",
        voiceURI: "google-us",
      } as any;
      mockSpeechSynthesis.getVoices.and.returnValue([mockVoice1]);
      (service as any).cachedVoices = [mockVoice1];

      const utterance = new SpeechSynthesisUtterance("Hello");
      service.applyTtsSettingsToUtterance(utterance, "google-us");
      expect(utterance.voice).toBe(mockVoice1);

      const utterance2 = new SpeechSynthesisUtterance("Hello");
      service.applyTtsSettingsToUtterance(utterance2, "google us english");
      expect(utterance2.voice).toBe(mockVoice1);
    });

    it("should resume speech synthesis if paused before speaking", () => {
      mockSpeechSynthesis.paused = true;
      mockSpeechSynthesis.resume = jasmine.createSpy("resume");

      service.previewTTS("Test message");
      expect(mockSpeechSynthesis.resume).toHaveBeenCalled();
    });

    it("should return cached voices from getVoices when speechSynthesis has no voices", () => {
      mockSpeechSynthesis.getVoices.and.returnValue([]);
      const voices = [{ name: "Samantha", voiceURI: "samantha" }] as any[];
      (service as any).cachedVoices = voices;

      const result = service.getVoices();
      expect(result).toEqual(voices);
    });

    it("should not speak whitespace or empty interpolated text", () => {
      mockSpeechSynthesis.speak.calls.reset();
      service.playCallout({ type: "tts", text: "   " }, "normal");
      expect(mockSpeechSynthesis.speak).not.toHaveBeenCalled();

      service.previewTTS("   ");
      expect(mockSpeechSynthesis.speak).not.toHaveBeenCalled();
    });

    it("should leave utterance.voice unset when voiceName is empty so browser uses native default voice", () => {
      const remoteVoice = {
        name: "Google US English",
        voiceURI: "google-us",
        lang: "en-US",
        localService: false,
        default: true,
      } as any;
      const localVoice = {
        name: "Samantha",
        voiceURI: "samantha",
        lang: "en-US",
        localService: true,
        default: false,
      } as any;
      mockSpeechSynthesis.getVoices.and.returnValue([remoteVoice, localVoice]);
      (service as any).cachedVoices = [remoteVoice, localVoice];

      const utterance = new SpeechSynthesisUtterance("Hello");
      service.applyTtsSettingsToUtterance(utterance, "");
      expect(utterance.voice).toBeNull();
      expect(utterance.lang).toBe("en-US");
    });

    it("should unjam speech synthesis by canceling if speaking is true but no active voice", () => {
      mockSpeechSynthesis.speaking = true;
      mockSpeechSynthesis.cancel.calls.reset();

      service.previewTTS("Test unjam message");
      expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
    });

    it("should cancel stuck speechSynthesis before speaking new TTS callout when speaking or pending is true", () => {
      mockSpeechSynthesis.speaking = true;
      mockSpeechSynthesis.cancel.calls.reset();

      service.playCallout({ type: "tts", text: "Lap" }, "low");
      expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
      expect(mockSpeechSynthesis.speak).toHaveBeenCalled();
    });

    it("should release stale TTS activeVoice when speechSynthesis is no longer speaking or pending", fakeAsync(() => {
      service.playCallout({ type: "tts", text: "New Leader" }, "high");
      expect(service.getActiveVoice()?.priority).toBe("high");

      tick(300);
      mockSpeechSynthesis.speaking = false;
      mockSpeechSynthesis.pending = false;
      mockSpeechSynthesis.paused = false;

      // Incoming low-priority lap callout should succeed because previous TTS finished without firing onend
      const played = service.playCallout({ type: "tts", text: "Lap" }, "low");
      expect(played).toBeTrue();
      expect(service.getActiveVoice()?.priority).toBe("low");

      service.reset();
    }));

    it("should align utterance.lang with voice.lang when voice specifies locale", () => {
      const germanVoice = {
        name: "Anna",
        voiceURI: "anna-de",
        lang: "de-DE",
      } as any;
      mockSpeechSynthesis.getVoices.and.returnValue([germanVoice]);
      (service as any).cachedVoices = [germanVoice];

      const utterance = new SpeechSynthesisUtterance("Hallo");
      service.applyTtsSettingsToUtterance(utterance, "anna-de");
      expect(utterance.lang).toBe("de-DE");
    });

    it("should cancel speech synthesis when safety timeout triggers", fakeAsync(() => {
      mockSpeechSynthesis.cancel.calls.reset();
      service.playCallout(
        { type: "tts", text: "Test message timeout" },
        "normal",
      );
      expect(service.getActiveVoice()).not.toBeNull();

      tick(12000);
      expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
      expect(service.getActiveVoice()).toBeNull();
    }));

    it("should trigger resume via startWatchdog when paused and onstart has not fired after 1000ms", fakeAsync(() => {
      mockSpeechSynthesis.paused = true;
      mockSpeechSynthesis.resume = jasmine.createSpy("resume");
      service.playCallout(
        { type: "tts", text: "Test start watchdog" },
        "normal",
      );

      tick(1100);
      expect(mockSpeechSynthesis.resume).toHaveBeenCalled();

      // Clean up safety timeout
      tick(10000);
    }));
  });

  describe("stopVoice and reset", () => {
    it("should stop active voice and clear queue on reset", () => {
      const urgent1: AudioConfig = { type: "preset", url: "yellow.wav" };
      const urgent2: AudioConfig = { type: "preset", url: "heatover.wav" };
      service.playCallout(urgent1, "urgent");
      service.playCallout(urgent2, "urgent");

      expect(service.getActiveVoice()).not.toBeNull();
      expect(service.getUrgentQueue().length).toBe(1);

      service.reset();
      expect(mockAudioInstance.pause).toHaveBeenCalled();
      expect(service.getActiveVoice()).toBeNull();
      expect(service.getUrgentQueue().length).toBe(0);
      expect(service.isCoolingDown()).toBeFalse();
    });

    it("should pause and clear activeAudioElement on stopVoice()", () => {
      const urgent: AudioConfig = { type: "preset", url: "yellow.wav" };
      service.playCallout(urgent, "urgent");
      expect((service as any).activeAudioElement).toBe(mockAudioInstance);

      service.stopVoice();
      expect(mockAudioInstance.pause).toHaveBeenCalled();
      expect((service as any).activeAudioElement).toBeNull();
      expect(service.getActiveVoice()).toBeNull();
    });

    it("should cancel activeUtterance and speech synthesis on stopVoice()", () => {
      const tts: AudioConfig = { type: "tts", text: "Caution on track" };
      service.playCallout(tts, "urgent");
      expect((service as any).activeUtterance).not.toBeNull();

      service.stopVoice();
      expect(mockSpeechSynthesis.cancel).toHaveBeenCalled();
      expect((service as any).activeUtterance).toBeNull();
      expect(service.getActiveVoice()).toBeNull();
    });

    it("should release activeVoice when dynamic watchdog trips on stalled audio", fakeAsync(() => {
      const urgent: AudioConfig = { type: "preset", url: "yellow.wav" };
      service.playCallout(urgent, "urgent");
      expect(service.getActiveVoice()).not.toBeNull();

      mockAudioInstance.duration = 2.0;
      if (mockAudioInstance.onloadedmetadata) {
        mockAudioInstance.onloadedmetadata();
      }

      // Fast forward past dynamic watchdog (2.0 * 1000 + 1500 = 3500ms)
      tick(4000);

      expect(service.getActiveVoice()).toBeNull();
      expect((service as any).activeAudioElement).toBeNull();
    }));
  });

  describe("Relevance Filtering and Page Scoping", () => {
    it("should allow all sounds when relevanceFilter is null", () => {
      service.setRelevanceFilter(null);
      expect(service.isSoundRelevant({ widgetType: "countdown" })).toBeTrue();
      expect(service.isSoundRelevant({ widgetType: "timer" })).toBeTrue();
      expect(service.isSoundRelevant({ widgetType: "flag" })).toBeTrue();
      expect(service.isSoundRelevant({ widgetType: "race-state" })).toBeTrue();
      expect(
        service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 1,
          driverId: "d1",
        }),
      ).toBeTrue();
      expect(service.isSoundRelevant()).toBeTrue();
    });

    it("should correctly filter countdown audio", () => {
      service.setRelevanceFilter({
        driverAudioMode: "all",
        allowCountdown: false,
      });
      expect(service.isSoundRelevant({ widgetType: "countdown" })).toBeFalse();

      service.setRelevanceFilter({
        driverAudioMode: "all",
        allowCountdown: true,
      });
      expect(service.isSoundRelevant({ widgetType: "countdown" })).toBeTrue();
    });

    it("should correctly filter timer audio", () => {
      service.setRelevanceFilter({
        driverAudioMode: "all",
        allowTimer: false,
      });
      expect(service.isSoundRelevant({ widgetType: "timer" })).toBeFalse();

      service.setRelevanceFilter({
        driverAudioMode: "all",
        allowTimer: true,
      });
      expect(service.isSoundRelevant({ widgetType: "timer" })).toBeTrue();
    });

    it("should correctly filter race state audio", () => {
      service.setRelevanceFilter({
        driverAudioMode: "all",
        allowRaceState: false,
      });
      expect(service.isSoundRelevant({ widgetType: "flag" })).toBeFalse();
      expect(service.isSoundRelevant({ widgetType: "race-state" })).toBeFalse();

      service.setRelevanceFilter({
        driverAudioMode: "all",
        allowRaceState: true,
      });
      expect(service.isSoundRelevant({ widgetType: "flag" })).toBeTrue();
      expect(service.isSoundRelevant({ widgetType: "race-state" })).toBeTrue();
    });

    it("should correctly filter driver audio in mode 'none'", () => {
      service.setRelevanceFilter({
        driverAudioMode: "none",
        allowCountdown: true,
        allowTimer: true,
        allowRaceState: true,
      });
      expect(
        service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 0,
          driverId: "d1",
        }),
      ).toBeFalse();
      expect(service.isSoundRelevant({ laneIndex: 0 })).toBeFalse();
      expect(service.isSoundRelevant({ driverId: "d1" })).toBeFalse();
    });

    it("should correctly filter driver audio in mode 'scoped'", () => {
      service.setRelevanceFilter({
        driverAudioMode: "scoped",
        allowedLanes: new Set([1]),
        allowedDriverIds: new Set(["driver-123"]),
      });

      // Allowed lane
      expect(
        service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 1,
          driverId: "other",
        }),
      ).toBeTrue();

      // Allowed driver
      expect(
        service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 2,
          driverId: "driver-123",
        }),
      ).toBeTrue();

      // Disallowed lane and driver
      expect(
        service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 0,
          driverId: "driver-999",
        }),
      ).toBeFalse();
    });

    it("should drop playSfx early when sound is not relevant", () => {
      service.setRelevanceFilter({
        driverAudioMode: "all",
        allowCountdown: false,
      });

      const result = service.playSfx("beep.wav", { widgetType: "countdown" });
      expect(result).toBeUndefined();
      expect((window as any).Audio).not.toHaveBeenCalled();
      expect(mockLogger.debug).toHaveBeenCalledWith(
        "Dropping SFX: not relevant to current UI page",
        { widgetType: "countdown" },
      );
    });

    it("should drop playCallout early when sound is not relevant", () => {
      service.setRelevanceFilter({
        driverAudioMode: "scoped",
        allowedLanes: new Set([0]),
      });

      const config: AudioConfig = { type: "preset", url: "lap.wav" };
      const result = service.playCallout(config, "high", undefined, undefined, {
        widgetType: "lane-view",
        laneIndex: 1,
      });

      expect(result).toBeFalse();
      expect(service.getActiveVoice()).toBeNull();
      expect(mockLogger.debug).toHaveBeenCalledWith(
        "Dropping callout: not relevant to current UI page",
        { widgetType: "lane-view", laneIndex: 1 },
      );
    });

    it("should support independent isolated instances for per-page audio engines", () => {
      const page1Service = new AudioService(
        mockDataService,
        mockSettingsService,
        mockLogger,
      );
      const page2Service = new AudioService(
        mockDataService,
        mockSettingsService,
        mockLogger,
      );

      page1Service.setRelevanceFilter({
        driverAudioMode: "scoped",
        allowedLanes: new Set([0]),
      });
      page2Service.setRelevanceFilter({
        driverAudioMode: "scoped",
        allowedLanes: new Set([1]),
      });

      // Page 1 plays lane 0, drops lane 1
      expect(
        page1Service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 0,
        }),
      ).toBeTrue();
      expect(
        page1Service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 1,
        }),
      ).toBeFalse();

      // Page 2 plays lane 1, drops lane 0
      expect(
        page2Service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 1,
        }),
      ).toBeTrue();
      expect(
        page2Service.isSoundRelevant({
          widgetType: "lane-view",
          laneIndex: 0,
        }),
      ).toBeFalse();

      page1Service.ngOnDestroy();
      page2Service.ngOnDestroy();
    });
  });

  describe("Sequential Callout Queueing", () => {
    it("should play immediately if channel is idle and not cooling down", () => {
      const config: AudioConfig = { type: "preset", url: "callout1.wav" };
      const res = service.queueCallout(config, "normal");
      expect(res).toBeTrue();
      expect(service.getActiveVoice()).not.toBeNull();
      expect(service.getCalloutQueue().length).toBe(0);
    });

    it("should enqueue callout when channel is actively speaking", () => {
      const callout1: AudioConfig = { type: "preset", url: "callout1.wav" };
      const callout2: AudioConfig = { type: "preset", url: "callout2.wav" };

      service.playCallout(callout1, "normal");
      const res = service.queueCallout(callout2, "normal");

      expect(res).toBeTrue();
      expect(service.getCalloutQueue().length).toBe(1);
      expect(service.getCalloutQueue()[0].config.url).toBe("callout2.wav");
    });

    it("should play queued callout after active callout ends and cadence spacing cooldown completes", fakeAsync(() => {
      const callout1: AudioConfig = { type: "preset", url: "callout1.wav" };
      const callout2: AudioConfig = { type: "preset", url: "callout2.wav" };

      service.playCallout(callout1, "normal");
      service.queueCallout(callout2, "normal");
      expect(service.getCalloutQueue().length).toBe(1);

      // Finish callout1
      mockAudioInstance.onended();
      expect(service.isCoolingDown()).toBeTrue();
      expect(service.getActiveVoice()).toBeNull();

      // Cadence pause completes (default 500ms)
      tick(500);
      expect(service.isCoolingDown()).toBeFalse();
      expect(service.getActiveVoice()).not.toBeNull();
      expect(service.getCalloutQueue().length).toBe(0);

      // Finish callout2
      mockAudioInstance.onended();
      tick(500);
      expect(service.getActiveVoice()).toBeNull();
    }));

    it("should clear calloutQueue on stopVoice and reset", () => {
      const callout1: AudioConfig = { type: "preset", url: "callout1.wav" };
      const callout2: AudioConfig = { type: "preset", url: "callout2.wav" };

      service.playCallout(callout1, "normal");
      service.queueCallout(callout2, "normal");
      expect(service.getCalloutQueue().length).toBe(1);

      service.stopVoice();
      expect(service.getCalloutQueue().length).toBe(0);

      service.playCallout(callout1, "normal");
      service.queueCallout(callout2, "normal");
      expect(service.getCalloutQueue().length).toBe(1);

      service.reset();
      expect(service.getCalloutQueue().length).toBe(0);
    });

    it("should replace older queued callout for the same laneIndex with newer callout", () => {
      const activeCallout: AudioConfig = { type: "preset", url: "active.wav" };
      service.playCallout(activeCallout, "normal");

      const lap2Callout: AudioConfig = { type: "tts", text: "3.45" };
      const lap3Callout: AudioConfig = { type: "tts", text: "3.21" };

      service.queueCallout(lap2Callout, "low", undefined, undefined, {
        widgetType: "lane-view",
        laneIndex: 1,
      });
      expect(service.getCalloutQueue().length).toBe(1);
      expect(service.getCalloutQueue()[0].config.text).toBe("3.45");

      service.queueCallout(lap3Callout, "low", undefined, undefined, {
        widgetType: "lane-view",
        laneIndex: 1,
      });
      expect(service.getCalloutQueue().length).toBe(1);
      expect(service.getCalloutQueue()[0].config.text).toBe("3.21");
    });

    it("should replace older queued callout for the same driverId with newer callout", () => {
      const activeCallout: AudioConfig = { type: "preset", url: "active.wav" };
      service.playCallout(activeCallout, "normal");

      const lap2Callout: AudioConfig = { type: "tts", text: "3.45" };
      const lap3Callout: AudioConfig = { type: "tts", text: "3.21" };

      service.queueCallout(lap2Callout, "low", undefined, undefined, {
        widgetType: "lane-view",
        driverId: "driver-123",
      });
      expect(service.getCalloutQueue().length).toBe(1);
      expect(service.getCalloutQueue()[0].config.text).toBe("3.45");

      service.queueCallout(lap3Callout, "low", undefined, undefined, {
        widgetType: "lane-view",
        driverId: "driver-123",
      });
      expect(service.getCalloutQueue().length).toBe(1);
      expect(service.getCalloutQueue()[0].config.text).toBe("3.21");
    });

    it("should replace older queued callout for the same widgetType timer or countdown with newer callout", () => {
      const activeCallout: AudioConfig = { type: "preset", url: "active.wav" };
      service.playCallout(activeCallout, "urgent");

      const timer15Callout: AudioConfig = {
        type: "tts",
        text: "15 seconds remaining",
      };
      const timer10Callout: AudioConfig = {
        type: "tts",
        text: "10 seconds remaining",
      };

      service.queueCallout(timer15Callout, "high", undefined, undefined, {
        widgetType: "timer",
      });
      expect(service.getCalloutQueue().length).toBe(1);
      expect(service.getCalloutQueue()[0].config.text).toBe(
        "15 seconds remaining",
      );

      service.queueCallout(timer10Callout, "high", undefined, undefined, {
        widgetType: "timer",
      });
      expect(service.getCalloutQueue().length).toBe(1);
      expect(service.getCalloutQueue()[0].config.text).toBe(
        "10 seconds remaining",
      );
    });

    it("should sort queued callouts with higher priority first", () => {
      const activeCallout: AudioConfig = { type: "preset", url: "active.wav" };
      service.playCallout(activeCallout, "urgent");

      const lowCallout: AudioConfig = { type: "tts", text: "3.45" };
      const highCallout: AudioConfig = { type: "tts", text: "New Race Leader" };

      service.queueCallout(lowCallout, "low", undefined, undefined, {
        widgetType: "lane-view",
        laneIndex: 0,
      });
      service.queueCallout(highCallout, "high", undefined, undefined, {
        widgetType: "lane-view",
        laneIndex: 1,
      });

      const queue = service.getCalloutQueue();
      expect(queue.length).toBe(2);
      expect(queue[0].config.text).toBe("New Race Leader");
      expect(queue[0].priority).toBe("high");
      expect(queue[1].config.text).toBe("3.45");
      expect(queue[1].priority).toBe("low");
    });

    it("should preempt lower-priority active voice if higher priority callout is queued", () => {
      const lowCallout: AudioConfig = { type: "preset", url: "low.wav" };
      service.playCallout(lowCallout, "low");
      expect(service.getActiveVoice()?.priority).toBe("low");

      const highCallout: AudioConfig = { type: "preset", url: "high.wav" };
      service.queueCallout(highCallout, "high");

      expect(service.getActiveVoice()?.priority).toBe("high");
    });

    it("should break through cadence cooldown if urgent callout is queued", fakeAsync(() => {
      const callout1: AudioConfig = { type: "preset", url: "callout1.wav" };
      service.playCallout(callout1, "normal");
      mockAudioInstance.onended();
      expect(service.isCoolingDown()).toBeTrue();

      const urgentCallout: AudioConfig = { type: "preset", url: "urgent.wav" };
      service.queueCallout(urgentCallout, "urgent");

      expect(service.isCoolingDown()).toBeFalse();
      expect(service.getActiveVoice()?.priority).toBe("urgent");
    }));

    it("should break through cadence cooldown if high priority callout arrives", fakeAsync(() => {
      const callout1: AudioConfig = { type: "preset", url: "callout1.wav" };
      service.playCallout(callout1, "normal");
      mockAudioInstance.onended();
      expect(service.isCoolingDown()).toBeTrue();

      const halfwayCallout: AudioConfig = {
        type: "preset",
        url: "halfway.wav",
      };
      service.playCallout(halfwayCallout, "high");

      expect(service.isCoolingDown()).toBeFalse();
      expect(service.getActiveVoice()?.priority).toBe("high");
    }));

    it("should break through cadence cooldown if high priority callout is queued when no voice is speaking", fakeAsync(() => {
      const callout1: AudioConfig = { type: "preset", url: "callout1.wav" };
      service.playCallout(callout1, "normal");
      mockAudioInstance.onended();
      expect(service.isCoolingDown()).toBeTrue();

      const halfwayCallout: AudioConfig = {
        type: "preset",
        url: "halfway.wav",
      };
      service.queueCallout(halfwayCallout, "high");

      expect(service.isCoolingDown()).toBeFalse();
      expect(service.getActiveVoice()?.priority).toBe("high");
    }));

    it("should stop and not re-enqueue a lower-priority active callout when preempted by a higher-priority sound", fakeAsync(() => {
      const lapCallout: AudioConfig = { type: "tts", text: "4.356" };
      service.queueCallout(lapCallout, "low", undefined, undefined, {
        widgetType: "lane-view",
        laneIndex: 1,
      });
      expect(service.getActiveVoice()?.priority).toBe("low");

      // Timed halfway announcement arrives with high priority
      const halfwayCallout: AudioConfig = {
        type: "preset",
        url: "halfway.wav",
      };
      service.playCallout(halfwayCallout, "high");

      // Active voice is now halfway, and the preempted lower-priority callout is not re-enqueued
      expect(service.getActiveVoice()?.priority).toBe("high");
      expect(service.getCalloutQueue().length).toBe(0);

      // Halfway announcement ends
      mockAudioInstance.onended();
      expect(service.isCoolingDown()).toBeTrue();

      // Cadence cooldown expires (500ms)
      tick(500);

      // Channel is now idle; preempted callout was stopped and simply does not play
      expect(service.getActiveVoice()).toBeNull();
    }));

    it("should log debug instead of error when voice preset playback is aborted or paused", fakeAsync(() => {
      const abortError = new Error(
        "The play() request was interrupted by a call to pause().",
      );
      abortError.name = "AbortError";
      mockAudioInstance.play = jasmine
        .createSpy("play")
        .and.returnValue(Promise.reject(abortError));

      const config: AudioConfig = { type: "preset", url: "w_heat_half.wav" };
      service.playCallout(config, "high");
      tick();
      tick(500);

      expect(mockLogger.debug).toHaveBeenCalledWith(
        "Voice preset playback aborted or paused",
        abortError.message,
      );
      expect(mockLogger.error).not.toHaveBeenCalledWith(
        "Voice preset playback failed",
        jasmine.anything(),
      );
    }));

    it("should log error when voice preset playback fails with unexpected error", fakeAsync(() => {
      const genericError = new Error("Decoding error");
      mockAudioInstance.play = jasmine
        .createSpy("play")
        .and.returnValue(Promise.reject(genericError));

      const config: AudioConfig = { type: "preset", url: "w_heat_half.wav" };
      service.playCallout(config, "high");
      tick();
      tick(500);

      expect(mockLogger.error).toHaveBeenCalledWith(
        "Voice preset playback failed",
        genericError,
      );
    }));

    it("should log debug instead of error when SFX playback is aborted or paused", fakeAsync(() => {
      const abortError = new Error("Interrupted by pause");
      abortError.name = "AbortError";
      mockAudioInstance.play = jasmine
        .createSpy("play")
        .and.returnValue(Promise.reject(abortError));

      service.playSfx("default_countdown_5");
      tick();

      expect(mockLogger.debug).toHaveBeenCalledWith(
        "SFX playback aborted or paused",
        abortError.message,
      );
      expect(mockLogger.error).not.toHaveBeenCalledWith(
        "Error playing SFX",
        jasmine.anything(),
      );
    }));
  });

  describe("Audio Unlocking Delegation", () => {
    beforeEach(() => {
      resetGlobalAudioUnlockerForTesting();
    });

    afterEach(() => {
      resetGlobalAudioUnlockerForTesting();
    });

    it("should correctly report whether audio is unlocked", () => {
      expect(service.isAudioUnlocked()).toBeFalse();
      service.unlockAudio();
      expect(service.isAudioUnlocked()).toBeTrue();
    });
  });

  describe("scheduleSfx", () => {
    beforeEach(() => {
      resetGlobalAudioUnlockerForTesting();
    });

    afterEach(() => {
      resetGlobalAudioUnlockerForTesting();
    });

    it("should schedule via Web Audio buffer cache when AudioContext is running", () => {
      const mockSource = {
        buffer: null as any,
        connect: jasmine.createSpy("connect"),
        start: jasmine.createSpy("start"),
        stop: jasmine.createSpy("stop"),
        disconnect: jasmine.createSpy("disconnect"),
      };
      const mockGain = {
        gain: { value: 1 },
        connect: jasmine.createSpy("connect"),
      };
      const mockAudioCtxInstance = {
        state: "running",
        currentTime: 2.0,
        createBufferSource: jasmine
          .createSpy("createBufferSource")
          .and.returnValue(mockSource),
        createGain: jasmine.createSpy("createGain").and.returnValue(mockGain),
        destination: {},
        close: jasmine.createSpy("close").and.returnValue(Promise.resolve()),
      };
      const originalAudioContext = window.AudioContext;
      (window as any).AudioContext = jasmine
        .createSpy("AudioContext")
        .and.returnValue(mockAudioCtxInstance);

      globalAudioBufferCache.set(
        "http://localhost:7070/assets/go.wav",
        {} as AudioBuffer,
      );

      try {
        const handle = service.scheduleSfx(
          "http://localhost:7070/assets/go.wav",
          400,
          { widgetType: "countdown" },
        );
        expect(handle).not.toBeNull();
        expect(mockSource.start).toHaveBeenCalledWith(2.4);

        handle!.cancel();
        expect(mockSource.stop).toHaveBeenCalled();
      } finally {
        (window as any).AudioContext = originalAudioContext;
      }
    });

    it("should fall back to timer-based playSfx when buffer is not cached and cancel cleanly", fakeAsync(() => {
      const playSpy = spyOn(service, "playSfx");
      const handle = service.scheduleSfx("default_countdown_go", 300, {
        widgetType: "countdown",
      });
      expect(handle).not.toBeNull();

      tick(200);
      expect(playSpy).not.toHaveBeenCalled();

      tick(100);
      expect(playSpy).toHaveBeenCalledWith("default_countdown_go", {
        widgetType: "countdown",
      });

      playSpy.calls.reset();
      const cancelledHandle = service.scheduleSfx("default_countdown_go", 300, {
        widgetType: "countdown",
      });
      cancelledHandle!.cancel();
      tick(400);
      expect(playSpy).not.toHaveBeenCalled();
    }));
  });
});
