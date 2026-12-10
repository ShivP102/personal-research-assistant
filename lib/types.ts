export type SearchProviderId = "tavily" | "serper" | "brave";

export type LlmProviderId = "openai" | "anthropic" | "google";

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface ChatRequest {
  query: string;
  provider: LlmProviderId;
  model: string;
}

export interface ChatResponse {
  answer: string;
  sources: SearchResult[];
  provider: LlmProviderId;
  model: string;
  pendingId: string;
}

export interface ApproveRequest {
  pendingId: string;
  query: string;
  answer: string;
  sources: SearchResult[];
  provider: LlmProviderId;
  model: string;
}

export interface HistoryListItem {
  id: string;
  query: string;
  provider: LlmProviderId;
  model: string;
  createdAt: string;
}

export interface HistoryEntry extends HistoryListItem {
  answer: string;
  sources: SearchResult[];
}

export interface ProviderInfo {
  id: LlmProviderId;
  name: string;
  models: string[];
}