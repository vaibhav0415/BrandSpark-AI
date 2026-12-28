# BrandSpark AI

Generates content ideas, hashtags and posting times for Instagram and LinkedIn.

Built with React, TypeScript and Vite. AI requests go to [Groq](https://groq.com) through a server function, so the API key never reaches the browser.

## Features

- Content ideas in English, Hindi or Hinglish
- Posting times in the audience's time zone
- Regenerate a single idea
- Results saved in the browser, with CSV export

## Run locally

1. Install dependencies: `npm ci`
2. Create the environment file: `cp .env.example .env`
3. Add your Groq API key to `.env`.
4. Start the app: `npm run dev`

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server, including `/api/generate` |
| `npm run build` | Type check and production build |
| `npm run lint` | Lint |
| `npm test` | Unit tests |

## Structure

```
api/       Vercel function (POST /api/generate)
server/    Prompts, input and output validation, Groq call
shared/    Types used by both browser and server
src/       React app: components, hooks, API client
```

## Environment variables

| Name | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Yes | Groq API key. Do not prefix it with `VITE_`. |
| `GROQ_MODEL` | No | Defaults to `openai/gpt-oss-120b` |

## Deploy on Vercel

Add `GROQ_API_KEY` under Project Settings > Environment Variables, then deploy.

## Limitations

- The rate limit (10 requests per minute per IP) is kept in memory, per server instance. Use a shared store for a strict limit.
- Virality scores and posting times are AI estimates, not measured data.
