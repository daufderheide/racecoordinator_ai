import {
  computeAnalogAngles,
  formatClockDate,
  formatDigitalClock,
  getClockZonedParts,
  getDialNumerals,
  getDialTicks,
  resolveTimeZone,
} from "./clock-format.utils";

describe("clock-format.utils", () => {
  describe("resolveTimeZone", () => {
    it("returns undefined for empty local timezone and invalid timezones", () => {
      expect(resolveTimeZone("")).toBeUndefined();
      expect(resolveTimeZone("custom", "")).toBeUndefined();
      expect(resolveTimeZone("Invalid/Zone")).toBeUndefined();
      expect(resolveTimeZone("custom", "Not/AZone")).toBeUndefined();
    });

    it("returns valid IANA timezones for preset and custom modes", () => {
      expect(resolveTimeZone("UTC")).toBe("UTC");
      expect(resolveTimeZone("America/New_York")).toBe("America/New_York");
      expect(resolveTimeZone("custom", "Europe/Berlin")).toBe("Europe/Berlin");
    });
  });

  describe("getClockZonedParts and formatDigitalClock", () => {
    const sampleUtc = new Date(Date.UTC(2026, 11, 6, 14, 5, 9, 500));

    it("extracts UTC parts accurately", () => {
      const parts = getClockZonedParts(sampleUtc, "en-US", "UTC");
      expect(parts.year).toBe(2026);
      expect(parts.month).toBe(12);
      expect(parts.day).toBe(6);
      expect(parts.hours24).toBe(14);
      expect(parts.minutes).toBe(5);
      expect(parts.seconds).toBe(9);
      expect(parts.milliseconds).toBe(500);
    });

    it("formats 24-hour and 12-hour digital clocks with leading zero, seconds, and separator options", () => {
      const parts = getClockZonedParts(sampleUtc, "en-US", "UTC");

      const fmt24 = formatDigitalClock(parts, {
        hourFormat: "24h",
        leadingZeroHour: true,
        showSeconds: true,
        timeSeparator: ":",
      });
      expect(fmt24.fullText).toBe("14:05:09");
      expect(fmt24.amPmText).toBe("");

      const fmt12 = formatDigitalClock(parts, {
        hourFormat: "12h",
        leadingZeroHour: false,
        showSeconds: false,
        showAmPm: true,
        timeSeparator: ".",
      });
      expect(fmt12.hoursText).toBe("2");
      expect(fmt12.minutesText).toBe("05");
      expect(fmt12.showSeconds).toBeFalse();
      expect(fmt12.amPmText).toBeTruthy();
      expect(fmt12.fullText).toContain("2.05");

      const fmt12NoAmPm = formatDigitalClock(parts, {
        hourFormat: "12h",
        leadingZeroHour: true,
        showSeconds: true,
        showAmPm: false,
      });
      expect(fmt12NoAmPm.fullText).toBe("02:05:09");
    });

    it("handles midnight 00:00 correctly in 24h and 12h modes", () => {
      const midnight = new Date(Date.UTC(2026, 0, 1, 0, 0, 0, 0));
      const parts = getClockZonedParts(midnight, "en-US", "UTC");

      expect(
        formatDigitalClock(parts, { hourFormat: "24h", leadingZeroHour: true })
          .hoursText,
      ).toBe("00");
      expect(
        formatDigitalClock(parts, { hourFormat: "24h", leadingZeroHour: false })
          .hoursText,
      ).toBe("0");
      expect(
        formatDigitalClock(parts, { hourFormat: "12h", leadingZeroHour: true })
          .hoursText,
      ).toBe("12");
    });
  });

  describe("formatClockDate", () => {
    const sampleUtc = new Date(Date.UTC(2026, 11, 6, 14, 5, 9));

    it("formats ISO, US numeric, EU numeric, and custom patterns without token corruption", () => {
      const parts = getClockZonedParts(sampleUtc, "en-US", "UTC");

      expect(
        formatClockDate(
          sampleUtc,
          parts,
          { dateFormat: "iso" },
          "en-US",
          "UTC",
        ),
      ).toBe("2026-12-06");

      expect(
        formatClockDate(
          sampleUtc,
          parts,
          { dateFormat: "numeric_us" },
          "en-US",
          "UTC",
        ),
      ).toBe("12/06/2026");

      expect(
        formatClockDate(
          sampleUtc,
          parts,
          { dateFormat: "numeric_eu" },
          "en-US",
          "UTC",
        ),
      ).toBe("06/12/2026");

      expect(
        formatClockDate(
          sampleUtc,
          parts,
          { dateFormat: "custom", customDatePattern: "ddd YYYY-MM-DD (MMM)" },
          "en-US",
          "UTC",
        ),
      ).toBe("Sun 2026-12-06 (Dec)");
    });

    it("prepends weekday when showWeekday is true for ISO/numeric formats", () => {
      const parts = getClockZonedParts(sampleUtc, "en-US", "UTC");
      expect(
        formatClockDate(
          sampleUtc,
          parts,
          { dateFormat: "iso", showWeekday: true },
          "en-US",
          "UTC",
        ),
      ).toBe("Sun, 2026-12-06");
    });
  });

  describe("analog geometry", () => {
    it("computes discrete and sweep angles accurately", () => {
      const date = new Date(Date.UTC(2026, 0, 1, 3, 15, 30, 500));
      const parts = getClockZonedParts(date, "en-US", "UTC");

      const tickAngles = computeAnalogAngles(parts, false);
      expect(tickAngles.secondDeg).toBe(180);
      expect(tickAngles.minuteDeg).toBeCloseTo(93, 3);
      expect(tickAngles.hourDeg).toBeCloseTo(97.75, 2);

      const sweepAngles = computeAnalogAngles(parts, true);
      expect(sweepAngles.secondDeg).toBeCloseTo(183, 3);
    });

    it("generates dial numerals for arabic, quarterly, roman, and none", () => {
      expect(getDialNumerals("none")).toEqual([]);
      const arabic = getDialNumerals("arabic");
      expect(arabic.length).toBe(12);
      expect(arabic[0].text).toBe("12");
      expect(arabic[3].text).toBe("3");

      const quarterly = getDialNumerals("quarterly");
      expect(quarterly.map((n) => n.text)).toEqual(["12", "3", "6", "9"]);

      const roman = getDialNumerals("roman");
      expect(roman[0].text).toBe("XII");
      expect(roman[4].text).toBe("IV");
    });

    it("generates dial ticks for hours-and-minutes, hours, dots, and none", () => {
      expect(getDialTicks("none")).toEqual([]);
      expect(getDialTicks("hours").length).toBe(12);
      expect(getDialTicks("hours-and-minutes").length).toBe(60);
      expect(getDialTicks("dots").length).toBe(60);
    });
  });
});
