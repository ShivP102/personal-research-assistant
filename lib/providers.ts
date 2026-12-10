import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";
import type { LlmProviderId, ProviderInfo, SearchResult } from "./types";

const OPENAI_MODELS = [
  "gpt-4o-mini",
  "gpt-4o",
  "gpt-4.1-mini",
  "gpt-4.1",
] as const;

const ANTHROPIC_MODELS = [
  "claude-sonnet-4-20250514",
  "claude-3-5-haiku-latest",
  "claude-3-5-sonnet-latest",
] as const;

const GOOGLE_MODELS = [
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
] as const;

export function listConfiguredProviders(): ProviderInfo[] {
  const providers: ProviderInfo[] = [];
  if (process.env.OPENAI_API_KEY) {
    providers.push({
      id: "openai",
      name: "OpenAI",
      models: [...OPENAI_MODELS],
    });
  }
  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      id: "anthropic",
      name: "Anthropic",
      models: [...ANTHROPIC_MODELS],
    });
  }
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    providers.push({
      id: "google",
      name: "Google Gemini",
      models: [...GOOGLE_MODELS],
    });
  }
  return providers;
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

export async function generateAnswer(
  provider: LlmProviderId,
  model: string,
  query: string,
  sources: SearchResult[],
): Promise<string> {
  const prompt = buildPrompt(query, sources);

  switch (provider) {
    case "openai": {
      const key = process.env.OPENAI_API_KEY;
      if (!key) throw new Error("OPENAI_API_KEY is not configured");
      const client = new OpenAI({ apiKey: key });
      const completion = await client.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content:
              "You write clear, well-structured markdown answers with inline source citations.",
          },
          { role: "user", content: prompt },
        ],
      });
      return completion.choices[0]?.message?.content?.trim() ?? "";
    }
    case "anthropic": {
      const key = process.env.ANTHROPIC_API_KEY;
      if (!key) throw new Error("ANTHROPIC_API_KEY is not configured");
      const client = new Anthropic({ apiKey: key });
      const message = await client.messages.create({
        model,
        max_tokens: 4096,
        system:
          "You write clear, well-structured markdown answers with inline source citations.",
        messages: [{ role: "user", content: prompt }],
      });
      const block = message.content.find((b) => b.type === "text");
      return block && block.type === "text" ? block.text.trim() : "";
    }
    case "google": {
      const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
      if (!key) throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not configured");
      const genAI = new GoogleGenerativeAI(key);
      const generativeModel = genAI.getGenerativeModel({ model });
      const result = await generativeModel.generateContent(prompt);
      return result.response.text().trim();
    }
    default: {
      const _exhaustive: never = provider;
      throw new Error(`Unknown provider: ${_exhaustive}`);
    }
  }
}

export function assertProviderModel(
  provider: LlmProviderId,
  model: string,
): void {
  const configured = listConfiguredProviders();
  const match = configured.find((p) => p.id === provider);
  if (!match) {
    throw new Error(`Provider ${provider} is not configured`);
  }
  if (!match.models.includes(model)) {
    throw new Error(`Model ${model} is not allowed for ${provider}`);
  }
}