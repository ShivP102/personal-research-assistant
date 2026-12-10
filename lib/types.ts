export type SearchProviderId = "tavily" | "serper" | "brave";

export type LlmProviderId =
  | "openai"
  | "anthropic"
  | "ollama"
  | "openrouter"
  | string;

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

/** LangChain `initChatModel` id, e.g. `openai:gpt-4.1`. */
export type ModelId = string;

export interface ChatRequest {
  query: string;
  /** Full LangChain model id from the picker. */
  modelId: ModelId;
}

export interface ChatResponse {
  answer: string;
  sources: SearchResult[];
  modelId: ModelId;
  pendingId: string;
}

export interface ApproveRequest {
  pendingId: string;
  query: string;
  answer: string;
  sources: SearchResult[];
  modelId: ModelId;
}

export interface HistoryListItem {
  id: string;
  query: string;
  provider: string;
  model: string;
  modelId?: string;
  createdAt: string;
}

export interface HistoryEntry extends HistoryListItem {
  answer: string;
  sources: SearchResult[];
}

export interface ModelOption {
  id: ModelId;
  label: string;
}

export interface ProviderInfo {
  id: string;
  name: string;
  models: ModelOption[];
}