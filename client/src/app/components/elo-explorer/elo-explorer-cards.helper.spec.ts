import {
  EloAuditRow,
  EloExplorerResponse,
  EloHeadToHeadRecord,
} from "@app/services/elo-explorer.service";

import {
  bestHeadToHead,
  ELO_EXPLORER_CARD_GROUPS,
  headToHeadSummary,
  historySummary,
  leaderboardSummary,
  ledgerSummary,
  rankedDriverItems,
  ratingSummary,
  simulatorSummary,
} from "./elo-explorer-cards.helper";

describe("elo-explorer-cards.helper", () => {
  const t = (k: string, p?: Record<string, string>) =>
    p
      ? `${k}(${Object.entries(p)
          .map(([key, v]) => `${key}=${v}`)
          .join(",")})`
      : k;
  const shortDate = (ts: number) => `d${ts}`;

  const row = (init: Partial<EloAuditRow>) =>
    ({
      position: 1,
      kind: "driver",
      id: "d1",
      name: "Robin",
      rating: 1500,
      peak_rating: 1500,
      ...init,
    }) as EloAuditRow;
  const h2h = (
    opponent_name: string,
    wins: number,
    losses: number,
    draws = 0,
  ) => ({ opponent_name, wins, losses, draws }) as EloHeadToHeadRecord;

  it("has the Leaderboard, Driver and Simulator tabs with their cards", () => {
    expect(
      ELO_EXPLORER_CARD_GROUPS.map((g) => [g.id, g.sections.map((s) => s.id)]),
    ).toEqual([
      [
        "elo-leaderboard-group",
        ["elo-leaderboard-card", "elo-leaderboard-history-card"],
      ],
      [
        "elo-driver-group",
        [
          "elo-driver-rating-card",
          "elo-driver-history-card",
          "elo-driver-ledger-card",
          "elo-driver-h2h-card",
        ],
      ],
      ["elo-simulator-group", ["elo-simulator-card"]],
    ]);
  });

  describe("rankedDriverItems", () => {
    it("sorts by position and tags the rounded rating", () => {
      const rows = [
        row({ position: 2, id: "b", name: "Sam", rating: 1489.6 }),
        row({ position: 1, id: "a", name: "Robin", rating: 1612.4 }),
      ];
      expect(rankedDriverItems(rows)).toEqual([
        { id: "driver:a", name: "#1 Robin", tagKey: "1612" },
        { id: "driver:b", name: "#2 Sam", tagKey: "1490" },
      ]);
      expect(rows[0].id).toBe("b");
    });

    it("returns an empty list for no rows", () => {
      expect(rankedDriverItems([])).toEqual([]);
    });
  });

  describe("leaderboardSummary", () => {
    it("is empty without a response", () => {
      expect(leaderboardSummary(null, t)).toBe("");
    });

    it("counts the ranked drivers and races", () => {
      const res = {
        rankings: [row({}), row({})],
        counted_races_count: 18,
        total_races_count: 20,
      } as EloExplorerResponse;
      expect(leaderboardSummary(res, t)).toBe(
        "ELO_EXPLORER_SUM_LEADERBOARD(count=2,counted=18,total=20)",
      );
    });

    it("shows zeros for missing fields", () => {
      expect(leaderboardSummary({} as EloExplorerResponse, t)).toBe(
        "ELO_EXPLORER_SUM_LEADERBOARD(count=0,counted=0,total=0)",
      );
    });
  });

  describe("ratingSummary", () => {
    it("is empty without a driver", () => {
      expect(ratingSummary(null, 24, t)).toBe("");
    });

    it("shows rounded rating, rank and peak", () => {
      expect(
        ratingSummary(
          row({ rating: 1611.6, position: 3, peak_rating: 1620.2 }),
          24,
          t,
        ),
      ).toBe("ELO_EXPLORER_SUM_RATING(rating=1612,rank=3,total=24,peak=1620)");
    });
  });

  describe("historySummary", () => {
    it("is empty without a driver", () => {
      expect(historySummary(null, row({}), t)).toBe("");
    });

    it("shows the driver's name without a rival", () => {
      expect(historySummary(row({ name: "Robin" }), null, t)).toBe("Robin");
    });

    it("compares with the rival", () => {
      expect(
        historySummary(row({ name: "Robin" }), row({ name: "Sam" }), t),
      ).toBe("ELO_EXPLORER_SUM_HISTORY_VS(name=Robin,other=Sam)");
    });
  });

  describe("ledgerSummary", () => {
    it("says there are no races without a driver or history", () => {
      expect(ledgerSummary(null, t, shortDate)).toBe(
        "ELO_EXPLORER_SUM_LEDGER_NONE",
      );
      expect(
        ledgerSummary(
          row({ history: [] } as Partial<EloAuditRow>),
          t,
          shortDate,
        ),
      ).toBe("ELO_EXPLORER_SUM_LEDGER_NONE");
    });

    it("uses the singular for one race", () => {
      const d = row({
        history: [{ delta: 21.6, timestamp: 7 }],
      } as unknown as Partial<EloAuditRow>);
      expect(ledgerSummary(d, t, shortDate)).toBe(
        "ELO_EXPLORER_SUM_LEDGER_ONE(count=1,delta=+22,date=d7)",
      );
    });

    it("shows the last race's change with its sign", () => {
      const d = row({
        history: [
          { delta: 10, timestamp: 1 },
          { delta: -7.2, timestamp: 2 },
        ],
      } as unknown as Partial<EloAuditRow>);
      expect(ledgerSummary(d, t, shortDate)).toBe(
        "ELO_EXPLORER_SUM_LEDGER(count=2,delta=-7,date=d2)",
      );
    });

    it("shows no sign for a zero change", () => {
      const d = row({
        history: [
          { delta: 3, timestamp: 1 },
          { delta: 0.3, timestamp: 2 },
        ],
      } as unknown as Partial<EloAuditRow>);
      expect(ledgerSummary(d, t, shortDate)).toContain("delta=0,");
    });
  });

  describe("bestHeadToHead", () => {
    it("is null for no records", () => {
      expect(bestHeadToHead([])).toBeNull();
      expect(
        bestHeadToHead(undefined as unknown as EloHeadToHeadRecord[]),
      ).toBeNull();
    });

    it("picks the most wins over losses", () => {
      const best = h2h("B", 3, 0);
      expect(bestHeadToHead([h2h("A", 6, 5), best, h2h("C", 1, 4)])).toBe(best);
    });

    it("breaks a tie on most wins, keeping the first on a full tie", () => {
      const a = h2h("A", 2, 1);
      const b = h2h("B", 5, 4);
      expect(bestHeadToHead([a, b])).toBe(b);
      const c = h2h("C", 5, 4);
      expect(bestHeadToHead([b, c])).toBe(b);
    });
  });

  describe("headToHeadSummary", () => {
    it("says there are no records", () => {
      expect(headToHeadSummary(null, t)).toBe("ELO_EXPLORER_SUM_H2H_NONE");
      expect(
        headToHeadSummary(row({ h2h_records: [] } as Partial<EloAuditRow>), t),
      ).toBe("ELO_EXPLORER_SUM_H2H_NONE");
    });

    it("shows the best record, without draws when there are none", () => {
      const d = row({
        h2h_records: [h2h("Sam", 1, 2), h2h("Robin", 6, 1)],
      } as Partial<EloAuditRow>);
      expect(headToHeadSummary(d, t)).toBe(
        "ELO_EXPLORER_SUM_H2H(name=Robin,record=6-1)",
      );
    });

    it("adds draws when there are any", () => {
      const d = row({
        h2h_records: [h2h("Robin", 6, 1, 2)],
      } as Partial<EloAuditRow>);
      expect(headToHeadSummary(d, t)).toBe(
        "ELO_EXPLORER_SUM_H2H(name=Robin,record=6-1-2)",
      );
    });
  });

  describe("simulatorSummary", () => {
    it("counts the lineup", () => {
      expect(simulatorSummary(4, t)).toBe("ELO_EXPLORER_SUM_SIM(count=4)");
    });

    it("says the lineup is empty", () => {
      expect(simulatorSummary(0, t)).toBe("ELO_EXPLORER_SUM_SIM_EMPTY");
    });
  });
});
