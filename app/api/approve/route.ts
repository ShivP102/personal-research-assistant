import { persistApproved } from "@/lib/chroma";
import type { ApproveRequest } from "@/lib/types";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ApproveRequest;
    if (!body.query?.trim() || !body.answer?.trim()) {
      return NextResponse.json(
        { error: "query and answer are required" },
        { status: 400 },
      );
    }

    const id = await persistApproved({
      query: body.query,
      answer: body.answer,
      sources: body.sources ?? [],
      provider: body.provider,
      model: body.model,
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