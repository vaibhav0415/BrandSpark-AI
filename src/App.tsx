import { useRef, useState } from "react";
import type { ContentIdea, HashtagTiers, IdeasResult, Platform } from "../shared/types";
import { BrandPanel } from "./components/BrandPanel";
import { HashtagBank } from "./components/HashtagBank";
import { HashtagPanel, type HashtagQuery } from "./components/HashtagPanel";
import { IdeaList } from "./components/IdeaList";
import { ScanPanel } from "./components/ScanPanel";
import { TimingPanel } from "./components/TimingPanel";
import { useAsync } from "./hooks/useAsync";
import { useBrandProfile } from "./hooks/useBrandProfile";
import { generate } from "./lib/api";

const TABS = [
  { id: "ideas", label: "✦ Content ideas" },
  { id: "hashtags", label: "# Hashtags" },
  { id: "timing", label: "⏰ Best times" },
] as const;

type Tab = (typeof TABS)[number]["id"];
// Results are kept per platform so Instagram content never shows up as LinkedIn content.
type Results = Partial<Record<Platform, { ideas?: IdeasResult; hashtags?: HashtagTiers }>>;

export default function App() {
  const [profile, updateProfile] = useBrandProfile();
  const [query, setQuery] = useState<HashtagQuery>({ topic: "", nicheKeyword: "" });
  const [results, setResults] = useState<Results>({});
  const [activeTab, setActiveTab] = useState<Tab>("ideas");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number>(undefined);
  const ideasTask = useAsync();
  const hashtagTask = useAsync();

  const current = results[profile.platform];

  function saveResult(platform: Platform, changes: Results[Platform]) {
    setResults((prev) => ({ ...prev, [platform]: { ...prev[platform], ...changes } }));
  }

  function showToast(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2000);
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text).then(
      () => showToast("Copied to clipboard"),
      () => showToast("Could not copy"),
    );
  }

  function generateIdeas() {
    ideasTask.run(async () => {
      saveResult(profile.platform, { ideas: await generate({ action: "ideas", profile }) });
      setActiveTab("ideas");
      setQuery((prev) => (prev.topic ? prev : { ...prev, topic: profile.industry }));
    });
  }

  function generateHashtags(next: HashtagQuery) {
    hashtagTask.run(async () => {
      const hashtags = await generate({ action: "hashtags", platform: profile.platform, ...next });
      saveResult(profile.platform, { hashtags });
      setActiveTab("hashtags");
    });
  }

  function matchHashtags(idea: ContentIdea) {
    const next = { topic: (idea.hook || idea.caption).slice(0, 200), nicheKeyword: profile.brandName };
    setQuery(next);
    generateHashtags(next);
  }

  return (
    <>
      <div className="toast-area" aria-live="polite">{toast && <div className="toast">{toast}</div>}</div>

      <header className="header">
        <span className="logo" aria-hidden="true">⚡</span>
        <div>
          <div className="brand">BrandSpark AI</div>
          <div className="tagline">Professional content suite</div>
        </div>
      </header>

      <main className="page">
        <h1>Go viral with smarter<br />social media planning</h1>
        <p className="intro">
          Set up your brand once, then get content ideas, posting times and hashtags for Instagram and LinkedIn.
        </p>

        <div className="layout">
          <div className="stack">
            <ScanPanel onResult={updateProfile} />
            <BrandPanel profile={profile} onChange={updateProfile} onGenerate={generateIdeas}
              loading={ideasTask.loading} error={ideasTask.error} />
            <HashtagPanel platform={profile.platform} query={query} onChange={setQuery}
              onGenerate={() => generateHashtags(query)} loading={hashtagTask.loading} error={hashtagTask.error} />
          </div>

          <div className="workspace">
            <nav className="tabs" aria-label="Results">
              {TABS.map((tab) => (
                <button key={tab.id} className="tab" aria-pressed={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}>
                  {tab.label}
                </button>
              ))}
            </nav>
            <div className="workspace-body" aria-busy={ideasTask.loading || hashtagTask.loading}>
              {activeTab === "ideas" && (
                <IdeaList ideas={current?.ideas?.ideas ?? []} platform={profile.platform} onCopy={copyText}
                  onMatchHashtags={matchHashtags} hashtagsBusy={hashtagTask.loading} />
              )}
              {activeTab === "hashtags" && <HashtagBank hashtags={current?.hashtags} onCopy={copyText} />}
              {activeTab === "timing" && <TimingPanel windows={current?.ideas?.windows} />}
            </div>
          </div>
        </div>

        <footer className="footer">© {new Date().getFullYear()} BrandSpark AI. AI-generated content: review before posting.</footer>
      </main>
    </>
  );
}
