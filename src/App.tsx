import { useEffect, useRef, useState } from "react";
import type { ContentIdea, Platform } from "../shared/types";
import { BrandPanel } from "./components/BrandPanel";
import { HashtagBank } from "./components/HashtagBank";
import { HashtagPanel, type HashtagQuery } from "./components/HashtagPanel";
import { IdeaList } from "./components/IdeaList";
import { ScanPanel } from "./components/ScanPanel";
import { TimingPanel } from "./components/TimingPanel";
import { useAsync } from "./hooks/useAsync";
import { useBrandProfile } from "./hooks/useBrandProfile";
import { useStoredResults } from "./hooks/useStoredResults";
import { generate } from "./lib/api";
import { downloadIdeas } from "./lib/csv";

const TABS = [
  { id: "ideas", label: "✦ Content ideas" },
  { id: "hashtags", label: "# Hashtags" },
  { id: "timing", label: "⏰ Best times" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export default function App() {
  const [profile, updateProfile] = useBrandProfile();
  const [query, setQuery] = useState<HashtagQuery>({ topic: "", nicheKeyword: "" });
  const [results, saveResult] = useStoredResults();
  const [regenerating, setRegenerating] = useState<ContentIdea>();
  const [scrollRequest, setScrollRequest] = useState(0);
  const workspace = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>("ideas");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number>(undefined);
  const ideasTask = useAsync();
  const hashtagTask = useAsync();
  const regenerateTask = useAsync();

  const current = results[profile.platform];

  // On small screens the results sit below the forms, so bring them into view.
  useEffect(() => {
    const box = workspace.current?.getBoundingClientRect();
    if (scrollRequest && box && (box.top < 0 || box.top > window.innerHeight / 2)) {
      workspace.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [scrollRequest]);

  function showResults(tab: Tab) {
    setActiveTab(tab);
    setScrollRequest((count) => count + 1);
  }

  function regenerateIdea(idea: ContentIdea) {
    const platform: Platform = profile.platform;
    const saved = current?.ideas;
    if (!saved) return;
    setRegenerating(idea);
    regenerateTask.run(async () => {
      try {
        const avoid = saved.ideas.map((item) => item.hook);
        const next = await generate({ action: "idea", profile, avoid });
        saveResult(platform, (prev) =>
          prev.ideas ? { ideas: { ...prev.ideas, ideas: prev.ideas.ideas.map((item) => (item === idea ? next : item)) } } : {},
        );
      } finally {
        setRegenerating(undefined);
      }
    });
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
      const ideas = await generate({ action: "ideas", profile });
      saveResult(profile.platform, () => ({ ideas }));
      showResults("ideas");
      setQuery((prev) => (prev.topic ? prev : { ...prev, topic: profile.industry }));
    });
  }

  function generateHashtags(next: HashtagQuery) {
    hashtagTask.run(async () => {
      const hashtags = await generate({ action: "hashtags", platform: profile.platform, ...next });
      saveResult(profile.platform, () => ({ hashtags }));
      showResults("hashtags");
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

          <div className="workspace" ref={workspace}>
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
                  onMatchHashtags={matchHashtags} hashtagsBusy={hashtagTask.loading}
                  onRegenerate={regenerateIdea} regenerating={regenerating} regenerateError={regenerateTask.error}
                  onExport={() => downloadIdeas(current?.ideas?.ideas ?? [], profile.platform)} />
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
