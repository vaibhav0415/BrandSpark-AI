import {
  LANGUAGES, LIMITS, PLATFORMS, REGIONS, TONES,
  type BrandProfile, type Language, type Region, type Tone,
} from "../../shared/types";
import { ErrorMessage, Field, Panel } from "./ui";

const PLATFORM_LABEL = { instagram: "📸 Instagram", linkedin: "💼 LinkedIn" };
const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function BrandPanel({ profile, onChange, onGenerate, loading, error }: {
  profile: BrandProfile;
  onChange: (changes: Partial<BrandProfile>) => void;
  onGenerate: () => void;
  loading: boolean;
  error: string;
}) {
  const textInput = (
    key: "brandName" | "industry" | "targetAudience",
    label: string,
    placeholder: string,
  ) => (
    <Field label={label}>
      {(id) => (
        <input id={id} className="input" required maxLength={LIMITS.shortText} placeholder={placeholder}
          value={profile[key]} onChange={(e) => onChange({ [key]: e.target.value })} />
      )}
    </Field>
  );

  return (
    <Panel icon="👤" title="Brand Profile" subtitle="Saved in this browser and used by all generators">
      <form onSubmit={(e) => { e.preventDefault(); onGenerate(); }}>
        <div className="toggle" role="group" aria-label="Social media platform">
          {PLATFORMS.map((platform) => (
            <button key={platform} type="button" className={`toggle-option ${platform}`}
              aria-pressed={profile.platform === platform} onClick={() => onChange({ platform })}>
              {PLATFORM_LABEL[platform]}
            </button>
          ))}
        </div>

        <div className="row">
          {textInput("brandName", "Brand name", "e.g. ApexFit")}
          {textInput("industry", "Industry / niche", "e.g. Activewear, SaaS")}
        </div>

        <div className="row">
          <Field label="Tone of voice">
            {(id) => (
              <select id={id} className="input" value={profile.tone}
                onChange={(e) => onChange({ tone: e.target.value as Tone })}>
                {TONES.map((tone) => <option key={tone} value={tone}>{capitalize(tone)}</option>)}
              </select>
            )}
          </Field>
          {textInput("targetAudience", "Target audience", "e.g. Busy gym-goers")}
        </div>

        <div className="row">
          <Field label="Content language">
            {(id) => (
              <select id={id} className="input" value={profile.language}
                onChange={(e) => onChange({ language: e.target.value as Language })}>
                {LANGUAGES.map((language) => <option key={language}>{language}</option>)}
              </select>
            )}
          </Field>
          <Field label="Audience time zone">
            {(id) => (
              <select id={id} className="input" value={profile.region}
                onChange={(e) => onChange({ region: e.target.value as Region })}>
                {REGIONS.map((region) => <option key={region}>{region}</option>)}
              </select>
            )}
          </Field>
        </div>

        <Field label="Example captions (optional)">
          {(id) => (
            <textarea id={id} className="input" rows={3} maxLength={LIMITS.longText} value={profile.pastCaptions}
              onChange={(e) => onChange({ pastCaptions: e.target.value })}
              placeholder="Paste 1-2 captions whose style you like..." />
          )}
        </Field>

        <ErrorMessage message={error} />
        <button className="button primary" disabled={loading}>
          {loading ? "⏳ Generating ideas..." : "⚡ Generate 5 content ideas"}
        </button>
      </form>
    </Panel>
  );
}
