import type { ContentIdea, Platform } from "../../shared/types";
import { EmptyState } from "./ui";

function scoreLevel(score: number) {
  if (score >= 80) return "high";
  return score >= 60 ? "medium" : "low";
}

export function IdeaList({ ideas, platform, onCopy, onMatchHashtags, hashtagsBusy }: {
  ideas: ContentIdea[];
  platform: Platform;
  onCopy: (text: string) => void;
  onMatchHashtags: (idea: ContentIdea) => void;
  hashtagsBusy: boolean;
}) {
  if (ideas.length === 0) {
    return <EmptyState icon="💡" title="No content ideas yet" text="Fill in your brand profile and select Generate." />;
  }

  return (
    <div className="stack">
      {ideas.map((idea, index) => (
        <article className="card" key={index}>
          <div className="card-head">
            <div className="chips">
              <span className={`badge ${platform}`}>{idea.format}</span>
              {idea.isFounderPost && <span className="badge founder">Founder post</span>}
            </div>
            <div className="score" title="An estimate made by AI, not a measured value">
              <span className="eyebrow">AI virality estimate</span>
              <strong className={scoreLevel(idea.viralityScore)}>{idea.viralityScore}</strong>
            </div>
          </div>

          {idea.hook && <p className="hook"><span className="eyebrow yellow">Hook</span> {idea.hook}</p>}
          <p className="caption">{idea.caption || idea.body}</p>
          {idea.cta && <p className="muted"><span className="eyebrow pink">CTA</span> {idea.cta}</p>}

          <div className="card-foot">
            <span className="muted">⏰ {idea.postTime}</span>
            <div className="chips">
              <button className="small-button yellow" disabled={hashtagsBusy} onClick={() => onMatchHashtags(idea)}>
                # Match hashtags
              </button>
              <button className="small-button" onClick={() => onCopy(idea.caption || [idea.hook, idea.body, idea.cta].filter(Boolean).join("\n\n"))}>
                Copy
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
