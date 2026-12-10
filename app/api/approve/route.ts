import { persistApproved } from "@/lib/chroma";
import { modelIdToStorage } from "@/lib/providers";
import type { ApproveRequest } from "@/lib/types";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ApproveRequest & {
      provider?: string;
      model?: string;
    };
    if (!body.query?.trim() || !body.answer?.trim()) {
      return NextResponse.json(
        { error: "query and answer are required" },
        { status: 400 },
      );
    }

    const modelId =
      body.modelId?.trim() ||
      (body.provider && body.model
        ? `${body.provider}:${body.model}`
        : "");
    if (!modelId) {
      return NextResponse.json({ error: "modelId is required" }, { status: 400 });
    }

    const { provider, model } = modelIdToStorage(modelId);

    const id = await persistApproved({
      query: body.query,
      answer: body.answer,
      sources: body.sources ?? [],
      provider,
      model,
      modelId,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ id });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to persist approval";
    const hint =
      message.includes("connect") || message.includes("fetch")
        ? " Start embedded Chroma: npm run chroma"
        : "";
    return NextResponse.json(
      { error: message + hint },
      { status: 500 },
    );
  }
}