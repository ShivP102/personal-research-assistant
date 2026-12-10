import { getHistoryEntry } from "@/lib/chroma";
import { NextResponse } from "next/server";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const entry = await getHistoryEntry(id);
    if (!entry) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(entry);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load entry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}