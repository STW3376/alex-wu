import { NextResponse } from "next/server";
import { getChaosItems } from "@/db/queries";
import { canPublishChaos } from "@/lib/chaos-access";
import { blobConfigured } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public: the published chaos board. `admin` tells the page whether to show "publish".
export async function GET() {
  const [items, admin] = await Promise.all([getChaosItems(), canPublishChaos()]);
  return NextResponse.json({ items, admin, blobReady: admin && blobConfigured() });
}
