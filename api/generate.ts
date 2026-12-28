// Vercel serverless function: POST /api/generate
import { handleGenerate } from "../server/generate.js";

export function POST(request: Request): Promise<Response> {
  return handleGenerate(request);
}
