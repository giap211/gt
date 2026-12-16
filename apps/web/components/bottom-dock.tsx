"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ResilientMovieImage } from "./resilient-movie-image";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Clapperboard,
  Search,
  UserCircle,
  X,
  Loader2,
  Bookmark,
  LogOut,
  Sun,
  Moon,
  History,
  Sparkles,
} from "lucide-react";
import { useMember } from "./member-provider";
import { searchMovies, type ListMovie } from "@/lib/ophim-client";
import { LiquidGlassDockSurface } from "./liquid-glass-dock-surface";

export function BottomDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, openAuth, openLibrary, logout } = useMember();

  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<"home" | "list" | "search">("home");
  const [mobileTheme, setMobileTheme] = useState<"dark" | "light">("dark");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ListMovie[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dockHidden, setDockHidden] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isHome = pathname === "/";
  const isList =
    pathname.startsWith("/bo-loc") ||
    pathname.startsWith("/danh-sach") ||
    pathname.startsWith("/the-loai") ||
    pathname.startsWith("/quoc-gia");
  const isWatchPage = pathname.startsWith("/xem-phim/");
  const isDetailPage = pathname.startsWith("/phim/");
  const dockHomeActive = isHome || (isDetailPage && activeSection === "home");
  const dockListActive = isList || (isDetailPage && activeSection === "list");
  const dockSearchActive = pathname.startsWith("/tim-kiem") || (isDetailPage && activeSection === "search");

  useEffect(() => {
    setSearchOpen(false);
    setAccountOpen(false);
    setDockHidden(false);
  }, [pathname]);

  useEffect(() => {
    let lastY = window.scrollY || 0;
    let ticking = false;
    const updateDockVisibility = () => {
      const currentY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
      const delta = currentY - lastY;
      if (currentY < 40) setDockHidden(false);
      else if (Math.abs(delta) >= 8) setDockHidden(delta > 0);
      lastY = currentY;
      ticking = false;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateDockVisibility);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Keep the last main dock section selected while visiting a movie detail page.
  useEffect(() => {
    const routeSection = pathname === "/"
      ? "home"
      : pathname.startsWith("/bo-loc") || pathname.startsWith("/danh-sach") || pathname.startsWith("/the-loai") || pathname.startsWith("/quoc-gia")
        ? "list"
        : pathname.startsWith("/tim-kiem")
          ? "search"
          : null;

    // A real route always wins over the remembered dock tab. In particular,
    // opening the site root must never briefly restore a stale "list" tab.
    if (routeSection) {
      setActiveSection(routeSection);
      window.sessionStorage.setItem("gt:last-dock-section", routeSection);
      return;
    }

    // Only preserve the previous section while viewing a movie detail page.
    if (pathname.startsWith("/phim/")) {
      const saved = window.sessionStorage.getItem("gt:last-dock-section");
      if (saved === "home" || saved === "list" || saved === "search") {
        setActiveSection(saved);
      } else {
        setActiveSection("home");
      }
    }
  }, [pathname]);

  useEffect(() => {
    const openSearchFromOutside = () => {
      setAccountOpen(false);
      setSearchOpen(true);
    };
    window.addEventListener("gt:open-search", openSearchFromOutside);
    return () => window.removeEventListener("gt:open-search", openSearchFromOutside);
  }, []);

  useEffect(() => {
    ["/", "/danh-sach/phim-bo", "/danh-sach/phim-le"].forEach((href) => {
      router.prefetch(href);
    });
  }, [router]);

  useEffect(() => {
    const saved = window.localStorage.getItem("gt-mobile-theme");
    const theme = saved === "light" ? "light" : "dark";
    setMobileTheme(theme);
    document.documentElement.dataset.mobileTheme = theme;
  }, []);

  const toggleMobileTheme = () => {
    const next = mobileTheme === "dark" ? "light" : "dark";
    setMobileTheme(next);
    document.documentElement.dataset.mobileTheme = next;
    window.localStorage.setItem("gt-mobile-theme", next);
  };

  useEffect(() => {
    if (!searchOpen) return;

    // iOS Safari can still move the document when an input receives focus,
    // even with body overflow hidden. Freeze the page at its current scroll
    // position while the search sheet is open, then restore it on close.
    const body = document.body;
    const scrollY = window.scrollY;
    const previousStyles = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflow: body.style.overflow,
    };

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 80);

    return () => {
      window.clearTimeout(focusTimer);
      body.style.position = previousStyles.position;
      body.style.top = previousStyles.top;
      body.style.width = previousStyles.width;
      body.style.overflow = previousStyles.overflow;
      window.scrollTo({ top: scrollY, left: 0, behavior: "instant" });
    };
  }, [searchOpen]);

  useEffect(() => {
    const q = query.trim();
    if (!q || q.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchMovies(q, 1, 5);
        setResults(res?.items?.slice(0, 5) || []);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const closeDockPanels = () => {
    setSearchOpen(false);
    setAccountOpen(false);
  };
  const handleDockNavigation = (
    event: React.MouseEvent<HTMLAnchorElement>,
    active: boolean,
    section: "home" | "list",
  ) => {
    setActiveSection(section);
    window.sessionStorage.setItem("gt:last-dock-section", section);
    closeDockPanels();
    if (active) {
      event.preventDefault();
      scrollToTop();
    }
  };
  const handleSearch = () => {
    setAccountOpen(false);
    setActiveSection("search");
    window.sessionStorage.setItem("gt:last-dock-section", "search");
    setSearchOpen((open) => !open);
  };
  const handleAccount = () => {
    setSearchOpen(false);
    setAccountOpen((open) => !open);
  };
  const submitSearch = () => {
    const q = query.trim();
    if (!q) return;
    setSearchOpen(false);
    setActiveSection("search");
    window.sessionStorage.setItem("gt:last-dock-section", "search");
    router.push(`/tim-kiem?keyword=${encodeURIComponent(q)}`);
  };

  if (isWatchPage) return null;

  return (
    <>
      {searchOpen && (
        <div className="mobile-search-overlay lg:hidden fixed inset-0 z-[70] bg-[#0a0b10] flex flex-col pb-[calc(env(safe-area-inset-bottom)+88px)]">
          <div className="flex items-center gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-2 border-b border-white/10">
            <button type="button" onClick={() => setSearchOpen(false)} className="w-10 h-10 flex items-center justify-center text-white/70" aria-label="Đóng">
              <X size={22} />
            </button>
            <form className="flex-1 relative" onSubmit={(e) => { e.preventDefault(); submitSearch(); }}>
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm phim, diễn viên..."
                className="w-full h-11 rounded-xl bg-white/[0.06] border border-white/10 pl-10 pr-10 text-base text-white placeholder:text-white/35 outline-none focus:border-white/15"
              />
              {query && (
                <button type="button" onClick={() => { setQuery(""); setResults([]); inputRef.current?.focus({ preventScroll: true }); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40">
                  <X size={16} />
                </button>
              )}
            </form>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-2">
            {isSearching && (
              <div className="flex items-center justify-center gap-2 py-10 text-white/40 text-sm">
                <Loader2 size={16} className="animate-spin text-white/70" />
                Đang tìm...
              </div>
            )}
            {!isSearching && query.trim().length >= 2 && results.length === 0 && (
              <div className="py-12 text-center text-sm text-white/40">Không tìm thấy kết quả</div>
            )}
            {!isSearching && results.length > 0 && (
              <div className="space-y-1">
                {results.slice(0, 4).map((item) => (
                  <Link key={item._id} href={`/phim/${item.slug}`} onClick={() => setSearchOpen(false)} className="flex items-center gap-3 p-2.5 rounded-xl active:bg-white/[0.06]">
                    <div className="relative w-11 h-14 rounded-lg overflow-hidden bg-white/5 shrink-0 border border-white/10">
                      <ResilientMovieImage sources={[item.poster_url, item.thumb_url]} fallbackSrc="/images/fallback-vertical.svg" alt={item.name} fill sizes="44px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-white line-clamp-1">{item.name}</p>
                      <p className="text-[12px] text-white/45 line-clamp-1 mt-0.5">{item.origin_name}</p>
                      <p className="text-[11px] text-white/70 mt-1">{item.year || "—"} · HD</p>
                    </div>
                  </Link>
                ))}
                {results.length > 4 && (
                  <Link
                    href={`/tim-kiem?keyword=${encodeURIComponent(query.trim())}`}
                    onClick={() => setSearchOpen(false)}
                    className="mt-2 flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3 text-sm font-semibold text-white/80 active:bg-white/10"
                  >
                    Xem toàn bộ kết quả
                  </Link>
                )}
              </div>
            )}
            {!isSearching && query.trim().length < 2 && (
              <div className="py-12 text-center text-sm text-white/35">Nhập ít nhất 2 ký tự để tìm kiếm</div>
            )}
          </div>
        </div>
      )}

      {accountOpen && (
        <div className="mobile-account-sheet lg:hidden fixed inset-0 z-[70] bg-[#0a0b10]/95 backdrop-blur-md flex flex-col pb-[calc(env(safe-area-inset-bottom)+88px)]">
          <div className="flex items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 border-b border-white/10">
            <h2 className="text-base font-bold text-white">Cá nhân</h2>
            <button type="button" onClick={() => setAccountOpen(false)} className="w-9 h-9 flex items-center justify-center text-white/60" aria-label="Đóng">
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {user ? (
              <>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-sm font-semibold text-white">{user.name || user.email}</p>
                  <p className="text-xs text-white/45 mt-0.5">{user.email}</p>
                </div>
                <button type="button" onClick={() => { setAccountOpen(false); openLibrary("history"); }} className="w-full flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm text-white/85">
                  <History size={18} className="text-white/70" /> Lịch sử xem
                </button>
                <button type="button" onClick={() => { setAccountOpen(false); openLibrary("favorites"); }} className="w-full flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm text-white/85">
                  <Bookmark size={18} className="text-white/70" /> Đã lưu
                </button>
                <Link href="/tai-khoan" onClick={() => setAccountOpen(false)} className="w-full flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm text-white/85">
                  <Sparkles size={18} className="text-white/70" /> Chức năng thử nghiệm
                </Link>
                <button type="button" onClick={toggleMobileTheme} className="w-full flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm text-white/85">
                  {mobileTheme === "dark" ? <Sun size={18} className="text-white/70" /> : <Moon size={18} className="text-white/70" />}
                  {mobileTheme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
                </button>
                <button type="button" onClick={() => { logout(); setAccountOpen(false); }} className="w-full flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-left text-sm text-red-300">
                  <LogOut size={18} /> Đăng xuất
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => { setAccountOpen(false); openAuth("login"); }} className="w-full rounded-xl bg-white/10 py-3 text-center text-sm font-bold text-white">
                  Đăng nhập
                </button>
                <button type="button" onClick={() => { setAccountOpen(false); openAuth("register"); }} className="w-full rounded-xl border border-white/15 py-3 text-center text-sm font-semibold text-white/80">
                  Đăng ký
                </button>
                <button type="button" onClick={toggleMobileTheme} className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm text-white/70">
                  {mobileTheme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                  {mobileTheme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div className={`gt-dock lg:hidden fixed bottom-4 left-0 right-0 z-[80] pointer-events-none pb-[env(safe-area-inset-bottom)] ${dockHidden && !searchOpen && !accountOpen ? "is-scroll-hidden" : "is-scroll-visible"}`}>
        <div className="mx-auto max-w-md px-4 pb-3 pt-1">
          <nav className="gt-dock-nav pointer-events-auto" aria-label="Điều hướng chính">
            <LiquidGlassDockSurface />
            <Link
              href="/"
              onClick={(e) => handleDockNavigation(e, isHome, "home")}
              className={`gt-dock-item ${dockHomeActive && !searchOpen && !accountOpen ? "is-active" : ""}`}
              aria-current={dockHomeActive && !searchOpen && !accountOpen ? "page" : undefined}
            >
              <Home size={22} strokeWidth={isHome && !searchOpen && !accountOpen ? 2.4 : 1.8} />
              <span>Trang chủ</span>
            </Link>
            <Link
              href="/bo-loc"
              onClick={(e) => handleDockNavigation(e, isList, "list")}
              className={`gt-dock-item ${dockListActive && !searchOpen && !accountOpen ? "is-active" : ""}`}
              aria-current={dockListActive && !searchOpen && !accountOpen ? "page" : undefined}
            >
              <Clapperboard size={22} strokeWidth={isList && !searchOpen && !accountOpen ? 2.4 : 1.8} />
              <span>Danh sách</span>
            </Link>
            <button
              type="button"
              onClick={handleSearch}
              className={`gt-dock-item ${searchOpen || (dockSearchActive && !accountOpen) ? "is-active" : ""}`}
              aria-label="Tìm kiếm"
              aria-pressed={searchOpen}
            >
              <Search size={22} strokeWidth={searchOpen ? 2.4 : 1.8} />
              <span>Tìm kiếm</span>
            </button>
            <button
              type="button"
              onClick={handleAccount}
              className={`gt-dock-item ${accountOpen ? "is-active" : ""}`}
              aria-label="Cá nhân"
              aria-pressed={accountOpen}
            >
              <UserCircle size={22} strokeWidth={accountOpen || user ? 2.3 : 1.8} />
              <span>Cá nhân</span>
            </button>
          </nav>
        </div>
      </div>

      <style jsx global>{`
        .gt-dock { left: 0 !important; right: 0 !important; width: 100% !important; box-sizing: border-box; padding-bottom: env(safe-area-inset-bottom); transition: bottom .38s cubic-bezier(.22,.75,.25,1); }
        /* Animate the fixed offset, not transform/opacity on an ancestor of backdrop-filter.
           This avoids iOS Safari flattening the live glass into a plain translucent layer. */
        .gt-dock.is-scroll-hidden { bottom: calc(-100px - env(safe-area-inset-bottom)) !important; pointer-events: none !important; }
        .gt-dock.is-scroll-visible { bottom: 1rem !important; pointer-events: auto; }
        @media (prefers-reduced-motion: reduce) { .gt-dock { transition: none !important; } }
        .gt-dock > div { position: relative; left: auto; right: auto; width: min(calc(100% - 32px), 380px) !important; max-width: 380px; margin-left: auto !important; margin-right: auto !important; padding: 0; box-sizing: border-box; }
        .gt-dock-nav {
          position: relative; isolation: isolate; display: flex; align-items: center; justify-content: space-between;
          gap: 4px; width: 100%; height: 72px; padding: 7px 9px; overflow: hidden; border-radius: 9999px;
          /* Give the dock a dependable, readable surface instead of relying on blur alone. */
          background: rgba(255,255,255,.075); border: 1px solid rgba(255,255,255,.2);
          box-shadow: 0 10px 34px rgba(0,0,0,.34), inset 0 1px 0 rgba(255,255,255,.12);
          -webkit-backdrop-filter: blur(24px) saturate(165%);
          backdrop-filter: blur(24px) saturate(165%);
          -webkit-tap-highlight-color: transparent;
        }
        .gt-liquid-glass-blur { position:absolute; inset:0; z-index:0; border-radius:inherit; pointer-events:none; background:rgba(255,255,255,.055); -webkit-backdrop-filter:blur(16px) saturate(145%); backdrop-filter:blur(16px) saturate(145%); }
        .gt-liquid-glass-rim { display:none !important; }
        .gt-liquid-glass-bubble {
          position:absolute; top:7px; bottom:7px; left:0; width:0; z-index:2; pointer-events:none; border-radius:9999px;
          background:rgba(255,255,255,.15); border:1px solid rgba(255,255,255,.24);
          
          transition:left .48s cubic-bezier(.34,1.2,.64,1), width .48s cubic-bezier(.34,1.2,.64,1);
        }
        .gt-dock-item {
          position:relative; z-index:3; isolation:isolate; flex:1; display:flex; flex-direction:column;
          align-items:center; justify-content:center; gap:3px; min-width:0; height:58px; padding:5px 3px;
          border:0; border-radius:9999px; background:transparent; color:rgba(255,255,255,.72);
          font-size:10.5px; font-weight:500; letter-spacing:-.01em; text-decoration:none; cursor:pointer;
          -webkit-tap-highlight-color:transparent; transition:color .22s ease, transform .3s cubic-bezier(.34,1.4,.64,1);
        }
        .gt-dock-item > svg { width:23px; height:23px; stroke-width:1.8; }
        .gt-dock-item.is-active { color:#fff; transform:translateY(-1px); }
        .gt-dock-item:active { transform:scale(1.09); }
        html[data-mobile-theme="light"] .gt-dock-nav {
          background:rgba(255,255,255,.58); border-color:rgba(255,255,255,.72);
          box-shadow:0 10px 32px rgba(47,35,75,.16), inset 0 1px 0 rgba(255,255,255,.88);
          -webkit-backdrop-filter:blur(24px) saturate(165%); backdrop-filter:blur(24px) saturate(165%);
        }
        html[data-mobile-theme="light"] .gt-liquid-glass-blur { background:rgba(255,255,255,.10); }
        html[data-mobile-theme="light"] .gt-liquid-glass-bubble { background:rgba(104,78,150,.12); border-color:rgba(104,78,150,.2); }
        html[data-mobile-theme="light"] .gt-dock-item { color:rgba(48,39,67,.72); }
        html[data-mobile-theme="light"] .gt-dock-item.is-active { color:#4b3b70; }
        @media (prefers-reduced-motion:reduce) { .gt-dock-item,.gt-liquid-glass-bubble { transition:none; } }
        @media (min-width:1024px) { .gt-dock { display:none !important; } }
      `}</style>
    </>
  );
}
