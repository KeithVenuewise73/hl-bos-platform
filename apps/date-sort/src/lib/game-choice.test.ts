import { describe, expect, it } from "vitest";

import {
  choiceQuestion,
  gameLine,
  holds,
  localSpan,
  pickByTime,
  timeSpan,
} from "./game-choice.ts";

const g = (over: Partial<Parameters<typeof holds>[0]> = {}) => ({
  name: "West Seneca Volleyball Semi-Finals",
  sport: "Volleyball",
  team: null,
  photos: 850,
  clips: 6,
  ...over,
});

describe("holds", () => {
  it("says photos and clips, only what is there", () => {
    expect(holds(g())).toBe("850 photos and 6 clips");
    expect(holds(g({ photos: 0 }))).toBe("6 clips");
    expect(holds(g({ clips: 0, photos: 1 }))).toBe("1 photo");
    expect(holds(g({ photos: 0, clips: 0 }))).toBe("nothing yet");
  });
});

describe("gameLine and the question", () => {
  it("names the game, its team and what it holds", () => {
    expect(gameLine(g({ team: "West Seneca West" }))).toBe(
      "West Seneca Volleyball Semi-Finals (West Seneca West) — 850 photos and 6 clips",
    );
  });
  it("asks about one game or several", () => {
    expect(choiceQuestion("2026-11-07", "volleyball", [g()])).toMatch(
      /already has a game on 2026-11-07/,
    );
    expect(choiceQuestion("2026-11-07", "volleyball", [g(), g()])).toMatch(
      /already has 2 games/,
    );
  });
});

describe("timeSpan", () => {
  it("says the span in 12-hour time, with AM or PM once when both are alike", () => {
    expect(timeSpan("14:43", "15:25")).toBe("2:43 to 3:25 PM");
    expect(timeSpan("02:43", "03:25")).toBe("2:43 to 3:25 AM");
  });
  it("says both when the span crosses noon or midnight", () => {
    expect(timeSpan("11:50", "13:10")).toBe("11:50 AM to 1:10 PM");
    expect(timeSpan("23:30", "00:20")).toBe("11:30 PM to 12:20 AM");
  });
  it("says nothing when a game has no times", () => {
    expect(timeSpan(null, null)).toBe("");
    expect(timeSpan("nope", "15:25")).toBe("");
  });
  it("is part of the line for a game", () => {
    expect(gameLine(g({ firstAt: "14:43", lastAt: "15:25" }))).toBe(
      "West Seneca Volleyball Semi-Finals — 850 photos and 6 clips, taken 2:43 to 3:25 PM",
    );
  });
});

describe("pickByTime: join a game by when the files were taken", () => {
  const game1 = g({ name: "Game 1", firstAt: "15:32", lastAt: "19:51" });
  const game2 = g({ name: "Game 2", firstAt: "19:44", lastAt: "20:30" });
  const morning = g({ name: "Morning", firstAt: "12:39", lastAt: "13:58" });
  const evening = g({ name: "Evening", firstAt: "19:39", lastAt: "20:42" });

  it("joins the one game the times fit", () => {
    expect(pickByTime({ firstAt: "19:45", lastAt: "20:10" }, [morning, evening])).toBe(
      evening,
    );
    expect(pickByTime({ firstAt: "12:50", lastAt: "13:30" }, [morning, evening])).toBe(
      morning,
    );
  });
  it("allows a little slack at each end of a game", () => {
    expect(pickByTime({ firstAt: "20:50", lastAt: "21:05" }, [morning, evening])).toBe(
      evening,
    );
    expect(
      pickByTime({ firstAt: "21:30", lastAt: "21:40" }, [morning, evening]),
    ).toBeNull();
  });
  it("asks when the times fit two games, never guessing between them", () => {
    expect(
      pickByTime({ firstAt: "19:46", lastAt: "20:00" }, [game1, game2]),
    ).toBeNull();
    expect(pickByTime({ firstAt: "16:00", lastAt: "18:00" }, [game1, game2])).toBe(
      game1,
    );
  });
  it("asks when the times fit none, or the files or games have no times", () => {
    expect(
      pickByTime({ firstAt: "03:00", lastAt: "03:30" }, [morning, evening]),
    ).toBeNull();
    expect(pickByTime(null, [morning, evening])).toBeNull();
    expect(pickByTime({ firstAt: "13:00", lastAt: "13:10" }, [g()])).toBeNull();
    expect(pickByTime({ firstAt: "13:00", lastAt: "13:10" }, [])).toBeNull();
  });
});

describe("localSpan: when a folder's files were taken", () => {
  const at = (t: string, est = false) => ({
    takenAt: `2026-11-12T${t}:00`,
    dateEstimated: est,
  });
  it("is the first and last time of day", () => {
    expect(localSpan([at("19:20"), at("18:05"), at("21:40")])).toEqual({
      firstAt: "18:05",
      lastAt: "21:40",
    });
  });
  it("gives nothing when most times only come from the file's modified time", () => {
    expect(localSpan([at("19:20", true), at("19:30", true), at("19:40")])).toBeNull();
    expect(localSpan([])).toBeNull();
    expect(localSpan([{ takenAt: null, dateEstimated: false }])).toBeNull();
  });
});
