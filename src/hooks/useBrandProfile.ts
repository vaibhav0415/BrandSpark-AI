import { useEffect, useState } from "react";
import { LANGUAGES, PLATFORMS, REGIONS, TONES, type BrandProfile } from "../../shared/types";

const STORAGE_KEY = "brandspark.profile";

const EMPTY: BrandProfile = {
  brandName: "",
  industry: "",
  tone: "professional",
  targetAudience: "",
  pastCaptions: "",
  platform: "instagram",
  language: "English",
  region: "India (IST)",
};

function load(): BrandProfile {
  try {
    const saved = { ...EMPTY, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
    const valid = TONES.includes(saved.tone) && PLATFORMS.includes(saved.platform) &&
      LANGUAGES.includes(saved.language) && REGIONS.includes(saved.region);
    return valid ? saved : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Brand profile that survives a page refresh. */
export function useBrandProfile() {
  const [profile, setProfile] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Storage can be blocked or full; the app still works without it.
    }
  }, [profile]);

  function update(changes: Partial<BrandProfile>) {
    setProfile((prev) => ({ ...prev, ...changes }));
  }

  return [profile, update] as const;
}
