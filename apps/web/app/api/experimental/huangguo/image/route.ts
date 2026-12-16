import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MEDIA_WORKER_HOST = "huangguo-parser.13681235735.workers.dev";
const MEDIA_WORKER_PATH = "/media";
const MEDIA_WORKER = "https://" + MEDIA_WORKER_HOST + MEDIA_WORKER_PATH;
const ALLOWED_HOSTS = [
  "huangguoai.com",
  "huangguoai.io",
  "hfdqcn.cn",
  "mydramawave.com",
  "mydramawave.net",
  "mydramawave.cn",
];

function isAllowedHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return (
    host === MEDIA_WORKER_HOST ||
    ALLOWED_HOSTS.some((domain) => host === domain || host.endsWith("." + domain))
  );
}

function imageType(bytes: Uint8Array, header: string) {
  const type = (header.split(";")[0] ?? "").trim().toLowerCase();
  if (type.startsWith("image/")) return type;
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 6 && String.fromCharCode(...bytes.slice(0, 6)).startsWith("GIF8")) return "image/gif";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 8)) === "ftyp") return "image/avif";
  return "";
}

async function fetchImage(url: URL, useWorker: boolean) {
  const target = useWorker ? new URL(MEDIA_WORKER) : url;
  if (useWorker) target.searchParams.set("url", url.toString());
  return fetch(target, {
    cache: "no-store",
    headers: {
      Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      Referer: "https://huangguoai.com/",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
    },
    signal: AbortSignal.timeout(18000),
  });
}

export async function GET(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get("url") || "").trim();
  if (!raw) return new NextResponse("Missing image URL", { status: 400 });

  let imageUrl: URL;
  try {
    imageUrl = new URL(raw.startsWith("//") ? "https:" + raw : raw);
  } catch {
    return new NextResponse("Invalid image URL", { status: 400 });
  }

  if (
    !["https:", "http:"].includes(imageUrl.protocol) ||
    imageUrl.username ||
    imageUrl.password ||
    !isAllowedHost(imageUrl.hostname)
  ) {
    return new NextResponse("Image host is not allowed", { status: 403 });
  }
  imageUrl.protocol = "https:";

  // The listing API now returns the same shared-worker URL used by
  // webxemphim. Redirect existing local-proxy consumers straight to it,
  // rather than proxying the worker through itself.
  if (
    imageUrl.hostname === MEDIA_WORKER_HOST &&
    imageUrl.pathname === MEDIA_WORKER_PATH
  ) {
    return NextResponse.redirect(imageUrl, {
      status: 307,
      headers: {
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  }

  if (imageUrl.hostname === MEDIA_WORKER_HOST) {
    return new NextResponse("Invalid media worker URL", { status: 400 });
  }

  try {
    // Keep compatibility for old links that still contain the original CDN URL.
    for (const useWorker of [true, false]) {
      try {
        const upstream = await fetchImage(imageUrl, useWorker);
        if (!upstream.ok) continue;
        const bytes = new Uint8Array(await upstream.arrayBuffer());
        if (!bytes.length || bytes.length > 15 * 1024 * 1024) continue;
        const type = imageType(bytes, upstream.headers.get("content-type") || "");
        if (!type) continue;
        return new NextResponse(bytes, {
          headers: {
            "Content-Type": type,
            "Content-Length": String(bytes.byteLength),
            "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch (error) {
        console.warn("[HuangguoImage] image source attempt failed", {
          useWorker,
          error,
        });
      }
    }
    return new NextResponse("Image source unavailable", { status: 502 });
  } catch (error) {
    console.error("[HuangguoImage] proxy request failed", error);
    return new NextResponse("Unable to load image", { status: 502 });
  }
}
