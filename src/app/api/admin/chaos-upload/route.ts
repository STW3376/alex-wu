import { NextResponse } from "next/server";
import { canPublishChaos } from "@/lib/chaos-access";
import { saveWorkFiles } from "@/lib/storage";

export const runtime = "nodejs";

const MAX_BYTES = 25 * 1024 * 1024;

// Admin only. Accepts a multipart "file", or JSON { url } to re-host an image
// that was dragged in from another site so it can't disappear later.
export async function POST(request: Request) {
  if (!(await canPublishChaos())) {
    return NextResponse.json({ error: "The studio desk is locked." }, { status: 401 });
  }

  try {
    let file: File | null = null;
    if (request.headers.get("content-type")?.includes("application/json")) {
      const { url } = (await request.json()) as { url?: string };
      if (!url || !/^https?:\/\//.test(url)) {
        return NextResponse.json({ error: "Bad url." }, { status: 400 });
      }
      const res = await fetch(url);
      const type = res.headers.get("content-type")?.split(";")[0] ?? "";
      if (!res.ok || !type.startsWith("image/")) {
        return NextResponse.json({ error: "Not an image." }, { status: 400 });
      }
      const buf = await res.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) {
        return NextResponse.json({ error: "Too big." }, { status: 400 });
      }
      file = new File([buf], `chaos.${type.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "img"}`, { type });
    } else {
      const form = await request.formData();
      const f = form.get("file");
      if (f instanceof File && f.type.startsWith("image/") && f.size <= MAX_BYTES) file = f;
    }
    if (!file) {
      return NextResponse.json({ error: "No image." }, { status: 400 });
    }
    const [src] = await saveWorkFiles([file]);
    return NextResponse.json({ src });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 500 },
    );
  }
}
