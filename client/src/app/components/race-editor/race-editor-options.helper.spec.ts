import { RACE_NAV_GROUPS } from "./race-editor-nav.helper";
import { RaceEditorOptionsHelper } from "./race-editor-options.helper";

describe("RaceEditorOptionsHelper", () => {
  const mockTs = {
    translate: (key: string) => `t_${key}`,
  } as any;

  it("builds options across every section in the Race Editor nav", () => {
    const options = RaceEditorOptionsHelper.getNavOptions(mockTs);
    const navSections = new Set(RACE_NAV_GROUPS.flatMap((g) => g.items));
    const optionSections = new Set(options.map((o) => o.sectionId));

    expect(options.length).toBeGreaterThan(50);
    for (const sec of navSections) {
      expect(optionSections.has(sec))
        .withContext(`Expected options for section ${sec}`)
        .toBeTrue();
    }
    for (const opt of options) {
      expect(navSections.has(opt.sectionId))
        .withContext(`Unknown sectionId ${opt.sectionId} for option ${opt.id}`)
        .toBeTrue();
      expect(opt.label.length).toBeGreaterThan(0);
    }
  });

  it("includes both Lap Count and Time (Seconds) for finish value", () => {
    const options = RaceEditorOptionsHelper.getNavOptions(mockTs);
    const finishOpt = options.find((o) => o.id === "finish-value-input");
    expect(finishOpt).toBeDefined();
    expect(finishOpt?.label).toBe("t_RE_LAP_COUNT / t_RE_TIME_SECONDS");
  });
});
