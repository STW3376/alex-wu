import { NextResponse } from "next/server";
import { saveChaosItems } from "@/db/queries";
import { canPublishChaos } from "@/lib/chaos-access";

export const runtime = "nodejs";

const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);

// Admin only: replace the published chaos board.
export async function PUT(request: Request) {
  if (!(await canPublishChaos())) {
    return NextResponse.json({ error: "The studio desk is locked." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { items?: unknown } | null;
  if (!body || !Array.isArray(body.items) || body.items.length > 200) {
    return NextResponse.json({ error: "Bad canvas." }, { status: 400 });
  }

  const items = [];
  for (const raw of body.items) {
    const it = raw as Record<string, unknown>;
    if (
      typeof it?.src !== "string" ||
      !/^(https?:\/\/|\/uploads\/)/.test(it.src) ||
      !num(it.x) ||
      !num(it.y) ||
      !num(it.w)
    ) {
      return NextResponse.json({ error: "Bad canvas item." }, { status: 400 });
    }
    items.push({ src: it.src, x: it.x as number, y: it.y as number, w: it.w as number });
  }

  try {
    await saveChaosItems(items);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Save failed." },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
