import { ChromaClient } from "chromadb";
import OpenAI from "openai";
import path from "path";
import type { HistoryEntry, HistoryListItem, SearchResult } from "./types";

const COLLECTION_NAME = "approved_qa";

let clientPromise: Promise<ChromaClient> | null = null;

export function chromaDataPath(): string {
  return path.resolve(process.env.CHROMA_PATH ?? "./data/chroma");
}

function parseChromaUrl(): { host: string; port: number; ssl: boolean } {
  const raw = process.env.CHROMA_URL;
  if (!raw) {
    return { host: "localhost", port: 8000, ssl: false };
  }
  const url = new URL(raw);
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80,
    ssl: url.protocol === "https:",
  };
}

async function getClient(): Promise<ChromaClient> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const { host, port, ssl } = parseChromaUrl();
      return new ChromaClient({ host, port, ssl });
    })();
  }
  return clientPromise;
}

async function getCollection() {
  const client = await getClient();
  const { DefaultEmbeddingFunction } = await import(
    "@chroma-core/default-embed"
  );
  return client.getOrCreateCollection({
    name: COLLECTION_NAME,
    embeddingFunction: new DefaultEmbeddingFunction(),
  });
}

async function embedWithOpenAI(texts: string[]): Promise<number[][] | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const openai = new OpenAI({ apiKey: key });
  const model =
    process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small";
  const res = await openai.embeddings.create({ model, input: texts });
  return res.data.map((d) => d.embedding);
}

export interface ApprovedDocument {
  query: string;
  answer: string;
  sources: SearchResult[];
  provider: string;
  model: string;
  modelId?: string;
  createdAt: string;
}

export async function persistApproved(entry: ApprovedDocument): Promise<string> {
  const collection = await getCollection();
  const id = crypto.randomUUID();
  const document = `${entry.query}\n\n${entry.answer}`;
  const metadata: Record<string, string> = {
    query: entry.query,
    answer: entry.answer,
    sources: JSON.stringify(entry.sources),
    provider: entry.provider,
    model: entry.model,
    ...(entry.modelId ? { modelId: entry.modelId } : {}),
    createdAt: entry.createdAt,
  };

  const embeddings = await embedWithOpenAI([document]);
  if (embeddings) {
    await collection.add({
      ids: [id],
      documents: [document],
      metadatas: [metadata],
      embeddings,
    });
  } else {
    await collection.add({
      ids: [id],
      documents: [document],
      metadatas: [metadata],
    });
  }
  return id;
}

export async function listHistory(): Promise<HistoryListItem[]> {
  const collection = await getCollection();
  const result = await collection.get({
    include: ["metadatas"],
  });

  const items: HistoryListItem[] = [];
  for (let i = 0; i < result.ids.length; i++) {
    const meta = result.metadatas?.[i];
    if (!meta || typeof meta !== "object") continue;
    const m = meta as Record<string, string>;
    items.push({
      id: result.ids[i]!,
      query: m.query ?? "",
      provider: m.provider ?? "",
      model: m.model ?? "",
      modelId: m.modelId,
      createdAt: m.createdAt ?? "",
    });
  }

  items.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return items;
}

export async function getHistoryEntry(id: string): Promise<HistoryEntry | null> {
  const collection = await getCollection();
  const result = await collection.get({
    ids: [id],
    include: ["metadatas"],
  });
  if (!result.ids.length) return null;
  const meta = result.metadatas?.[0] as Record<string, string> | undefined;
  if (!meta) return null;

  let sources: SearchResult[] = [];
  try {
    sources = JSON.parse(meta.sources ?? "[]") as SearchResult[];
  } catch {
    sources = [];
  }

  return {
    id: result.ids[0]!,
    query: meta.query ?? "",
    answer: meta.answer ?? "",
    sources,
    provider: meta.provider ?? "",
    model: meta.model ?? "",
    modelId: meta.modelId,
    createdAt: meta.createdAt ?? "",
  };
}