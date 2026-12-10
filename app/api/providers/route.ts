import { listConfiguredProviders } from "@/lib/providers";
import { getConfiguredSearchProvider } from "@/lib/search";
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    providers: listConfiguredProviders(),
    searchProvider: getConfiguredSearchProvider(),
  });
}