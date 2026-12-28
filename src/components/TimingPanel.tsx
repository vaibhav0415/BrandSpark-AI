import type { PostingWindows } from "../../shared/types";
import { EmptyState } from "./ui";

export function TimingPanel({ windows }: { windows?: PostingWindows }) {
  if (!windows) {
    return <EmptyState icon="⏰" title="No timing data yet" text="Generate content ideas first. Posting times are included." />;
  }

  const block = (title: string, content: string) => (
    <section className="card">
      <h3 className="eyebrow">{title}</h3>
      <p className="caption">{content || "Not provided"}</p>
    </section>
  );

  return (
    <div className="stack">
      <div className="row">
        {block("Primary window", windows.primaryWindow)}
        {block("Secondary window", windows.secondaryWindow)}
      </div>
      <section className="card">
        <h3 className="eyebrow">Best days to post</h3>
        <div className="chips">
          {windows.bestDays.map((day) => <span className="badge instagram" key={day}>{day}</span>)}
        </div>
      </section>
      {block("Time zone logic", windows.timezoneLogic)}
      {block("Engagement strategy", windows.engagementStrategy)}
    </div>
  );
}
