import { join } from "node:path";

import { initChatModel } from "langchain/chat_models/universal";
import { config } from "dotenv";
import { Agent, setGlobalDispatcher } from "undici";

let envLoaded = false;
let dispatcherSet = false;

/** Load `.env.local` then `.env` with override (Next.js convention). */
export function loadModelEnv(): void {
  if (envLoaded) return;
  const root = process.cwd();
  config({ path: join(root, ".env.local"), override: true });
  config({ path: join(root, ".env"), override: true });
  envLoaded = true;
}

function ensureDispatcher(): void {
  if (dispatcherSet) return;
  setGlobalDispatcher(new Agent({ connections: 64 }));
  dispatcherSet = true;
}

export type ChatModelInitOptions = {
  /** Use `STRONG_MODEL` env or heavier timeout/retry profile when true. */
  strong?: boolean;
  timeout?: number;
  maxRetries?: number;
};

/**
 * Resolve a LangChain chat model id (e.g. `openai:gpt-4.1`, `anthropic:claude-haiku-4-5`).
 * Optional `strong` uses `process.env.STRONG_MODEL` when set, else the same `modelId`.
 */
export async function getChatModel(
  modelId: string,
  options: ChatModelInitOptions = {},
) {
  loadModelEnv();
  ensureDispatcher();

  const resolvedId =
    options.strong && process.env.STRONG_MODEL?.trim()
      ? process.env.STRONG_MODEL.trim()
      : modelId;

  const timeout = options.timeout ?? (options.strong ? 120_000 : 60_000);
  const maxRetries = options.maxRetries ?? 2;

  return initChatModel(resolvedId, { timeout, maxRetries });
}

/** Parse `provider:rest` from a LangChain model id. */
export function parseModelId(modelId: string): {
  provider: string;
  model: string;
} {
  const idx = modelId.indexOf(":");
  if (idx === -1) {
    return { provider: "unknown", model: modelId };
  }
  return {
    provider: modelId.slice(0, idx),
    model: modelId.slice(idx + 1),
  };
}