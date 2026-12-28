import { useEffect, useState } from "react";
import type { HashtagTiers, IdeasResult, Platform } from "../../shared/types";

const STORAGE_KEY = "brandspark.results.v1";

export type PlatformResults = { ideas?: IdeasResult; hashtags?: HashtagTiers };
// Kept per platform so Instagram content never shows up as LinkedIn content.
type Results = Partial<Record<Platform, PlatformResults>>;

function load(): Results {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** Generated results that survive a page refresh. */
export function useStoredResults() {
  const [results, setResults] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
    } catch {
      // Storage can be blocked or full; the app still works without it.
    }
  }, [results]);

  function save(platform: Platform, change: (previous: PlatformResults) => PlatformResults) {
    setResults((all) => ({ ...all, [platform]: { ...all[platform], ...change(all[platform] ?? {}) } }));
  }

  return [results, save] as const;
}
