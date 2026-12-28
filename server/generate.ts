import { buildPrompt, SYSTEM_PROMPT } from "./prompts.js";
import { HttpError, parseRequest, toHashtags, toIdea, toIdeasResult, toScanResult } from "./validate.js";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const MAX_BODY_CHARS = 20_000;
// Kept small so the free plan's tokens-per-minute limit is not used up by one request.
const MAX_TOKENS = { scan: 1500, ideas: 5500, idea: 2000, hashtags: 2000 };

// Best-effort limit: each serverless instance keeps its own counts.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

function checkRateLimit(ip: string) {
  const now = Date.now();
  if (hits.size > 1000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    throw new HttpError(429, "Too many requests. Please wait a minute and try again.");
  }
  hits.set(ip, [...recent, now]);
}

async function askModel(prompt: string, maxTokens: number): Promise<unknown> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new HttpError(500, "The server is missing GROQ_API_KEY.");

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_completion_tokens: maxTokens,
      reasoning_effort: "low",
      include_reasoning: false,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    console.error("Groq error", response.status, await response.text());
    if (response.status === 429) throw new HttpError(429, "The AI service is busy. Please try again shortly.");
    throw new HttpError(502, "The AI service rejected the request. Check the server logs.");
  }

  const data = (await response.json()) as { choices?: { finish_reason?: string; message?: { content?: string } }[] };
  const choice = data.choices?.[0];
  if (choice?.finish_reason === "length") throw new HttpError(502, "The answer was cut off. Please try again.");

  try {
    return JSON.parse(choice?.message?.content ?? "");
  } catch {
    throw new HttpError(502, "The AI returned an unreadable answer. Please try again.");
  }
}

export async function handleGenerate(request: Request): Promise<Response> {
  try {
    checkRateLimit(request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local");

    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) throw new HttpError(413, "The request is too large.");

    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "The request is not valid JSON.");
    }

    const input = parseRequest(body);
    const answer = await askModel(buildPrompt(input), MAX_TOKENS[input.action]);
    const toResult = { scan: toScanResult, ideas: toIdeasResult, idea: toIdea, hashtags: toHashtags }[input.action];

    return Response.json(toResult(answer));
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
