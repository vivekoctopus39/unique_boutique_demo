import { NextResponse } from "next/server";
import { searchProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/** GET /api/products/search?q=silk — navbar search suggestions. */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 80);
  try {
    return NextResponse.json({ products: await searchProducts(q) });
  } catch {
    console.error("Product search failed");
    return NextResponse.json({ products: [] }, { status: 500 });
  }
}
