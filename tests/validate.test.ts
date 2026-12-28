import { describe, expect, it } from "vitest";
import { parseRequest, toHashtags, toIdea, toIdeasResult, toScanResult } from "../server/validate";

const profile = { brandName: "Acme", industry: "Coffee", targetAudience: "Students", platform: "instagram" };

describe("parseRequest", () => {
  it("fills safe defaults for optional or unknown values", () => {
    const result = parseRequest({ action: "ideas", profile: { ...profile, tone: "rude", language: "??" } });

    expect(result).toMatchObject({ profile: { tone: "professional", language: "English", region: "India (IST)" } });
  });

  it.each([
    ["an unknown action", { action: "delete" }],
    ["a missing brand name", { action: "ideas", profile: { ...profile, brandName: " " } }],
    ["an unknown platform", { action: "hashtags", platform: "x", topic: "t" }],
    ["text that is too long", { action: "scan", description: "a".repeat(2001) }],
  ])("rejects %s", (_name, body) => {
    expect(() => parseRequest(body)).toThrow(expect.objectContaining({ status: 400 }));
  });
});

describe("AI responses", () => {
  it("sorts ideas and keeps scores between 0 and 100", () => {
    const { ideas, windows } = toIdeasResult({
      ideas: [{ caption: "low", viralityScore: -5 }, { caption: "high", viralityScore: 500 }],
    });

    expect(ideas.map((idea) => [idea.caption, idea.viralityScore])).toEqual([["high", 100], ["low", 0]]);
    expect(windows.bestDays).toEqual([]);
  });

  it("cleans and removes duplicate hashtags", () => {
    expect(toHashtags({ hashtags: { niche: ["a b", "##ab"] } })).toEqual({ niche: ["#ab"], mid: [], broad: [] });
  });

  it.each([toScanResult, toIdea, toIdeasResult, toHashtags])("rejects an empty answer (%o)", (convert) => {
    expect(() => convert({})).toThrow(expect.objectContaining({ status: 502 }));
  });
});
