import { describe, expect, it } from "vitest";
import { toCsv } from "../src/lib/csv";
import { startsWithHook } from "../src/lib/text";

const idea = {
  format: "reel",
  postTime: "Friday 7pm",
  viralityScore: 80,
  hook: "=SUM(A1)",
  caption: 'Say "hello"',
  body: "",
  cta: "Follow",
  isFounderPost: false,
};

describe("toCsv", () => {
  it("escapes quotes and blocks spreadsheet formulas", () => {
    const row = toCsv([idea]).split("\r\n")[1];

    expect(row).toContain(`"'=SUM(A1)"`);
    expect(row).toContain(`"Say ""hello"""`);
  });
});

describe("startsWithHook", () => {
  it("ignores emojis, punctuation and case", () => {
    expect(startsWithHook("☕✨ From farm to cup! More", "from farm to cup")).toBe(true);
  });

  it("compares Hindi vowel signs", () => {
    expect(startsWithHook("की कहानी", "का")).toBe(false);
  });
});
