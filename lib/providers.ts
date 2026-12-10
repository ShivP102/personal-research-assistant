import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { getChatModel, loadModelEnv, parseModelId } from "./model";
import type { ModelOption, ProviderInfo, SearchResult } from "./types";

const SYSTEM_PROMPT =
  "You write clear, well-structured markdown answers with inline source citations.";

const OPENAI_MODELS: ModelOption[] = [
  { id: "openai:gpt-4.1-mini", label: "GPT-4.1 mini" },
  { id: "openai:gpt-4.1", label: "GPT-4.1" },
  { id: "openai:gpt-4o-mini", label: "GPT-4o mini" },
  { id: "openai:gpt-4o", label: "GPT-4o" },
];

const ANTHROPIC_MODELS: ModelOption[] = [
  { id: "anthropic:claude-haiku-4-5", label: "Claude Haiku 4.5" },
  { id: "anthropic:claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
  { id: "anthropic:claude-3-5-haiku-latest", label: "Claude 3.5 Haiku" },
];

const OLLAMA_MODELS: ModelOption[] = [
  { id: "ollama:qwen2.5:7b", label: "Qwen 2.5 7B" },
  { id: "ollama:llama3.2", label: "Llama 3.2" },
];

const OPENROUTER_MODELS: ModelOption[] = [
  {
    id: "openrouter:anthropic/claude-3.5-haiku",
    label: "Claude 3.5 Haiku (OpenRouter)",
  },
  {
    id: "openrouter:openai/gpt-4.1-mini",
    label: "GPT-4.1 mini (OpenRouter)",
  },
];

function hasOllama(): boolean {
  loadModelEnv();
  return Boolean(
    process.env.OLLAMA_BASE_URL?.trim() || process.env.OLLAMA_HOST?.trim(),
  );
}

export function listConfiguredProviders(): ProviderInfo[] {
  loadModelEnv();
  const providers: ProviderInfo[] = [];

  if (process.env.OPENAI_API_KEY) {
    providers.push({
      id: "openai",
      name: "OpenAI",
      models: OPENAI_MODELS,
    });
  }
  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      id: "anthropic",
      name: "Anthropic",
      models: ANTHROPIC_MODELS,
    });
  }
  if (hasOllama()) {
    providers.push({
      id: "ollama",
      name: "Ollama (local)",
      models: OLLAMA_MODELS,
    });
  }
  if (process.env.OPENROUTER_API_KEY) {
    providers.push({
      id: "openrouter",
      name: "OpenRouter",
      models: OPENROUTER_MODELS,
    });
  }

  return providers;
}

export function listSelectableModelIds(): string[] {
  return listConfiguredProviders().flatMap((p) =>
    p.models.map((m) => m.id),
  );
}

function buildPrompt(query: string, sources: SearchResult[]): string {
  const sourceBlock = sources
    .map(
      (s, i) =>
        `[${i + 1}] ${s.title}\nURL: ${s.url}\n${s.snippet}`,
    )
    .join("\n\n");

  return `You are a personal research assistant. Answer the user's question using the web search results below. Cite sources with bracket numbers like [1] when you use them. If results are insufficient, say so clearly.

Question:
${query}

Search results:
${sourceBlock || "(no results)"}`;
}

function contentToString(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block && typeof block === "object" && "text" in block) {
          return String((block as { text: string }).text);
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

export async function generateAnswer(
  modelId: string,
  query: string,
  sources: SearchResult[],
): Promise<string> {
  const prompt = buildPrompt(query, sources);
  const chatModel = await getChatModel(modelId);
  const response = await chatModel.invoke([
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage(prompt),
  ]);
  return contentToString(response.content);
}

export function assertModelId(modelId: string): void {
  const allowed = listSelectableModelIds();
  if (!allowed.includes(modelId)) {
    const { provider } = parseModelId(modelId);
    throw new Error(
      `Model ${modelId} is not configured. Add credentials for provider "${provider}" or pick another model.`,
    );
  }
}

/** For Chroma metadata — legacy `provider` + short model name fields. */
export function modelIdToStorage(modelId: string): {
  provider: string;
  model: string;
} {
  return parseModelId(modelId);
}