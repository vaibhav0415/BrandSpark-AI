import { HASHTAG_COUNT, LIMITS, type Platform } from "../../shared/types";
import { ErrorMessage, Field, Panel } from "./ui";

export type HashtagQuery = { topic: string; nicheKeyword: string };

export function HashtagPanel({ platform, query, onChange, onGenerate, loading, error }: {
  platform: Platform;
  query: HashtagQuery;
  onChange: (query: HashtagQuery) => void;
  onGenerate: () => void;
  loading: boolean;
  error: string;
}) {
  return (
    <Panel icon="#" title="Hashtag Generator" subtitle={`Creates ${HASHTAG_COUNT[platform]} hashtags`}>
      <form onSubmit={(e) => { e.preventDefault(); onGenerate(); }}>
        <div className="row">
          <Field label="Topic">
            {(id) => (
              <input id={id} className="input" maxLength={LIMITS.shortText} value={query.topic}
                onChange={(e) => onChange({ ...query, topic: e.target.value })}
                placeholder="e.g. fitness, minimal design" />
            )}
          </Field>
          <Field label="Niche keyword (optional)">
            {(id) => (
              <input id={id} className="input" maxLength={LIMITS.shortText} value={query.nicheKeyword}
                onChange={(e) => onChange({ ...query, nicheKeyword: e.target.value })}
                placeholder="e.g. apex, run2027" />
            )}
          </Field>
        </div>
        <ErrorMessage message={error} />
        <button className="button accent" disabled={loading || !query.topic.trim()}>
          {loading ? "⏳ Generating..." : "# Generate hashtags"}
        </button>
      </form>
    </Panel>
  );
}
