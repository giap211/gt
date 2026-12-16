"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { useMember } from "@/components/member-provider";
type Item = { id: string; title: string; cover: string; episodeCount: number; isAdult: boolean; sourceUrl: string };
export function HuangguoExperimentalSection() {
 const { user } = useMember(); const [items,setItems]=useState<Item[]>([]); const [loaded,setLoaded]=useState(false);
 useEffect(()=>{ if(!user){setItems([]);setLoaded(true);return;} let cancelled=false; setLoaded(false);
 fetch("/api/member/experimental",{cache:"no-store"}).then(async r=>r.ok?r.json():null).then(async settings=>{if(!settings?.huangguoEnabled)return null;const r=await fetch("/api/experimental/huangguo",{cache:"no-store"});if(!r.ok)return null;return r.json();}).then(data=>{if(!cancelled)setItems(Array.isArray(data?.items)?data.items:[]);}).catch(()=>{if(!cancelled)setItems([]);}).finally(()=>{if(!cancelled)setLoaded(true);});
 return ()=>{cancelled=true;}; },[user?.id]);
 if(!user||!loaded||!items.length)return null;
 return <section className="w-full py-4"><div className="mb-3 flex items-center justify-between px-5"><div><div className="flex items-center gap-2"><h2 className="text-[19px] font-bold tracking-tight text-white">Phim ngắn thử nghiệm</h2><span className="rounded-md border border-violet-400/25 bg-violet-400/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-violet-200">Beta</span></div><p className="mt-1 text-[10px] text-white/40">Nguồn HuangguoAI · Chỉ hiển thị với thành viên đã bật</p></div><a href="/tai-khoan" className="text-xs text-white/55 hover:text-white">Cài đặt</a></div><div className="flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{items.slice(0,20).map(item=><a key={item.id} href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="group w-[38vw] max-w-[170px] shrink-0"><div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-white/5"><Image src={item.cover} alt={item.title} fill unoptimized sizes="170px" className="object-cover transition-transform duration-300 group-hover:scale-105"/><span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-1 text-[10px] text-white">{item.episodeCount?item.episodeCount+" tập":"Phim ngắn"}</span>{item.isAdult&&<span className="absolute right-2 top-2 rounded bg-black/75 px-2 py-1 text-[9px] text-amber-200">18+</span>}</div><p className="mt-2 line-clamp-2 text-xs font-semibold text-white/90">{item.title}</p></a>)}</div></section>;
}
