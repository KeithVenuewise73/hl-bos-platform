import { describe, expect, it } from "vitest";

import {
  CLIP_MINUTES,
  sortSentence,
  ALL_CHOICES,
  checkSentence,
  coverOf,
  daysNotOnSite,
  daysWithClipsForPhotos,
  defaultBaseFolder,
  doneLines,
  importSteps,
  isClean,
  liveLine,
  lookBackDays,
  lookBackSentence,
  noun,
  phoneFolder,
  phoneFolders,
  type StepResult,
} from "./iphone-import";

const GB = 1024 ** 3;

describe("where each phone's files go", () => {
  it("keeps a folder per phone, split into clips, photos and game footage", () => {
    expect(phoneFolders("D:\\Phone Imports", "Game phone 13 Pro")).toEqual({
      clips: "D:\\Phone Imports\\Game phone 13 Pro\\Short Clips",
      photos: "D:\\Phone Imports\\Game phone 13 Pro\\Photos",
      games: "D:\\Phone Imports\\Game phone 13 Pro\\Game Footage",
    });
  });
  it("copes with a trailing slash and forward slashes", () => {
    expect(phoneFolder("D:\\Imports\\", "A", "Photos")).toBe("D:\\Imports\\A\\Photos");
    expect(phoneFolder("/mnt/d/imports", "A", "Photos")).toBe(
      "/mnt/d/imports/A/Photos",
    );
  });
});

describe("what one press brings in", () => {
  it("is short clips, then photos, then game footage, each with the right kind and size", () => {
    const steps = importSteps("D:\\P", "Ph", ALL_CHOICES);
    expect(steps.map((s) => [s.id, s.kind, s.size])).toEqual([
      ["clips", "videos", "small"],
      ["photos", "photos", "all"],
      ["games", "videos", "large"],
    ]);
    expect(steps[2]!.folder).toBe("D:\\P\\Ph\\Game Footage");
  });
  it("leaves out what is unticked", () => {
    const steps = importSteps("D:\\P", "Ph", {
      clips: true,
      photos: false,
      games: false,
    });
    expect(steps.map((s) => s.id)).toEqual(["clips"]);
    expect(
      importSteps("D:\\P", "Ph", { clips: false, photos: false, games: false }),
    ).toEqual([]);
  });
});

describe("how far back to ask the phone", () => {
  const now = new Date("2026-11-25T12:00:00Z");
  it("is a month the first time", () => {
    expect(lookBackDays(null, now)).toBe(30);
    expect(lookBackDays(undefined, now)).toBe(30);
    expect(lookBackDays("not a time", now)).toBe(30);
  });
  it("is the time since last time plus a few days' slack, never under a week", () => {
    expect(lookBackDays("2026-11-20T12:00:00Z", now)).toBe(8); // 5 days + 3
    expect(lookBackDays("2026-11-24T12:00:00Z", now)).toBe(7); // 1 + 3 = 4, raised to 7
    expect(lookBackDays("2026-08-27T12:00:00Z", now)).toBe(93); // 90 + 3
  });
  it("falls back to a month for a time in the future", () => {
    expect(lookBackDays("2027-01-01T00:00:00Z", now)).toBe(30);
  });
  it("says which it is doing", () => {
    expect(lookBackSentence(null, 30)).toMatch(/First time for this phone/);
    expect(lookBackSentence("2026-11-20T12:00:00Z", 8)).toMatch(/since the last time/);
  });
});

const step = (id: "clips" | "photos" | "games") =>
  importSteps("D:\\P", "Ph", ALL_CHOICES).find((s) => s.id === id)!;
const result = (
  id: "clips" | "photos" | "games",
  o: Partial<StepResult> = {},
): StepResult => ({
  step: step(id),
  copied: 0,
  already: 0,
  conflicts: 0,
  failed: [],
  short: [],
  bytes: 0,
  todo: 0,
  todoBytes: 0,
  ...o,
});

describe("the words", () => {
  it("counts in plain nouns", () => {
    expect(noun(step("clips"), 1)).toBe("1 short clip");
    expect(noun(step("clips"), 12)).toBe("12 short clips");
    expect(noun(step("games"), 3)).toBe("3 game recordings");
    expect(noun(step("photos"), 1)).toBe("1 photo");
  });
  it("answers Check first with each step and the total size", () => {
    expect(
      checkSentence([
        result("clips", { todo: 12, todoBytes: 1.2 * GB }),
        result("photos", { todo: 0 }),
        result("games", { todo: 2, todoBytes: 20 * GB }),
      ]),
    ).toBe(
      "New on this phone: 12 short clips (1.2 GB), no new photos, 2 game recordings (20.0 GB). 21.2 GB in all.",
    );
    expect(checkSentence([result("clips"), result("photos")])).toBe(
      "Nothing new to bring in from this phone.",
    );
  });
  it("reports what was brought in, what was already there and what failed", () => {
    const lines = doneLines([
      result("clips", { copied: 5, already: 2 }),
      result("photos", { copied: 0, failed: ["202611_a\\IMG_1.HEIC"] }),
    ]);
    expect(lines[0]).toBe("5 short clips brought in, 2 already there.");
    expect(lines.join(" ")).toMatch(
      /1 photo could not be copied \(202611_a\\IMG_1\.HEIC\)/,
    );
  });
  it("is clean only when nothing is left to retry", () => {
    expect(isClean([result("clips", { copied: 3 })])).toBe(true);
    expect(isClean([result("clips", { failed: ["x"] })])).toBe(false);
    expect(isClean([result("clips", { short: ["x"] })])).toBe(false);
  });
  it("gives one plain live line", () => {
    expect(liveLine(step("clips"), 0, 3, 4, 12, null)).toBe(
      "Step 1 of 3: bringing in short clips: 4 of 12",
    );
    expect(liveLine(step("games"), 2, 3, 1, 2, 1200)).toBe(
      "Step 3 of 3: bringing in game footage: 1 of 2, about 20 minutes left",
    );
    expect(liveLine(step("clips"), 0, 1, 0, 0, null)).toBe(
      "looking at the phone for short clips…",
    );
  });
});

describe("where to suggest keeping everything", () => {
  const ok = () => null;
  it("is a Phone Imports folder beside the old photos folder", () => {
    expect(defaultBaseFolder("D:\\Iphone Photos", ok)).toBe("D:\\Phone Imports");
  });
  it("is nothing when there is nothing to go by or the place is poor", () => {
    expect(defaultBaseFolder(null, ok)).toBeNull();
    expect(defaultBaseFolder("", ok)).toBeNull();
    expect(defaultBaseFolder("C:\\Pictures", () => "C: fills up")).toBeNull();
  });
});

describe("the clip length limit", () => {
  it("is the same five minutes the clip sender uses", async () => {
    const { MAX_CLIP_SECONDS } = await import("@hl-bos/date-sort/review");
    expect(CLIP_MINUTES * 60).toBe(MAX_CLIP_SECONDS);
  });
});

describe("sorting by length, in words", () => {
  const none = { looked: 40, long: 0, moved: 0, conflicts: 0, unreadable: 0 };
  it("says when everything is a short clip", () => {
    expect(sortSentence(none, true)).toMatch(/all are short clips/);
  });
  it("says what moved, and that they are game recordings", () => {
    const text = sortSentence({ ...none, long: 11, moved: 11 }, true);
    expect(text).toMatch(/11 of 11 videos are longer than 5 minutes/);
    expect(text).toMatch(/moved from Short Clips to Game Footage/);
  });
  it("says what would move when only checking, and mentions what was left alone", () => {
    expect(sortSentence({ ...none, long: 2 }, false)).toMatch(/would move/);
    expect(
      sortSentence({ ...none, long: 2, moved: 1, conflicts: 1, unreadable: 1 }, true),
    ).toMatch(/left in place because Game Footage already has[\s\S]*could not be read/);
  });
});

describe("what 5 Star already holds for a phone's day", () => {
  const day = (d: string, p: number, c: number, g = 0) => ({ d, p, c, g, b: 1 });
  it("says nothing is there when 5 Star has nothing for the date", () => {
    expect(coverOf(day("2026-11-07", 5, 3), undefined).cover).toBe("none");
    expect(coverOf(day("2026-11-07", 5, 3), { photos: 0, clips: 0 }).cover).toBe(
      "none",
    );
  });
  it("calls a day covered only when 5 Star has at least as many photos and clips", () => {
    expect(coverOf(day("d", 5, 3), { photos: 5, clips: 3 }).cover).toBe("covered");
    expect(coverOf(day("d", 5, 3), { photos: 9, clips: 3 }).cover).toBe("covered");
    expect(coverOf(day("d", 5, 3), { photos: 5, clips: 2 }).cover).toBe(
      "clips-for-photos",
    );
    expect(coverOf(day("d", 5, 3), { photos: 4, clips: 3 }).cover).toBe("partial");
    expect(coverOf(day("d", 5, 0), { photos: 0, clips: 4 }).cover).toBe("partial");
  });
  it("says the match is by count, so it never claims the files are identical", () => {
    expect(coverOf(day("d", 1, 0), { photos: 1, clips: 0 }).text).toContain("by count");
  });
  it("leaves game recordings out: they never go to 5 Star's review pages", () => {
    expect(coverOf(day("d", 0, 0, 2), undefined).cover).toBe("games-only");
  });
  it("ticks only days with something 5 Star lacks, and nothing when 5 Star cannot be asked", () => {
    const rows = [
      day("2026-11-07", 5, 3),
      day("2026-11-12", 2, 0),
      day("2026-11-22", 0, 0, 3),
      day("none", 4, 0),
    ];
    const site = { "2026-11-12": { photos: 2, clips: 0 } };
    expect(daysNotOnSite(rows, site)).toEqual(["2026-11-07"]);
    expect(daysNotOnSite(rows, null)).toEqual([]);
  });
  it("finds the days where the camera's photos are on 5 Star and the phone has clips that are not", () => {
    const rows = [
      day("2026-11-07", 0, 3),
      day("2026-11-12", 0, 2),
      day("2026-11-13", 4, 0),
      day("2026-11-14", 0, 2),
    ];
    const site = {
      "2026-11-07": { photos: 40, clips: 0 },
      "2026-11-12": { photos: 40, clips: 2 },
      "2026-11-13": { photos: 40, clips: 0 },
    };
    expect(coverOf(rows[0]!, site["2026-11-07"]).cover).toBe("clips-for-photos");
    expect(coverOf(rows[0]!, site["2026-11-07"]).text).toContain(
      "40 photos are already on 5 Star",
    );
    expect(daysWithClipsForPhotos(rows, site)).toEqual(["2026-11-07"]);
    expect(daysWithClipsForPhotos(rows, null)).toEqual([]);
  });
});
