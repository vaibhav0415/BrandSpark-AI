import { afterEach, describe, expect, it, vi } from "vitest";
import { handleGenerate } from "../server/generate";

function call(body: unknown, ip: string) {
  return handleGenerate(
    new Request("http://localhost/api/generate", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const scan = { action: "scan", description: "A coffee shop" };

function mockModel(content: unknown, finishReason = "stop") {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubGlobal("fetch", async () =>
    Response.json({ choices: [{ finish_reason: finishReason, message: { content: JSON.stringify(content) } }] }),
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("handleGenerate", () => {
  it("returns the validated result", async () => {
    mockModel({ brandName: "Acme", industry: "Coffee" });
    const response = await call(scan, "ok");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ brandName: "Acme", tone: "professional" });
  });

  it("explains a missing API key", async () => {
    vi.stubEnv("GROQ_API_KEY", "");

    expect((await call(scan, "no-key")).status).toBe(500);
  });

  it("rejects a body that is not JSON", async () => {
    expect((await call("{", "bad-json")).status).toBe(400);
  });

  it("reports an answer that was cut off", async () => {
    mockModel({}, "length");

    expect((await call(scan, "cut-off")).status).toBe(502);
  });

  it("limits each address to 10 requests per minute", async () => {
    for (let i = 0; i < 10; i++) await call("{", "busy");

    expect((await call("{", "busy")).status).toBe(429);
  });
});
