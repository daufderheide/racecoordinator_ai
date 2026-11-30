/**
 * Tech-inspection flags as the server sends them with the standings (#1262), for the screendiffs:
 * the top two are clear of the field, and the leader's best lap is clearly the fastest.
 */
export function withTechFlags(mockData: any, bestLapTime: number): any {
  const [first, second] = mockData.race.drivers;
  const topGroup = {
    rule: "top_group",
    value: 5.6,
    unit: "percent",
    laps: 2.69,
    other: 2,
  };
  first.techFlags = [
    topGroup,
    {
      rule: "best_lap",
      value: 4.8,
      unit: "percent",
      other: 2,
      lapTime: bestLapTime,
    },
  ];
  second.techFlags = [topGroup];
  // Like the server, the heats' copies of the racers carry the same flags.
  const byId = new Map(
    mockData.race.drivers.map((d: any) => [d.objectId, d.techFlags]),
  );
  const heats = [...(mockData.race.heats ?? []), mockData.race.currentHeat];
  for (const heat of heats) {
    for (const hd of heat?.heatDrivers ?? []) {
      const flags = hd.driver && byId.get(hd.driver.objectId);
      if (flags) hd.driver.techFlags = flags;
    }
  }
  return mockData;
}
