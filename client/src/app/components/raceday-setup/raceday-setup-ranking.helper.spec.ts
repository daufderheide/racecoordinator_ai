import { of, throwError } from "rxjs";
import { Driver } from "@app/models/driver";
import { Team } from "@app/models/team";

import {
  participantRatingKey,
  RacedaySetupRankingHelper,
  ratingKey,
  sortParticipantsByRating,
} from "./raceday-setup-ranking.helper";

describe("RacedaySetupRankingHelper", () => {
  const driver = (id: string, name: string) =>
    ({ entity_id: id, name, nickname: name }) as unknown as Driver;
  const team = (id: string, name: string) => {
    const t = Object.create(Team.prototype);
    t.entity_id = id;
    t.name = name;
    return t as Team;
  };

  it("keys drivers and teams apart", () => {
    expect(ratingKey("driver", "1")).toBe("driver:1");
    expect(ratingKey("team", "1")).toBe("team:1");
    expect(participantRatingKey(driver("1", "Ann"))).toBe("driver:1");
    expect(participantRatingKey(team("1", "Red"))).toBe("team:1");
  });

  it("orders racers by rating, highest first, unrated last in their order", () => {
    const ann = driver("1", "Ann");
    const bob = driver("2", "Bob");
    const cat = driver("3", "Cat");
    const dan = driver("4", "Dan");
    const red = team("1", "Red");
    const ratings = new Map([
      ["driver:1", 1480],
      ["driver:3", 1620],
      ["team:1", 1550],
    ]);
    const sorted = sortParticipantsByRating([bob, ann, dan, red, cat], ratings);
    expect(sorted.map((p) => p.name)).toEqual([
      "Cat",
      "Red",
      "Ann",
      "Bob",
      "Dan",
    ]);
  });

  it("loads the real ranking only", () => {
    const host: any = {
      eloRankingsService: {
        getLiveRatings: jasmine.createSpy("getLiveRatings").and.returnValue(
          of({
            rankings: [
              { kind: "driver", id: "1", live_rating: 1600 },
              { kind: "team", id: "1", live_rating: 1500 },
            ],
          }),
        ),
      },
    };
    RacedaySetupRankingHelper.load(host);
    expect(host.eloRankingsService.getLiveRatings).toHaveBeenCalledWith(false);
    expect(host.eloRankings.length).toBe(2);
    const ratings = RacedaySetupRankingHelper.ratings(host);
    expect(ratings.get("driver:1")).toBe(1600);
    expect(ratings.get("team:1")).toBe(1500);
  });

  it("shows an empty ranking when the server can't answer", () => {
    const host: any = {
      eloRankingsService: {
        getLiveRatings: () => throwError(() => new Error("down")),
      },
    };
    RacedaySetupRankingHelper.load(host);
    expect(host.eloRankings).toEqual([]);
    expect(RacedaySetupRankingHelper.ratings(host).size).toBe(0);
  });

  it("sorts the racing list through the list refresh", () => {
    const ann = driver("1", "Ann");
    const bob = driver("2", "Bob");
    const host: any = {
      selectedParticipants: [ann, bob],
      eloRankings: [{ kind: "driver", id: "2", live_rating: 1600 }],
      updateListWithRefresh: (action: () => void) => action(),
    };
    RacedaySetupRankingHelper.sortByRanking(host);
    expect(host.selectedParticipants).toEqual([bob, ann]);
  });

  it("leaves the racing list alone without ratings", () => {
    const host: any = {
      selectedParticipants: [driver("1", "Ann")],
      eloRankings: [],
      updateListWithRefresh: jasmine.createSpy("updateListWithRefresh"),
    };
    RacedaySetupRankingHelper.sortByRanking(host);
    expect(host.updateListWithRefresh).not.toHaveBeenCalled();
  });
});
