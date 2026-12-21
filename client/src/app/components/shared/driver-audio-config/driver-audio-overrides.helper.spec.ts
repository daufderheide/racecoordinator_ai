import { AudioConfig } from "@app/models/driver";

import {
  applyDriverAudioOverrideChange,
  countDriverAudioOverrides,
  mergeDriverAudioOverrides,
  normalizeDriverAudioOverrides,
  resetTargetDriverAudioOverrides,
  setAllTargetDriverAudioOverridesToNone,
  updateTargetDriverAudioOverride,
} from "./driver-audio-overrides.helper";

describe("driver-audio-overrides.helper", () => {
  it("normalizes override maps and strips null/undefined entries", () => {
    const normalized = normalizeDriverAudioOverrides({
      lap: { type: "tts", url: "", text: "{driverName}" },
      empty: null as any,
    });
    expect(Object.keys(normalized)).toEqual(["lap"]);
    expect(normalized["lap"]).toEqual({
      type: "tts",
      url: "",
      text: "{driverName}",
    });
    expect(normalizeDriverAudioOverrides(null)).toEqual({});
  });

  it("counts active overrides safely", () => {
    expect(countDriverAudioOverrides(null)).toBe(0);
    expect(countDriverAudioOverrides({})).toBe(0);
    expect(
      countDriverAudioOverrides({
        lap: { type: "none", url: "", text: "" },
        bestLap: { type: "preset", url: "a.wav", text: "" },
      }),
    ).toBe(2);
  });

  it("applies and deletes override keys immutably", () => {
    const initial: Record<string, AudioConfig> = {
      lap: { type: "preset", url: "lap.wav", text: "" },
    };
    const updated = applyDriverAudioOverrideChange(initial, {
      key: "bestLap",
      config: { type: "tts", text: "Best!" },
    });
    expect(initial["bestLap" as keyof typeof initial]).toBeUndefined();
    expect(updated["bestLap"]).toEqual({ type: "tts", text: "Best!" });

    const cleared = applyDriverAudioOverrideChange(updated, {
      key: "lap",
      config: null,
    });
    expect(cleared["lap"]).toBeUndefined();
    expect(cleared["bestLap"]).toEqual({ type: "tts", text: "Best!" });
  });

  it("merges race and layout overrides with layout taking precedence per key", () => {
    const raceOverrides: Record<string, AudioConfig> = {
      lapAudio: { type: "tts", url: "", text: "Race lap" },
      bestLapAudio: { type: "preset", url: "race_best.wav", text: "" },
    };
    const layoutOverrides: Record<string, AudioConfig> = {
      bestLapAudio: { type: "tts", url: "", text: "Layout best" },
      penaltyAudio: { type: "none", url: "", text: "" },
    };

    const merged = mergeDriverAudioOverrides(raceOverrides, layoutOverrides);

    expect(merged).toEqual({
      lapAudio: { type: "tts", url: "", text: "Race lap" },
      bestLapAudio: { type: "tts", url: "", text: "Layout best" },
      penaltyAudio: { type: "none", url: "", text: "" },
    });
  });

  it("updates, resets, and mutes target overrides only when in edit mode", () => {
    const host = {
      isEditMode: false,
      captureState: jasmine.createSpy("captureState"),
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
    };
    const target: any = { driver_audio_overrides: {} };

    updateTargetDriverAudioOverride(host, target, {
      key: "lap",
      config: { type: "preset", url: "lap.wav" },
    });
    expect(target.driver_audio_overrides).toEqual({});
    expect(host.captureState).not.toHaveBeenCalled();

    host.isEditMode = true;
    updateTargetDriverAudioOverride(host, target, {
      key: "lap",
      config: { type: "preset", url: "lap.wav" },
    });
    expect(target.driver_audio_overrides["lap"]).toEqual({
      type: "preset",
      url: "lap.wav",
    });
    expect(host.captureState).toHaveBeenCalledTimes(1);

    setAllTargetDriverAudioOverridesToNone(host, target, {
      lap: { type: "none", url: "lap.wav", text: "" },
    });
    expect(target.driver_audio_overrides).toEqual({
      lap: { type: "none", url: "lap.wav", text: "" },
    });
    expect(host.captureState).toHaveBeenCalledTimes(2);

    resetTargetDriverAudioOverrides(host, target);
    expect(target.driver_audio_overrides).toEqual({});
    expect(host.captureState).toHaveBeenCalledTimes(3);
  });
});
