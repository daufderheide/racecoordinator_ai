import { TranslationService } from "@app/services/translation.service";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";

import enJson from "../../../assets/i18n/en.json";
import {
  getDriverHelpSteps,
  getRacedaySetupHelpSteps,
  getRaceHelpSteps,
} from "./raceday-setup-help.helper";

describe("raceday-setup-help.helper", () => {
  let mockTranslationService: jasmine.SpyObj<TranslationService>;

  beforeEach(() => {
    mockTranslationService = jasmine.createSpyObj("TranslationService", [
      "translate",
    ]);
    mockTranslationService.translate.and.callFake(
      (key: string) => `translated_${key}`,
    );
  });

  describe("getDriverHelpSteps", () => {
    it("shows the welcome, then who's racing, then the drivers to add", () => {
      const steps = getDriverHelpSteps(mockTranslationService);
      expect(steps.length).toBe(3);
      expect(steps[0]).toEqual({
        title: "translated_RDS_HELP_WELCOME_TITLE",
        content: "translated_RDS_HELP_WELCOME_CONTENT",
      });
      expect(steps[1]).toEqual({
        targetId: "rdl-racing-list",
        title: "translated_RDS_HELP_DRIVER_RACING_TITLE",
        content: "translated_RDS_HELP_STEPS_RACING_CONTENT",
        position: "right",
      });
      expect(steps[2]).toEqual({
        targetId: "rdl-driver-pool",
        title: "translated_RDS_HELP_DRIVER_AVAILABLE_TITLE",
        content: "translated_RDS_HELP_STEPS_POOL_CONTENT",
        position: "right",
      });
    });
  });

  describe("getRaceHelpSteps", () => {
    it("shows the race, ready, Start / Demo and the menu bar", () => {
      const steps = getRaceHelpSteps(mockTranslationService);
      expect(steps.map((s) => s.targetId)).toEqual([
        "rdl-step-race",
        "rdl-step-ready",
        "race-controls",
        "setup-menu-bar",
      ]);
      expect(steps[2]).toEqual({
        targetId: "race-controls",
        title: "translated_RDS_HELP_START_RACE_TITLE",
        content: "translated_RDS_HELP_START_RACE_CONTENT",
        position: "bottom",
      });
    });
  });

  describe("getRacedaySetupHelpSteps", () => {
    it("joins both parts into 7 steps", () => {
      const steps = getRacedaySetupHelpSteps(mockTranslationService);
      expect(steps.length).toBe(7);
      expect(steps[0].targetId).toBeUndefined();
      expect(steps[6].targetId).toBe("setup-menu-bar");
    });

    it("should verify that all help links in en.json for raceday setup steps are well-formed", () => {
      const realTranslationService = jasmine.createSpyObj(
        "TranslationService",
        ["translate"],
      );
      realTranslationService.translate.and.callFake(
        (key: string) => (enJson as Record<string, string>)[key] || key,
      );

      const steps = getRacedaySetupHelpSteps(realTranslationService);
      expect(steps.length).toBe(7);

      for (const step of steps) {
        expect(step.title).not.toBe("");
        expect(step.content).not.toBe("");

        // Verify that any link in the content satisfies the help-link contract
        if (step.content.includes("help-link")) {
          GuideStepTestHelper.verifyHelpLinksInContent(
            step.content,
            `Step: ${step.title}`,
          );
          // Verify link points to raceday-setup article
          expect(step.content).toContain("help-article-raceday-setup");
        }
      }
    });
  });
});
