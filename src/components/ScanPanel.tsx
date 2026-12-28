import { useState } from "react";
import { LIMITS, type ScanResult } from "../../shared/types";
import { useAsync } from "../hooks/useAsync";
import { generate } from "../lib/api";
import { ErrorMessage, Field, Panel } from "./ui";

export function ScanPanel({ onResult }: { onResult: (result: ScanResult) => void }) {
  const [description, setDescription] = useState("");
  const { loading, error, run } = useAsync();

  return (
    <Panel icon="🔍" title="Quick Start" subtitle="Describe your brand and we fill in the profile">
      <form onSubmit={(e) => {
        e.preventDefault();
        run(async () => onResult(await generate({ action: "scan", description })));
      }}>
        <Field label="Brand description">
          {(id) => (
            <textarea id={id} className="input" rows={3} maxLength={LIMITS.longText} value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. A premium organic coffee shop in New York for remote workers." />
          )}
        </Field>
        <ErrorMessage message={error} />
        <button className="button secondary" disabled={loading || !description.trim()}>
          {loading ? "⏳ Filling..." : "⚡ Auto-fill profile"}
        </button>
      </form>
    </Panel>
  );
}
