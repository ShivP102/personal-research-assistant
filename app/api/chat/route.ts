import { assertProviderModel, generateAnswer } from "@/lib/providers";
import { webSearch } from "@/lib/search";
import type { ChatRequest, LlmProviderId } from "@/lib/types";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequest;
    const query = body.query?.trim();
    if (!query) {
      return NextResponse.json({ error: "query is required" }, { status: 400 });
    }
    if (!body.provider || !body.model) {
      return NextResponse.json(
        { error: "provider and model are required" },
        { status: 400 },
      );
    }

    assertProviderModel(body.provider as LlmProviderId, body.model);

    const sources = await webSearch(query);
    const answer = await generateAnswer(
      body.provider,
      body.model,
      query,
      sources,
    );

    const pendingId = crypto.randomUUID();

    return NextResponse.json({
      answer,
      sources,
      provider: body.provider,
      model: body.model,
      pendingId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Chat failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}