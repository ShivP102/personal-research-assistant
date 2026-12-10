import type { SearchProviderId, SearchResult } from "./types";

function resolveSearchProvider(): SearchProviderId | null {
  const forced = process.env.SEARCH_PROVIDER?.toLowerCase();
  if (forced === "tavily" || forced === "serper" || forced === "brave") {
    if (hasKey(forced)) return forced;
    return null;
  }
  if (process.env.TAVILY_API_KEY) return "tavily";
  if (process.env.SERPER_API_KEY) return "serper";
  if (process.env.BRAVE_SEARCH_API_KEY) return "brave";
  return null;
}

function hasKey(provider: SearchProviderId): boolean {
  switch (provider) {
    case "tavily":
      return Boolean(process.env.TAVILY_API_KEY);
    case "serper":
      return Boolean(process.env.SERPER_API_KEY);
    case "brave":
      return Boolean(process.env.BRAVE_SEARCH_API_KEY);
  }
}

async function searchTavily(query: string): Promise<SearchResult[]> {
  const key = process.env.TAVILY_API_KEY;
  if (!key) throw new Error("TAVILY_API_KEY is not configured");

  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      query,
      max_results: 8,
      include_answer: false,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Tavily search failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as {
    results?: { title?: string; url?: string; content?: string }[];
  };

  return (data.results ?? []).map((r) => ({
    title: r.title ?? r.url ?? "Untitled",
    url: r.url ?? "",
    snippet: r.content ?? "",
  }));
}

async function searchSerper(query: string): Promise<SearchResult[]> {
  const key = process.env.SERPER_API_KEY;
  if (!key) throw new Error("SERPER_API_KEY is not configured");

  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": key,
    },
    body: JSON.stringify({ q: query, num: 8 }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Serper search failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as {
    organic?: { title?: string; link?: string; snippet?: string }[];
  };

  return (data.organic ?? []).map((r) => ({
    title: r.title ?? r.link ?? "Untitled",
    url: r.link ?? "",
    snippet: r.snippet ?? "",
  }));
}

async function searchBrave(query: string): Promise<SearchResult[]> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) throw new Error("BRAVE_SEARCH_API_KEY is not configured");

  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", "8");

  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": key,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Brave search failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as {
    web?: { results?: { title?: string; url?: string; description?: string }[] };
  };

  return (data.web?.results ?? []).map((r) => ({
    title: r.title ?? r.url ?? "Untitled",
    url: r.url ?? "",
    snippet: r.description ?? "",
  }));
}

export async function webSearch(query: string): Promise<SearchResult[]> {
  const provider = resolveSearchProvider();
  if (!provider) {
    throw new Error(
      "No search provider configured. Set TAVILY_API_KEY, SERPER_API_KEY, or BRAVE_SEARCH_API_KEY.",
    );
  }

  switch (provider) {
    case "tavily":
      return searchTavily(query);
    case "serper":
      return searchSerper(query);
    case "brave":
      return searchBrave(query);
  }
}

export function getConfiguredSearchProvider(): SearchProviderId | null {
  return resolveSearchProvider();
}