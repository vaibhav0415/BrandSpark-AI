import type { GenerateRequest, GenerateResults } from "../../shared/types";

export async function generate<A extends GenerateRequest["action"]>(
  request: Extract<GenerateRequest, { action: A }>,
): Promise<GenerateResults[A]> {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(45_000),
  }).catch(() => {
    throw new Error("Could not reach the server. Check your connection and try again.");
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error ?? `Request failed (${response.status}). Please try again.`);
  }
  return data as GenerateResults[A];
}
