"use client";

import { MarkdownAnswer } from "@/components/MarkdownAnswer";
import { SourceCards } from "@/components/SourceCards";
import type { HistoryEntry, HistoryListItem } from "@/lib/types";
import { useCallback, useEffect, useState } from "react";

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryListItem[]>([]);
  const [selected, setSelected] = useState<HistoryEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load");
      setItems(data.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load history");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function openEntry(id: string) {
    setDetailLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/history/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load entry");
      setSelected(data as HistoryEntry);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load entry");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Approved history</h1>
        <p className="mt-1 text-sm text-muted">
          Entries saved when you click Approve on the chat screen.
        </p>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
          {error.includes("connect") || error.includes("fetch") ? (
            <span className="block mt-1">
              Run embedded Chroma in another terminal:{" "}
              <code className="font-mono text-xs">npm run chroma</code>
            </span>
          ) : null}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,280px)_1fr]">
        <aside className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          {loading ? (
            <p className="text-sm text-muted">Loading…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted">No approved entries yet.</p>
          ) : (
            <ul className="space-y-1">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => void openEntry(item.id)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm transition hover:bg-background ${
                      selected?.id === item.id
                        ? "bg-background font-medium"
                        : "text-foreground"
                    }`}
                  >
                    <span className="line-clamp-2">{item.query}</span>
                    <span className="mt-1 block text-xs text-muted">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString()
                        : ""}{" "}
                      · {item.modelId ?? `${item.provider}/${item.model}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="min-h-[200px] rounded-2xl border border-border bg-card p-6 shadow-sm">
          {detailLoading ? (
            <p className="text-sm text-muted">Loading entry…</p>
          ) : selected ? (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold">{selected.query}</h2>
              <MarkdownAnswer content={selected.answer} />
              <div>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
                  Sources
                </h3>
                <SourceCards sources={selected.sources} />
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">
              Select an entry to view the saved answer and sources.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}