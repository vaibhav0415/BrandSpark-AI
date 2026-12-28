import type { HashtagTiers } from "../../shared/types";
import { EmptyState } from "./ui";

const TIERS = [
  { key: "niche", label: "Niche / branded", description: "Low competition · High relevance" },
  { key: "mid", label: "Mid-tier", description: "Balanced reach and relevance" },
  { key: "broad", label: "Broad discovery", description: "High competition · Maximum exposure" },
] as const;

export function HashtagBank({ hashtags, onCopy }: { hashtags?: HashtagTiers; onCopy: (text: string) => void }) {
  if (!hashtags) {
    return <EmptyState icon="#" title="No hashtags yet" text="Use the Hashtag Generator panel to create some." />;
  }

  return (
    <div className="stack">
      {TIERS.map(({ key, label, description }) => (
        <section className={`card tier-${key}`} key={key}>
          <div className="card-head">
            <div>
              <span className="eyebrow tier-label">{label}</span> <span className="muted">{description}</span>
            </div>
            <button className="small-button" onClick={() => onCopy(hashtags[key].join(" "))}>Copy all</button>
          </div>
          <div className="chips">
            {hashtags[key].map((tag) => (
              <button className="tag" key={tag} title="Copy hashtag" onClick={() => onCopy(tag)}>{tag}</button>
            ))}
          </div>
        </section>
      ))}
      <button className="button accent" onClick={() => onCopy(TIERS.flatMap(({ key }) => hashtags[key]).join(" "))}>
        # Copy all hashtags
      </button>
    </div>
  );
}
