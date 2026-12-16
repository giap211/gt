import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getMemberFromRequest } from "@/lib/member-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HUANGGUO_SITE = "https://huangguoai.io";
const HUANGGUO_WORKER = "https://huangguo-parser.13681235735.workers.dev";
const HUANGGUO_SIG_SECRET = "hg-dx150-2026-11-w7Qm4pLz";

export async function GET(request: NextRequest) {
  const member = await getMemberFromRequest(request);
  if (!member) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  if (!member.experimentalHuangguoEnabled || !member.experimentalHuangguoAdultConfirmed) {
    return NextResponse.json({ error: "Bạn chưa bật tính năng HuangguoAI." }, { status: 403 });
  }

  const videoId = (request.nextUrl.searchParams.get("id") || "").trim();
  const episode = Number(request.nextUrl.searchParams.get("episode"));
  if (!/^[A-Za-z0-9_-]{1,120}$/.test(videoId) || !Number.isInteger(episode) || episode < 1 || episode > 1000) {
    return NextResponse.json({ error: "Mã phim hoặc số tập không hợp lệ." }, { status: 400 });
  }

  const path = "/api/play?url=" + encodeURIComponent(HUANGGUO_SITE + "/video/" + videoId + "/") + "&ep=" + episode;
  const windowNumber = Math.floor(Date.now() / 1000 / 300);
  const signature = createHmac("sha256", HUANGGUO_SIG_SECRET)
    .update(windowNumber + "\n" + path)
    .digest("hex");

  try {
    const upstream = await fetch(HUANGGUO_WORKER + path, {
      headers: {
        Accept: "application/json, text/plain, */*",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
        Referer: HUANGGUO_SITE + "/",
        "X-HG-Ts": String(windowNumber * 300),
        "X-HG-Sig": signature,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const data = await upstream.json().catch(() => null);
    const videoUrl = typeof data?.url === "string" ? data.url : typeof data?.video_url === "string" ? data.video_url : "";
    if (!upstream.ok || !videoUrl) {
      return NextResponse.json({ error: data?.error || "Nguồn Huangguo chưa trả về link phát cho tập này." }, { status: 502 });
    }
    let parsed: URL;
    try { parsed = new URL(videoUrl); } catch { return NextResponse.json({ error: "Link video không hợp lệ." }, { status: 502 }); }
    if (parsed.protocol !== "https:") return NextResponse.json({ error: "Nguồn video không an toàn." }, { status: 502 });
    return NextResponse.json({ videoUrl, proxy: typeof data?.proxy === "string" ? data.proxy : "", episode }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[HuangguoPlayback] resolve failed", error);
    return NextResponse.json({ error: "Không thể phân giải video Huangguo lúc này." }, { status: 502 });
  }
}
