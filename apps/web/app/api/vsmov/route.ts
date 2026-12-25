import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "";
  // Không cho proxy tùy ý host hoặc đường dẫn.
  if (!/^\/(?:phim\/[a-z0-9-]+|tim-kiem\?[^#]*|danh-sach\/[a-z0-9-]+\?[^#]*)$/i.test(path)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }
  try {
    const upstream = await fetch("https://vsmov.com/api" + path, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(6500),
      next: { revalidate: 1800 },
    });
    if (!upstream.ok) return NextResponse.json({ error: "VSMOV unavailable" }, { status: 502 });
    const data = await upstream.json();
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=1800" } });
  } catch {
    return NextResponse.json({ error: "VSMOV unavailable" }, { status: 502 });
  }
}
