"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, LoaderCircle, Play } from "lucide-react";
import { VideoPlayer } from "@/components/video-player";

type HuangguoItem = {
  id: string;
  title: string;
  cover: string;
  episodeCount: number;
  isAdult: boolean;
};

export default function HuangguoWatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [movie, setMovie] = useState<HuangguoItem | null>(null);
  const [episode, setEpisode] = useState(1);
  const [videoUrl, setVideoUrl] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/experimental/huangguo", { cache: "no-store" })
      .then(async response => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.message || "Không thể tải phim Huangguo.");
        return data;
      })
      .then(data => {
        if (cancelled) return;
        const found = (Array.isArray(data?.items) ? data.items : []).find((item: HuangguoItem) => item.id === id);
        if (!found) setError("Không tìm thấy phim hoặc tính năng thử nghiệm đã bị tắt.");
        else setMovie(found);
      })
      .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Không thể tải dữ liệu phim."); })
      .finally(() => { if (!cancelled) setLoadingList(false); });
    return () => { cancelled = true; };
  }, [id]);

  const episodeCount = Math.max(1, Math.min(1000, Number(movie?.episodeCount) || 1));
  const episodes = useMemo(() => Array.from({ length: episodeCount }, (_, index) => index + 1), [episodeCount]);

  const playEpisode = async (number: number) => {
    setEpisode(number);
    setVideoUrl("");
    setError("");
    setLoadingVideo(true);
    try {
      const response = await fetch(`/api/experimental/huangguo/play?id=${encodeURIComponent(id)}&episode=${number}`, { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.videoUrl) throw new Error(data?.error || "Không lấy được link phát video.");
      setVideoUrl(data.videoUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể phát tập này.");
    } finally {
      setLoadingVideo(false);
    }
  };

  if (loadingList) return <main className="flex min-h-screen items-center justify-center bg-[#09090d] text-white"><LoaderCircle className="animate-spin" /></main>;

  return (
    <main className="min-h-screen bg-[#09090d] pb-28 text-white">
      <div className="mx-auto w-full max-w-5xl px-4 pt-5">
        <button onClick={() => router.back()} className="mb-5 inline-flex items-center gap-2 text-sm text-white/65"><ArrowLeft size={18} /> Quay lại</button>
        {movie ? <>
          <h1 className="mb-4 text-xl font-bold">{movie.title}</h1>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
            <div className="aspect-video w-full">
              {videoUrl ? <VideoPlayer key={videoUrl} url={videoUrl} poster={movie.cover ? `/api/experimental/huangguo/image?url=${encodeURIComponent(movie.cover)}` : undefined} title={`${movie.title} · Tập ${episode}`} onBack={() => router.back()} /> :
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#111116] px-5 text-center">
                  {loadingVideo ? <LoaderCircle className="animate-spin" size={32} /> : <Play size={34} className="text-violet-300" />}
                  <p className="text-sm text-white/65">{loadingVideo ? "Đang lấy link phát video..." : "Chọn tập để bắt đầu xem"}</p>
                </div>}
            </div>
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Danh sách tập</h2><span className="text-xs text-white/45">{episodeCount} tập</span></div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
              {episodes.map(number => <button key={number} onClick={() => void playEpisode(number)} disabled={loadingVideo} className={`rounded-lg border px-2 py-3 text-sm font-semibold transition ${episode === number ? "border-violet-400 bg-violet-500 text-white" : "border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10"} disabled:opacity-50`}>Tập {number}</button>)}
            </div>
          </div>
        </> : <p role="alert" className="rounded-xl bg-white/5 p-4 text-white/65">{error || "Không tìm thấy phim."}</p>}
      </div>
    </main>
  );
}
