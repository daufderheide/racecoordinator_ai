import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { Heat } from "@app/race/heat";

import {
  MODIFY_HEATS_AVAILABLE_COLLAPSED_KEY,
  MODIFY_HEATS_RACING_COLLAPSED_KEY,
  MODIFY_HEATS_SIT_OUTS_STATE_KEY,
  ModifyHeatsExpanders,
} from "./modify-heats-expanders.helper";
import { createParticipantFromDriver } from "./modify-heats-modal.utils";

describe("ModifyHeatsExpanders", () => {
  const clearKeys = () => {
    localStorage.removeItem(MODIFY_HEATS_RACING_COLLAPSED_KEY);
    localStorage.removeItem(MODIFY_HEATS_AVAILABLE_COLLAPSED_KEY);
    localStorage.removeItem(MODIFY_HEATS_SIT_OUTS_STATE_KEY);
  };

  beforeEach(clearKeys);
  afterEach(clearKeys);

  it("should default pools open, sit-outs closed, and persist toggles across instances", () => {
    const p1 = createParticipantFromDriver(new Driver("d1", "A", "Alpha"));
    const h1 = new Heat("h1", 1, [], [], false);
    const h2 = new Heat("h2", 2, [], [], false);
    const sitMap = new Map<Heat, RaceParticipant[]>([
      [h1, [p1]],
      [h2, []],
    ]);

    const expanders = new ModifyHeatsExpanders({
      getVisibleHeats: () => [h1, h2],
      getAllHeats: () => [h1, h2],
      getSitOuts: (heat) => sitMap.get(heat) || [],
    });

    expect(expanders.racingCollapsed).toBeFalse();
    expect(expanders.availableCollapsed).toBeFalse();
    expect(expanders.hasAnySitOuts()).toBeTrue();
    expect(expanders.areAllCollapsed()).toBeTrue();
    expect(expanders.isHeatCollapsed(h1, 0)).toBeTrue();

    expanders.toggleRacing();
    expanders.toggleAvailable();
    expanders.toggleHeat(h1, 0);

    const reopened = new ModifyHeatsExpanders({
      getVisibleHeats: () => [h1, h2],
      getAllHeats: () => [h1, h2],
      getSitOuts: (heat) => sitMap.get(heat) || [],
    });
    expect(reopened.racingCollapsed).toBeTrue();
    expect(reopened.availableCollapsed).toBeTrue();
    expect(reopened.isHeatCollapsed(h1, 0)).toBeFalse();
    expect(reopened.areAllCollapsed()).toBeFalse();

    reopened.toggleAll();
    expect(reopened.areAllCollapsed()).toBeTrue();
    reopened.toggleAll();
    expect(reopened.areAllCollapsed()).toBeFalse();
  });
});
