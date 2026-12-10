# Personal Research Assistant

Next.js app for web-backed research: search the web, synthesize answers with your choice of LLM, and persist only the Q&A you **Approve** to local Chroma.

## Features

- **Web search** — Tavily (primary), with Serper and Brave as optional fallbacks via env keys
- **Model picker** — OpenAI, Anthropic, and Google Gemini (only providers with API keys appear)
- **Chroma** — embedded local server with on-disk data under `data/chroma` (gitignored)
- **Screens** — Chat (ask, Approve, Discard) and History (approved entries)

## Prerequisites

- Node.js 20+
- API keys in `.env.local` (see `.env.example`)

## Environment variables

| Variable | Purpose |
|----------|---------|
| `TAVILY_API_KEY` | Primary web search |
| `SERPER_API_KEY` | Optional search fallback |
| `BRAVE_SEARCH_API_KEY` | Optional search fallback |
| `SEARCH_PROVIDER` | Optional: `tavily` \| `serper` \| `brave` |
| `OPENAI_API_KEY` | OpenAI models + embeddings for Chroma |
| `ANTHROPIC_API_KEY` | Anthropic models |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini models |
| `CHROMA_PATH` | Persistence directory (default `./data/chroma`) |
| `CHROMA_URL` | Chroma server URL (default `http://localhost:8000`) |
| `OPENAI_EMBEDDING_MODEL` | Default `text-embedding-3-small` |

## Run locally

```bash
cp .env.example .env.local
# Edit .env.local with your keys

npm install

# Terminal 1 — embedded Chroma with on-disk storage
npm run chroma

# Terminal 2 — Next.js (port 3001)
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

### Production note

Vercel serverless has an ephemeral filesystem; local Chroma data does not survive there. Use this assistant on a host with a persistent volume, or point `CHROMA_URL` at Chroma Cloud / a self-hosted server.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Next.js dev server on port 3001 |
| `npm run chroma` | Local Chroma server with `--path ./data/chroma` |
| `npm run build` | Production build |
| `npm run start` | Production server on port 3001 |

## Layout

```
app/
  chat/           # Chat UI
  history/        # Approved Q&A
  api/
    providers/    # Configured LLM providers
    chat/         # Search + answer (no persistence)
    approve/      # Persist to Chroma
    history/      # List / detail
lib/
  providers.ts    # LLM adapters
  search.ts       # Tavily / Serper / Brave
  chroma.ts       # Approved Q&A collection
data/chroma/      # Local persistence (gitignored)
```