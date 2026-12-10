"use client";

import { MarkdownAnswer } from "@/components/MarkdownAnswer";
import { SourceCards } from "@/components/SourceCards";
import type {
  ChatResponse,
  LlmProviderId,
  ProviderInfo,
  SearchResult,
} from "@/lib/types";
import { useCallback, useEffect, useState } from "react";

interface PendingResult {
  pendingId: string;
  query: string;
  answer: string;
  sources: SearchResult[];
  provider: LlmProviderId;
  model: string;
}

export default function ChatPage() {
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [searchProvider, setSearchProvider] = useState<string | null>(null);
  const [provider, setProvider] = useState<LlmProviderId | "">("");
  const [model, setModel] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingResult | null>(null);
  const [approveLoading, setApproveLoading] = useState(false);

  const loadProviders = useCallback(async () => {
    const res = await fetch("/api/providers");
    const data = await res.json();
    setProviders(data.providers ?? []);
    setSearchProvider(data.searchProvider ?? null);
    if (data.providers?.length) {
      const first = data.providers[0] as ProviderInfo;
      setProvider(first.id);
      setModel(first.models[0] ?? "");
    }
  }, []);

  useEffect(() => {
    void loadProviders();
  }, [loadProviders]);

  const selectedProvider = providers.find((p) => p.id === provider);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || !provider || !model) return;
    setLoading(true);
    setError(null);
    setPending(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, provider, model }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      const typed = data as ChatResponse;
      setPending({
        pendingId: typed.pendingId,
        query,
        answer: typed.answer,
        sources: typed.sources,
        provider: typed.provider,
        model: typed.model,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function onDiscard() {
    setPending(null);
    setError(null);
  }

  async function onApprove() {
    if (!pending) return;
    setApproveLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pendingId: pending.pendingId,
          query: pending.query,
          answer: pending.answer,
          sources: pending.sources,
          provider: pending.provider,
          model: pending.model,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Approve failed");
      setPending(null);
      setQuery("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approve failed");
    } finally {
      setApproveLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Ask a question</h1>
        <p className="mt-1 text-sm text-muted">
          Search:{" "}
          {searchProvider
            ? searchProvider
            : "none configured — add TAVILY_API_KEY or a fallback key"}
        </p>

        {!providers.length ? (
          <p className="mt-4 rounded-lg bg-background p-4 text-sm text-muted">
            No LLM providers configured. Add API keys to{" "}
            <code className="font-mono text-xs">.env.local</code> and restart
            the dev server.
          </p>
        ) : null}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <label className="flex flex-1 flex-col gap-1 text-sm">
              <span className="font-medium text-muted">Provider</span>
              <select
                value={provider}
                onChange={(e) => {
                  const id = e.target.value as LlmProviderId;
                  setProvider(id);
                  const p = providers.find((x) => x.id === id);
                  setModel(p?.models[0] ?? "");
                }}
                className="rounded-lg border border-border bg-background px-3 py-2"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-1 flex-col gap-1 text-sm">
              <span className="font-medium text-muted">Model</span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2"
              >
                {(selectedProvider?.models ?? []).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-muted">Your question</span>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={3}
              placeholder="What should I research?"
              className="rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>

          <button
            type="submit"
            disabled={loading || !providers.length || !query.trim()}
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition enabled:hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Searching & synthesizing…" : "Research"}
          </button>
        </form>

        {error ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        ) : null}
      </section>

      {pending ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Answer</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onDiscard}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted hover:bg-background"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={onApprove}
                disabled={approveLoading}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {approveLoading ? "Saving…" : "Approve"}
              </button>
            </div>
          </div>
          <MarkdownAnswer content={pending.answer} />
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              Sources
            </h3>
            <SourceCards sources={pending.sources} />
          </div>
        </section>
      ) : null}
    </div>
  );
}