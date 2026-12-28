// Never trust input from the browser or output from the AI model: check both.
import { LIMITS, PLATFORMS, TONES } from "../shared/types.js";
import type {
  GenerateRequest,
  HashtagTiers,
  IdeasResult,
  Platform,
  ScanResult,
  Tone,
} from "../shared/types.js";

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Obj = Record<string, unknown>;

function asObject(value: unknown): Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Obj) : {};
}

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join("\n");
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(text).filter(Boolean) : [];
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return allowed.find((item) => item === value);
}

// ── Request from the browser ─────────────────────────────────────────────────

function input(value: unknown, name: string, max: number, required = true): string {
  const result = text(value);
  if (required && !result) throw new HttpError(400, `${name} is required.`);
  if (result.length > max) throw new HttpError(400, `${name} must be ${max} characters or fewer.`);
  return result;
}

function platformInput(value: unknown): Platform {
  const platform = oneOf(value, PLATFORMS);
  if (!platform) throw new HttpError(400, "Unknown platform.");
  return platform;
}

export function parseRequest(body: unknown): GenerateRequest {
  const data = asObject(body);
  const { shortText, longText } = LIMITS;

  switch (data.action) {
    case "scan":
      return { action: "scan", description: input(data.description, "Brand description", longText) };
    case "ideas": {
      const profile = asObject(data.profile);
      return {
        action: "ideas",
        profile: {
          brandName: input(profile.brandName, "Brand name", shortText),
          industry: input(profile.industry, "Industry", shortText),
          targetAudience: input(profile.targetAudience, "Target audience", shortText),
          pastCaptions: input(profile.pastCaptions, "Example captions", longText, false),
          tone: oneOf(profile.tone, TONES) ?? "professional",
          platform: platformInput(profile.platform),
        },
      };
    }
    case "hashtags":
      return {
        action: "hashtags",
        platform: platformInput(data.platform),
        topic: input(data.topic, "Topic", shortText),
        nicheKeyword: input(data.nicheKeyword, "Niche keyword", shortText, false),
      };
    default:
      throw new HttpError(400, "Unknown action.");
  }
}

// ── Response from the AI model ───────────────────────────────────────────────

const BAD_RESPONSE = "The AI returned an incomplete answer. Please try again.";

export function toScanResult(raw: unknown): ScanResult {
  const data = asObject(raw);
  const result = {
    brandName: text(data.brandName).slice(0, LIMITS.shortText),
    industry: text(data.industry).slice(0, LIMITS.shortText),
    targetAudience: text(data.targetAudience).slice(0, LIMITS.shortText),
    pastCaptions: text(data.pastCaptions).slice(0, LIMITS.longText),
    tone: oneOf<Tone>(text(data.tone).toLowerCase(), TONES) ?? "professional",
  };
  if (!result.brandName && !result.industry) throw new HttpError(502, BAD_RESPONSE);
  return result;
}

export function toIdeasResult(raw: unknown): IdeasResult {
  const data = asObject(raw);
  const windows = asObject(data.optimalWindows);
  const ideas = (Array.isArray(data.ideas) ? data.ideas : [])
    .map(asObject)
    .map((idea) => ({
      caption: text(idea.caption),
      hook: text(idea.hook),
      body: text(idea.body),
      cta: text(idea.cta),
      format: text(idea.format) || "post",
      postTime: text(idea.postTime),
      viralityScore: Math.round(Math.min(100, Math.max(0, Number(idea.viralityScore) || 0))),
      isFounderPost: idea.isFounderPost === true || idea.isFounderPost === "true",
    }))
    .filter((idea) => idea.caption || idea.hook || idea.body)
    .sort((a, b) => b.viralityScore - a.viralityScore);

  if (ideas.length === 0) throw new HttpError(502, BAD_RESPONSE);

  return {
    ideas,
    windows: {
      primaryWindow: text(windows.primaryWindow),
      secondaryWindow: text(windows.secondaryWindow),
      bestDays: textList(windows.bestDays),
      timezoneLogic: text(windows.timezoneLogic),
      engagementStrategy: text(windows.engagementStrategy),
    },
  };
}

export function toHashtags(raw: unknown): HashtagTiers {
  const tiers = asObject(asObject(raw).hashtags);
  const clean = (value: unknown) => [
    ...new Set(
      textList(value)
        .map((tag) => tag.replace(/[#\s]+/g, ""))
        .filter(Boolean)
        .map((tag) => `#${tag}`),
    ),
  ];
  const result = { niche: clean(tiers.niche), mid: clean(tiers.mid), broad: clean(tiers.broad) };
  if (result.niche.length + result.mid.length + result.broad.length === 0) {
    throw new HttpError(502, BAD_RESPONSE);
  }
  return result;
}
