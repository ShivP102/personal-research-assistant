import { assertModelId, generateAnswer } from "@/lib/providers";
import { webSearch } from "@/lib/search";
import type { ChatRequest } from "@/lib/types";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequest & {
      provider?: string;
      model?: string;
    };
    const query = body.query?.trim();
    if (!query) {
      return NextResponse.json({ error: "query is required" }, { status: 400 });
    }

    const modelId =
      body.modelId?.trim() ||
      (body.provider && body.model
        ? `${body.provider}:${body.model}`
        : "");

    if (!modelId) {
      return NextResponse.json(
        { error: "modelId is required" },
        { status: 400 },
      );
    }

    assertModelId(modelId);

    const sources = await webSearch(query);
    const answer = await generateAnswer(modelId, query, sources);

    const pendingId = crypto.randomUUID();

    return NextResponse.json({
      answer,
      sources,
      modelId,
      pendingId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Chat failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}