// Never trust input from the browser or output from the AI model: check both.
import { LANGUAGES, LIMITS, PLATFORMS, REGIONS, TONES } from "../shared/types.js";
import type {
  BrandProfile,
  ContentIdea,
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

function profileInput(value: unknown): BrandProfile {
  const profile = asObject(value);
  const { shortText, longText } = LIMITS;

  return {
    brandName: input(profile.brandName, "Brand name", shortText),
    industry: input(profile.industry, "Industry", shortText),
    targetAudience: input(profile.targetAudience, "Target audience", shortText),
    pastCaptions: input(profile.pastCaptions, "Example captions", longText, false),
    tone: oneOf(profile.tone, TONES) ?? "professional",
    platform: platformInput(profile.platform),
    language: oneOf(profile.language, LANGUAGES) ?? "English",
    region: oneOf(profile.region, REGIONS) ?? "India (IST)",
  };
}

export function parseRequest(body: unknown): GenerateRequest {
  const data = asObject(body);
  const { shortText, longText } = LIMITS;

  switch (data.action) {
    case "scan":
      return { action: "scan", description: input(data.description, "Brand description", longText) };
    case "ideas":
      return { action: "ideas", profile: profileInput(data.profile) };
    case "idea":
      return {
        action: "idea",
        profile: profileInput(data.profile),
        avoid: textList(data.avoid).slice(0, 10).map((hook) => hook.slice(0, shortText)),
      };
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

function toIdeaList(value: unknown): ContentIdea[] {
  return (Array.isArray(value) ? value : [])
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
    .filter((idea) => idea.caption || idea.hook || idea.body);
}

export function toIdea(raw: unknown): ContentIdea {
  const [idea] = toIdeaList(asObject(raw).ideas);
  if (!idea) throw new HttpError(502, BAD_RESPONSE);
  return idea;
}

export function toIdeasResult(raw: unknown): IdeasResult {
  const data = asObject(raw);
  const windows = asObject(data.optimalWindows);
  const ideas = toIdeaList(data.ideas).sort((a, b) => b.viralityScore - a.viralityScore);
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
