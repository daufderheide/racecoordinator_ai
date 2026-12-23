import {
  loadCollapsedPreference,
  saveCollapsedPreference,
  SitOutCollapseController,
} from "./sit-out-collapse.helper";

describe("SitOutCollapseController", () => {
  let controller: SitOutCollapseController;
  const TEST_STORAGE_KEY = "test_sit_out_collapse_state";
  const TEST_BOOL_KEY = "test_bool_collapse_pref";

  beforeEach(() => {
    localStorage.removeItem(TEST_STORAGE_KEY);
    localStorage.removeItem(TEST_BOOL_KEY);
    controller = new SitOutCollapseController();
  });

  afterEach(() => {
    localStorage.removeItem(TEST_STORAGE_KEY);
    localStorage.removeItem(TEST_BOOL_KEY);
  });

  it("should start with all sections expanded by default", () => {
    expect(controller.isCollapsed("h1")).toBeFalse();
    expect(controller.areAllCollapsed(["h1", "h2"])).toBeFalse();
    expect(controller.areAllCollapsed([])).toBeFalse();
  });

  it("should support defaulting sections to closed when defaultCollapsed is true", () => {
    const collapsedByDefault = new SitOutCollapseController({
      defaultCollapsed: true,
    });
    expect(collapsedByDefault.isCollapsed("h1")).toBeTrue();
    expect(collapsedByDefault.areAllCollapsed(["h1", "h2"])).toBeTrue();

    collapsedByDefault.toggleAll(["h1", "h2"]);
    expect(collapsedByDefault.isCollapsed("h1")).toBeFalse();
    expect(collapsedByDefault.areAllCollapsed(["h1", "h2"])).toBeFalse();
  });

  it("should persist global and per-heat states across instances when storageKey is set", () => {
    const first = new SitOutCollapseController({
      defaultCollapsed: true,
      storageKey: TEST_STORAGE_KEY,
    });
    expect(first.isCollapsed("h1")).toBeTrue();

    first.toggleHeat("h1");
    expect(first.isCollapsed("h1")).toBeFalse();
    expect(first.isCollapsed("h2")).toBeTrue();

    const reopened = new SitOutCollapseController({
      defaultCollapsed: true,
      storageKey: TEST_STORAGE_KEY,
    });
    expect(reopened.isCollapsed("h1")).toBeFalse();
    expect(reopened.isCollapsed("h2")).toBeTrue();

    // First toggleAll collapses remaining open heat so all are closed
    reopened.toggleAll(["h1", "h2"]);
    expect(reopened.isCollapsed("h1")).toBeTrue();
    expect(reopened.isCollapsed("h2")).toBeTrue();

    // Second toggleAll expands all and persists that state
    reopened.toggleAll(["h1", "h2"]);
    const reopenedAllOpen = new SitOutCollapseController({
      defaultCollapsed: true,
      storageKey: TEST_STORAGE_KEY,
    });
    expect(reopenedAllOpen.isCollapsed("h1")).toBeFalse();
    expect(reopenedAllOpen.isCollapsed("h2")).toBeFalse();
    expect(reopenedAllOpen.isCollapsed("h3")).toBeFalse();
  });

  it("should ignore invalid JSON in localStorage cleanly", () => {
    localStorage.setItem(TEST_STORAGE_KEY, "{not-valid-json");
    const restored = new SitOutCollapseController({
      defaultCollapsed: true,
      storageKey: TEST_STORAGE_KEY,
    });
    expect(restored.isCollapsed("h1")).toBeTrue();
  });

  it("should save and load boolean collapsed preferences", () => {
    expect(loadCollapsedPreference(TEST_BOOL_KEY, false)).toBeFalse();
    saveCollapsedPreference(TEST_BOOL_KEY, true);
    expect(loadCollapsedPreference(TEST_BOOL_KEY, false)).toBeTrue();
    saveCollapsedPreference(TEST_BOOL_KEY, false);
    expect(loadCollapsedPreference(TEST_BOOL_KEY, true)).toBeFalse();
  });

  it("should toggle all sections collapsed and then expanded cleanly", () => {
    controller.toggleAll(["h1", "h2"]);

    expect(controller.isCollapsed("h1")).toBeTrue();
    expect(controller.isCollapsed("h2")).toBeTrue();
    // Newly introduced heat keys inherit the global collapsed default
    expect(controller.isCollapsed("h3")).toBeTrue();
    expect(controller.areAllCollapsed(["h1", "h2", "h3"])).toBeTrue();

    controller.toggleAll(["h1", "h2", "h3"]);
    expect(controller.isCollapsed("h1")).toBeFalse();
    expect(controller.isCollapsed("h3")).toBeFalse();
    expect(controller.areAllCollapsed(["h1", "h2", "h3"])).toBeFalse();
  });

  it("should support individual heat overrides and compute all-collapsed accurately", () => {
    controller.toggleHeat("h1");
    expect(controller.isCollapsed("h1")).toBeTrue();
    expect(controller.isCollapsed("h2")).toBeFalse();
    expect(controller.areAllCollapsed(["h1", "h2"])).toBeFalse();

    // Collapsing the remaining heat makes all-collapsed true
    controller.toggleHeat("h2");
    expect(controller.areAllCollapsed(["h1", "h2"])).toBeTrue();

    // Expanding all resets per-heat overrides too
    controller.toggleAll(["h1", "h2"]);
    expect(controller.isCollapsed("h1")).toBeFalse();
    expect(controller.isCollapsed("h2")).toBeFalse();
  });

  it("should reset global state and overrides", () => {
    controller.toggleAll(["h1"]);
    controller.toggleHeat("h2");
    controller.reset();

    expect(controller.isCollapsed("h1")).toBeFalse();
    expect(controller.isCollapsed("h2")).toBeFalse();
    expect(controller.areAllCollapsed([])).toBeFalse();
  });
});
