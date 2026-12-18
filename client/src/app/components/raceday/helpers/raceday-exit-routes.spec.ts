import { isRaceKeptOpenRoute } from "./raceday-exit-routes";

describe("isRaceKeptOpenRoute", () => {
  it("keeps the race for editor and driver station pages", () => {
    expect(isRaceKeptOpenRoute("/driver-editor?id=1")).toBeTrue();
    expect(isRaceKeptOpenRoute("/layout-editor")).toBeTrue();
    expect(isRaceKeptOpenRoute("/driver-station/2")).toBeTrue();
  });

  it("does not keep the race for other pages", () => {
    expect(isRaceKeptOpenRoute("/raceday-setup")).toBeFalse();
    expect(isRaceKeptOpenRoute("/")).toBeFalse();
  });
});
