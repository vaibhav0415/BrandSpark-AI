// Types and constants used by both the browser app and the server function.

export const TONES = ["professional", "playful", "bold", "minimal", "luxury"] as const;
export const PLATFORMS = ["instagram", "linkedin"] as const;

export const LANGUAGES = ["English", "Hindi", "Hinglish"] as const;
export const REGIONS = [
  "India (IST)",
  "US Eastern (ET)",
  "US Pacific (PT)",
  "United Kingdom (UK time)",
  "Central Europe (CET)",
  "UAE (GST)",
  "Singapore (SGT)",
  "Australia East (AEST)",
] as const;

export type Language = (typeof LANGUAGES)[number];
export type Region = (typeof REGIONS)[number];
export type Tone = (typeof TONES)[number];
export type Platform = (typeof PLATFORMS)[number];

export const HASHTAG_COUNT: Record<Platform, string> = { instagram: "25-30", linkedin: "9-15" };

export const LIMITS = { shortText: 200, longText: 2000 } as const;

export type BrandProfile = {
  brandName: string;
  industry: string;
  tone: Tone;
  targetAudience: string;
  pastCaptions: string;
  platform: Platform;
  language: Language;
  region: Region;
};

export type ContentIdea = {
  caption: string;
  hook: string;
  body: string;
  cta: string;
  format: string;
  postTime: string;
  viralityScore: number;
  isFounderPost: boolean;
};

export type PostingWindows = {
  primaryWindow: string;
  secondaryWindow: string;
  bestDays: string[];
  timezoneLogic: string;
  engagementStrategy: string;
};

export type HashtagTiers = {
  niche: string[];
  mid: string[];
  broad: string[];
};

export type ScanResult = Omit<BrandProfile, "platform" | "language" | "region">;
export type IdeasResult = { ideas: ContentIdea[]; windows: PostingWindows };

export type GenerateRequest =
  | { action: "scan"; description: string }
  | { action: "ideas"; profile: BrandProfile }
  | { action: "idea"; profile: BrandProfile; avoid: string[] }
  | { action: "hashtags"; platform: Platform; topic: string; nicheKeyword: string };

export type GenerateResults = {
  scan: ScanResult;
  ideas: IdeasResult;
  idea: ContentIdea;
  hashtags: HashtagTiers;
};
