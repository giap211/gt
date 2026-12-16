import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WORKER_MEDIA_ENDPOINT =
  "https://huangguo-parser.13681235735.workers.dev/media";

const allowedHost = (hostname: string) =>
  hostname === "huangguoai.com" ||
  hostname.endsWith(".huangguoai.com") ||
  hostname === "huangguoai.io" ||
  hostname.endsWith(".huangguoai.io") ||
  hostname === "hfdqcn.cn" ||
  hostname.endsWith(".hfdqcn.cn") ||
  hostname === "mydramawave.com" ||
  hostname.endsWith(".mydramawave.com");

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return new NextResponse("Missing image URL", { status: 400 });
  }

  let imageUrl: URL;
  try {
    imageUrl = new URL(rawUrl);
  } catch {
    return new NextResponse("Invalid image URL", { status: 400 });
  }

  if (
    imageUrl.protocol !== "https:" ||
    imageUrl.username ||
    imageUrl.password ||
    !allowedHost(imageUrl.hostname)
  ) {
    return new NextResponse("Image host is not allowed", { status: 403 });
  }

  try {
    // Use the same media proxy as webxemphim. Huangguo's image hosts can
    // reject direct server-side hotlink requests even when the URL is valid.
    const workerUrl = new URL(WORKER_MEDIA_ENDPOINT);
    workerUrl.searchParams.set("url", imageUrl.toString());

    const upstream = await fetch(workerUrl, {
      cache: "no-store",
      headers: {
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!upstream.ok || !upstream.body) {
      console.error("[HuangguoImage] media worker failed", upstream.status);
      return new NextResponse("Image source unavailable", { status: 502 });
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return new NextResponse("Invalid image response", { status: 502 });
    }

    return new NextResponse(upstream.body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[HuangguoImage] proxy request failed", error);
    return new NextResponse("Unable to load image", { status: 502 });
  }
}
