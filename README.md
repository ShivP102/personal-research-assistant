# Personal Research Assistant

Next.js app for web-backed research: search the web, synthesize answers with your choice of LLM, and persist only the Q&A you **Approve** to local Chroma.

## Features

- **Web search** — Tavily (primary), with Serper and Brave as optional fallbacks via env keys
- **Model picker** — LangChain [`initChatModel`](https://js.langchain.com/docs/how_to/chat_models_universal_init/) ids (e.g. `openai:gpt-4.1`, `anthropic:claude-haiku-4-5`); only providers with credentials appear
- **Chroma** — embedded local server with on-disk data under `data/chroma` (gitignored)
- **Screens** — Chat (ask, Approve, Discard) and History (approved entries)

## Prerequisites

- Node.js 20+
- API keys in `.env.local` (see `.env.example`)

## LLM setup (LangChain)

Chat models are created via `lib/model.ts` using `initChatModel` with provider-prefixed ids.

| Package | Env vars | Example model id |
|---------|----------|------------------|
| `@langchain/openai` | `OPENAI_API_KEY` | `openai:gpt-4.1-mini` |
| `@langchain/anthropic` | `ANTHROPIC_API_KEY` | `anthropic:claude-haiku-4-5` |
| `@langchain/ollama` | `OLLAMA_BASE_URL` | `ollama:qwen2.5:7b` |
| `@langchain/openai` (OpenRouter) | `OPENROUTER_API_KEY` | `openrouter:openai/gpt-4.1-mini` |

**Strong model profile:** set `STRONG_MODEL` to a LangChain id (e.g. `anthropic:claude-sonnet-4-6`). Server code can call `getChatModel(id, { strong: true })` to prefer that env override with longer timeouts.

### Optional providers

Install and wire models in `lib/providers.ts` when needed:

```bash
npm install @langchain/google-genai   # GOOGLE_GENERATIVE_AI_API_KEY
npm install @langchain/aws            # AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
```

## Environment variables

| Variable | Purpose |
|----------|---------|
| `TAVILY_API_KEY` | Primary web search |
| `SERPER_API_KEY` | Optional search fallback |
| `BRAVE_SEARCH_API_KEY` | Optional search fallback |
| `SEARCH_PROVIDER` | Optional: `tavily` \| `serper` \| `brave` |
| `OPENAI_API_KEY` | OpenAI chat models + embeddings for Chroma |
| `ANTHROPIC_API_KEY` | Anthropic chat models |
| `OPENROUTER_API_KEY` | OpenRouter-routed models |
| `OLLAMA_BASE_URL` | Ollama API base (shows local models in picker) |
| `STRONG_MODEL` | Optional LangChain id for heavier reasoning |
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
  model.ts        # dotenv, undici Agent, getChatModel / initChatModel
  providers.ts    # Model catalog, generateAnswer via LangChain
  search.ts       # Tavily / Serper / Brave
  chroma.ts       # Approved Q&A collection
data/chroma/      # Local persistence (gitignored)
```