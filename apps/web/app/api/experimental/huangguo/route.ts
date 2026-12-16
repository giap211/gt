import { NextRequest, NextResponse } from "next/server";
import { getMemberFromRequest } from "@/lib/member-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
 const user = await getMemberFromRequest(request);
 if (!user) return NextResponse.json({ message: "Vui lòng đăng nhập." }, { status: 401 });
 if (!user.experimentalHuangguoEnabled || !user.experimentalHuangguoAdultConfirmed) return NextResponse.json({ message: "Tính năng thử nghiệm chưa được bật." }, { status: 403 });
 try {
  const upstream = await fetch("https://huangguoai.com/api/home/latest?page=1&size=20", { cache: "no-store", headers: { Accept: "application/json", Referer: "https://huangguoai.com/", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36" }, signal: AbortSignal.timeout(12000) });
  if (!upstream.ok) return NextResponse.json({ items: [], message: "Nguồn Huangguo hiện không phản hồi." }, { status: 502 });
  const payload = await upstream.json() as { status?: number; data?: { items?: Array<Record<string, unknown>> } };
  if (payload.status !== 1 || !Array.isArray(payload.data?.items)) return NextResponse.json({ items: [], message: "Dữ liệu Huangguo không đúng định dạng." }, { status: 502 });
  const items = payload.data.items.map((item) => {
   const id = String(item.id ?? item.video_id ?? item.playlet_id ?? "").trim(), title = String(item.title ?? item.name ?? "").trim(), rawCover = String(item.cover ?? item.cover_url ?? item.poster ?? item.poster_url ?? item.thumb ?? "").trim();
   let cover = ""; try { const parsed = new URL(rawCover, "https://huangguoai.com"); if (parsed.protocol === "https:") cover = parsed.toString(); } catch {}
   return { id, title, cover, description: String(item.description ?? item.desc ?? "").trim(), episodeCount: Number(item.episode_count ?? item.total_episodes ?? item.episodes_count ?? 0) || 0, score: Number(item.score ?? 0) || 0, isAdult: item.is_adult === true || item.is_adult === 1, sourceUrl: id ? `https://huangguoai.com/video/${encodeURIComponent(id)}/` : "" };
  }).filter((item) => item.id && item.title && item.cover && item.sourceUrl);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
 } catch (error) { console.error("[HuangguoExperimental] fetch failed", error); return NextResponse.json({ items: [], message: "Không thể tải danh sách Huangguo lúc này." }, { status: 502 }); }
}
