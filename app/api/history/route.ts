import { listHistory } from "@/lib/chroma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const items = await listHistory();
    return NextResponse.json({ items });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load history";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}