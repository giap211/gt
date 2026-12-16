"use client";
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Play, Film, CalendarDays, Layers3 } from "lucide-react";
import { ResilientMovieImage } from "@/components/resilient-movie-image";

type Movie = { id:string; title:string; cover:string; episodeCount:number; isAdult:boolean; description?:string; score?:number };
export default function HuangguoDetailPage({params}:{params:Promise<{id:string}>}) {
 const {id}=use(params); const [movie,setMovie]=useState<Movie|null>(null); const [error,setError]=useState(""); const [loading,setLoading]=useState(true);
 useEffect(()=>{let cancelled=false;fetch("/api/experimental/huangguo",{cache:"no-store"}).then(async r=>{const d=await r.json().catch(()=>null);if(!r.ok)throw new Error(d?.message||"Không tải được dữ liệu phim.");return d;}).then(d=>{if(!cancelled){const found=(Array.isArray(d?.items)?d.items:[]).find((x:Movie)=>String(x.id)===id);if(found)setMovie(found);else setError("Không tìm thấy phim hoặc tính năng thử nghiệm đã bị tắt.");}}).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:"Lỗi tải dữ liệu.");}).finally(()=>{if(!cancelled)setLoading(false);});return()=>{cancelled=true}},[id]);
 const count=Math.max(1,Math.min(1000,Number(movie?.episodeCount)||1)); const eps=useMemo(()=>Array.from({length:count},(_,i)=>i+1),[count]);
 if(loading)return <main className="min-h-screen bg-[#0f111a] text-white grid place-items-center">Đang tải thông tin phim...</main>;
 if(!movie)return <main className="min-h-screen bg-[#0f111a] text-white px-5 py-16"><p>{error||"Không tìm thấy phim."}</p><Link href="/" className="mt-5 inline-block text-violet-300">Về trang chủ</Link></main>;
 const poster=`/api/experimental/huangguo/image?url=${encodeURIComponent(movie.cover)}`;
 return <main className="movie-detail-page min-h-screen bg-[#0f111a] pb-28 text-white">
  <section className="relative min-h-[590px] overflow-hidden">
   <div className="absolute inset-0"><ResilientMovieImage sources={[poster,movie.cover]} fallbackSrc="/images/fallback-horizontal.svg" alt={movie.title} fill priority sizes="100vw" className="object-cover object-top opacity-55"/><div className="absolute inset-0 bg-gradient-to-t from-[#0f111a] via-[#0f111a]/65 to-black/20"/></div>
   <div className="relative z-10 mx-auto flex min-h-[590px] max-w-6xl flex-col justify-end px-4 pb-8 pt-20 sm:px-7">
    <Link href="/" className="absolute left-4 top-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-4 py-2 text-sm text-white/80 backdrop-blur-xl"><ArrowLeft size={17}/> Trang chủ</Link>
    <div className="grid items-end gap-6 sm:grid-cols-[190px_1fr]">
     <div className="relative mx-auto aspect-[2/3] w-36 overflow-hidden rounded-2xl border border-white/15 shadow-2xl sm:mx-0 sm:w-full"><ResilientMovieImage sources={[poster,movie.cover]} fallbackSrc="/images/fallback-vertical.svg" alt={movie.title} fill sizes="190px" className="object-cover"/></div>
     <div><div className="mb-3 flex flex-wrap gap-2"><span className="rounded-md bg-violet-500/20 px-2 py-1 text-xs font-bold text-violet-200">HUANGGUOAI · BETA</span>{movie.isAdult&&<span className="rounded-md bg-amber-500/20 px-2 py-1 text-xs font-bold text-amber-200">18+</span>}</div>
      <h1 className="text-2xl font-black leading-tight sm:text-4xl">{movie.title}</h1>
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-white/65"><span className="inline-flex items-center gap-1.5"><Film size={15}/>{count} tập</span><span className="inline-flex items-center gap-1.5"><Layers3 size={15}/>Phim ngắn</span><span className="inline-flex items-center gap-1.5"><CalendarDays size={15}/>Nguồn HuangguoAI</span></div>
      {movie.description&&<p className="mt-4 max-w-3xl text-sm leading-7 text-white/65">{movie.description}</p>}
      <a href="#episodes" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#171923]"><Play size={17} fill="currentColor"/> Chọn tập để xem</a>
     </div>
    </div>
   </div>
  </section>
  <section id="episodes" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-8 sm:px-7">
   <div className="mb-4 flex items-center justify-between"><div><h2 className="text-xl font-bold">Danh sách tập</h2><p className="mt-1 text-xs text-white/45">Chọn tập để mở trình phát toàn màn hình</p></div><span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/65">{count} tập</span></div>
   <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">{eps.map(n=><Link key={n} href={`/thu-nghiem/huangguo/${encodeURIComponent(id)}/xem?episode=${n}`} className="rounded-xl border border-white/10 bg-white/[0.045] px-2 py-3 text-center text-sm font-semibold text-white/80 transition hover:border-violet-400/60 hover:bg-violet-500/15">Tập {n}</Link>)}</div>
  </section>
 </main>;
}
