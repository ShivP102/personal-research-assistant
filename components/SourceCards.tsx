import type { SearchResult } from "@/lib/types";

export function SourceCards({ sources }: { sources: SearchResult[] }) {
  if (!sources.length) {
    return (
      <p className="text-sm text-muted">No sources returned from search.</p>
    );
  }

  return (
    <ul className="grid gap-3">
      {sources.map((s, i) => (
        <li
          key={`${s.url}-${i}`}
          className="rounded-xl border border-border bg-card p-4 shadow-sm"
        >
          <p className="text-xs font-medium text-muted">[{i + 1}]</p>
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className="mt-1 block font-medium text-accent hover:underline"
          >
            {s.title}
          </a>
          {s.snippet ? (
            <p className="mt-2 line-clamp-3 text-sm text-muted">{s.snippet}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}