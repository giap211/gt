export interface Pagination {
  totalItems: number;
  totalItemsPerPage: number;
  currentPage: number;
  totalPages: number;
}

export interface ListMovie {
  _id: string;
  name: string;
  slug: string;
  origin_name: string;
  thumb_url: string;
  poster_url: string;
  year: number;
  quality?: string;
  lang?: string;
  episode_current?: string;
  time?: string;
  content?: string;
  view: number;
  rating?: number | string;
  isHot?: boolean;
  category?: Category[];
  country?: Country[];
  tmdb?: {
    id?: number | string;
    type?: "movie" | "tv" | string;
  };
}

export interface DetailMovie extends ListMovie {
  /** Tên gốc bổ sung nếu API trả về trường original_name. */
  original_name?: string;
  content: string;
  type: "series" | "single" | "hoathinh" | "tvshows";
  status: "completed" | "ongoing" | "trailer";
  is_copyright: boolean;
  sub_docquyen: boolean;
  chieurap: boolean;
  trailer_url: string;
  time: string;
  episode_current: string;
  episode_total: string;
  quality: string;
  lang: string;
  notify: string;
  showtimes: string;
  view: number;
  actor: string[];
  director: string[];
  category: Category[];
  country: Country[];
  tmdb?: {
    id?: number | string;
    type?: "movie" | "tv" | string;
    vote_average?: number | string;
  };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Country {
  id: string;
  name: string;
  slug: string;
}

export interface Episode {
  server_name: string;
  server_data: ServerData[];
}

export interface ServerData {
  name: string;
  slug: string;
  filename: string;
  link_embed: string;
  link_m3u8: string;
}

export interface LatestMoviesResponse {
  status: boolean;
  items: ListMovie[];
  pathImage: string;
  pagination: Pagination;
}

export interface MovieDetailResponse {
  status: boolean;
  msg: string;
  movie: DetailMovie;
  episodes: Episode[];
}

const PRIMARY_API_BASE = "https://phimapi.com";
const BACKUP_API_BASE = "https://ophim.cc";
const DEFAULT_CDN_IMAGE = "https://phimimg.com";

type ApiMovieItem = Partial<Omit<ListMovie, "year" | "view">> & {
  _id?: string;
  id?: string;
  name?: string;
  slug?: string;
  origin_name?: string;
  poster_url?: string;
  thumb_url?: string;
  year?: number | string;
  view?: number;
  quality?: string;
  lang?: string;
  episode_current?: string;
  time?: string;
  tmdb?: {
    id?: number | string;
    type?: "movie" | "tv" | string;
    vote_average?: number | string;
  };
  imdb?: {
    vote_average?: number | string;
  };
  category?: Category[];
  country?: Country[];
};

interface OPhimListApiResponse {
  status?: boolean | string;
  msg?: string;
  message?: string;
  items?: ApiMovieItem[];
  pathImage?: string;
  pagination?: Pagination;
}

interface V1ListApiResponse {
  status?: boolean | string;
  msg?: string;
  message?: string;
  data?: {
    APP_DOMAIN_CDN_IMAGE?: string;
    items?: ApiMovieItem[];
    params?: {
      cdnData?: string;
      pagination?: Pagination;
    };
  };
}

const emptyPagination = (): Pagination => ({
  totalItems: 0,
  totalItemsPerPage: 24,
  currentPage: 1,
  totalPages: 1,
});

const failedListResponse = (): LatestMoviesResponse => ({
  status: false,
  items: [],
  pathImage: DEFAULT_CDN_IMAGE,
  pagination: emptyPagination(),
});

export const formatImageUrl = (
  rawUrl?: string,
  cdnBase: string = DEFAULT_CDN_IMAGE,
): string => {
  if (!rawUrl || typeof rawUrl !== "string" || rawUrl.trim() === "") {
    return "";
  }

  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const rawBase = (cdnBase || DEFAULT_CDN_IMAGE).trim();
  const base = (rawBase.startsWith("//") ? `https:${rawBase}` : rawBase)
    .replace(/\/+$/, "");
  const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
};

const normalizeSlug = (input: string): string => {
  const map: Record<string, string> = {
    "tình cảm": "tinh-cam",
    "hành động": "hanh-dong",
    "cổ trang": "co-trang",
    "hài hước": "hai-huoc",
    "kinh dị": "kinh-di",
    "tâm lý": "tam-ly",
    "hình sự": "hinh-su",
    "chiến tranh": "chien-tranh",
    "thể thao": "the-thao",
    "võ thuật": "vo-thuat",
    "viễn tưởng": "vien-tuong",
    "phiêu lưu": "phieu-luu",
    "khoa học": "khoa-hoc",
    "âm nhạc": "am-nhac",
    "thần thoại": "than-thoai",
    "tài liệu": "tai-lieu",
    "gia đình": "gia-dinh",
    "chính kịch": "chinh-kich",
    "bí ẩn": "bi-an",
    "học đường": "hoc-duong",
    "kinh điển": "kinh-dien",
    "hoạt hình": "hoat-hinh",
    "chiếu rạp": "chieu-rap",
  };

  const lower = input.toLowerCase().trim();
  return map[lower] || lower;
};

const cleanAndFilterMovies = (
  items: ApiMovieItem[],
  cdnBase: string = DEFAULT_CDN_IMAGE,
  isHomeFeed: boolean = false,
): ListMovie[] => {
  if (!Array.isArray(items)) return [];

  const seenId = new Set<string>();
  const cleanItems: ListMovie[] = [];

  for (const item of items) {
    const id = item._id || item.id || item.slug;
    const slug = item.slug;
    const name = item.name;

    if (!name || !slug || !id) continue;
    if (seenId.has(id) || seenId.has(slug)) continue;

    const itemYear =
      parseInt(`${item.year || ""}`, 10) || new Date().getFullYear();

    const rawPoster = item.poster_url || item.thumb_url || "";
    const rawThumb = item.thumb_url || item.poster_url || "";


    seenId.add(id);
    seenId.add(slug);

    const verticalPoster = formatImageUrl(rawPoster, cdnBase);
    const horizontalBackdrop = formatImageUrl(rawThumb, cdnBase);

    const ratingVal =
      item.tmdb?.vote_average ||
      item.imdb?.vote_average ||
      (Math.random() * 1.5 + 8.0).toFixed(1);

    cleanItems.push({
      _id: id,
      name,
      slug,
      origin_name: item.origin_name || name,
      poster_url: verticalPoster,
      thumb_url: horizontalBackdrop,
      year: itemYear,
      view: item.view || Math.floor(Math.random() * 60000) + 15000,
      rating: ratingVal,
      quality: item.quality || "HD",
      lang: item.lang || "Vietsub",
      episode_current: item.episode_current || "Full",
      time: item.time,
      category: item.category,
      country: item.country,
      tmdb: item.tmdb?.id
        ? { id: item.tmdb.id, type: item.tmdb.type }
        : undefined,
      isHot: isHomeFeed || Boolean(item.tmdb || item.imdb),
    });
  }

  return cleanItems;
};


/** VSMOV chỉ là nguồn dự phòng; browser gọi proxy cùng origin. */
async function fetchVsmov<T>(path: string): Promise<T | null> {
  try {
    const endpoint = "/api/vsmov?path=" + encodeURIComponent(path);
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const raw = await response.json();
    if (!raw || raw.status === false || raw.status === "error") return null;
    if (path.startsWith("/v1/api/")) {
      const body = raw.data || raw;
      if (!Array.isArray(body.items)) return null;
      return { ...raw, data: body } as T;
    }
    if (path.startsWith("/phim/")) {
      const body = raw.data || raw;
      const movie = raw.movie || body.movie || (body.slug ? body : null);
      if (!movie?.name || !movie?.slug) return null;
      const groups = [raw.episodes, body.episodes, movie.episodes].find(Array.isArray) || [];
      const episodes = groups.map((group: any) => ({
        server_name: String(group.server_name || group.name || "Vietsub"),
        server_data: (group.server_data || group.items || []).map((ep: any) => ({
          name: String(ep.name || ep.slug || ""),
          slug: String(ep.slug || ep.name || ""),
          filename: String(ep.filename || ep.name || ""),
          link_embed: String(ep.link_embed || ep.embed || ""),
          link_m3u8: String(ep.link_m3u8 || ep.m3u8 || ""),
        })).filter((ep: any) => ep.link_embed || ep.link_m3u8),
      })).filter((group: any) => group.server_data.length > 0);
      return { ...raw, movie, episodes } as T;
    }
    if (!Array.isArray(raw.items) && !Array.isArray(raw.data?.items)) return null;
    return raw as T;
  } catch { return null; }
}
const validApiPayload = (value: unknown): boolean => {
  const v = value as any;
  return Boolean(v && v.status !== false && v.status !== "error" &&
    (Array.isArray(v.items) || Array.isArray(v.data?.items) || (v.movie?.name && v.movie?.slug)));
};

async function fetchWithFallback<T>(path: string): Promise<T | null> {
  const urls = [`${PRIMARY_API_BASE}${path}`, `${BACKUP_API_BASE}${path}`];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        next: { revalidate: 1800 },
        headers: {
          Accept: "application/json",
          "User-Agent": "PhimLau/1.0",
        },
      });

      if (res.ok) {
        const payload = await res.json();
        if (validApiPayload(payload)) return payload as T;
      }
    } catch {
      // try backup
    }
  }

  const vsmovPath = path.replace(/^\/v1\/api\//, "/");
  return fetchVsmov<T>(vsmovPath);
}

export const getLatestMovies = async (
  page: number = 1,
): Promise<LatestMoviesResponse> => {
  try {
    const data = await fetchWithFallback<OPhimListApiResponse>(
      `/danh-sach/phim-moi-cap-nhat?page=${page}`,
    );

    if (!data) return failedListResponse();

    const items = data.items || [];
    const cdn = data.pathImage || DEFAULT_CDN_IMAGE;

    return {
      status: true,
      items: cleanAndFilterMovies(items, cdn, true),
      pathImage: cdn,
      pagination: data.pagination || emptyPagination(),
    };
  } catch (error) {
    console.error("Error fetching latest movies:", error);
    return failedListResponse();
  }
};

export const getMoviesByType = async (
  type: string,
  page: number = 1,
  isHome: boolean = false,
): Promise<LatestMoviesResponse> => {
  try {
    const normalizedType = normalizeSlug(type);
    const resolvedType =
      normalizedType === "chieu-rap" ? "phim-le" : normalizedType;

    const data = await fetchWithFallback<V1ListApiResponse>(
      `/v1/api/danh-sach/${resolvedType}?page=${page}`,
    );

    if (!data || !data.data) return failedListResponse();

    const items = data.data.items || [];
    const cdn =
      data.data.APP_DOMAIN_CDN_IMAGE ||
      data.data.params?.cdnData ||
      DEFAULT_CDN_IMAGE;

    return {
      status: true,
      items: cleanAndFilterMovies(items, cdn, isHome),
      pathImage: cdn,
      pagination: data.data.params?.pagination || emptyPagination(),
    };
  } catch (error) {
    console.error(`Error fetching type [${type}]:`, error);
    return failedListResponse();
  }
};

/** Lấy danh sách phim thuyết minh mới cập nhật từ bộ lọc ngôn ngữ PhimAPI. */
export const getMoviesByLanguage = async (
  language: "vietsub" | "thuyet-minh" | "long-tieng",
  page: number = 1,
): Promise<LatestMoviesResponse> => {
  try {
    const response = await fetch(
      `${PRIMARY_API_BASE}/v1/api/danh-sach?page=${page}&sort_field=modified.time&sort_type=desc&sort_lang=${language}`,
      {
        next: { revalidate: 1800 },
        headers: { Accept: "application/json", "User-Agent": "PhimLau/1.0" },
      },
    );
    if (!response.ok) return failedListResponse();

    const data = (await response.json()) as V1ListApiResponse;
    if (!data.data) return failedListResponse();

    const cdn =
      data.data.APP_DOMAIN_CDN_IMAGE ||
      data.data.params?.cdnData ||
      DEFAULT_CDN_IMAGE;

    return {
      status: true,
      items: cleanAndFilterMovies(data.data.items || [], cdn),
      pathImage: cdn,
      pagination: data.data.params?.pagination || emptyPagination(),
    };
  } catch (error) {
    console.error(`Error fetching movies by language [${language}]:`, error);
    return failedListResponse();
  }
};

const normalizeCountryIdentifier = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const belongsToCountry = (movie: ListMovie, requestedCountry: string): boolean => {
  if (!Array.isArray(movie.country) || movie.country.length === 0) return false;

  const expected = normalizeCountryIdentifier(requestedCountry);
  return movie.country.some((country) => {
    const slug = country.slug ? normalizeCountryIdentifier(country.slug) : "";
    const name = country.name ? normalizeCountryIdentifier(country.name) : "";
    return slug === expected || name === expected;
  });
};

const COUNTRY_ISO_CODES: Record<string, string> = {
  "han-quoc": "KR", "nhat-ban": "JP", "trung-quoc": "CN",
  "au-my": "US", "thai-lan": "TH", "hong-kong": "HK",
  "viet-nam": "VN", "dai-loan": "TW", "an-do": "IN",
  "anh": "GB", "phap": "FR", "canada": "CA", "duc": "DE",
  "tay-ban-nha": "ES", "tho-nhi-ky": "TR", "ha-lan": "NL",
  "indonesia": "ID", "nga": "RU", "mexico": "MX", "ba-lan": "PL",
  "uc": "AU", "thuy-dien": "SE", "malaysia": "MY", "brazil": "BR",
  "philippines": "PH", "bo-dao-nha": "PT", "y": "IT", "dan-mach": "DK",
  "uae": "AE", "na-uy": "NO", "thuy-si": "CH", "nam-phi": "ZA",
  "ukraine": "UA", "a-rap-xe-ut": "SA", "new-zealand": "NZ",
  "ireland": "IE", "singapore": "SG", "belgium": "BE",
  "argentina": "AR", "colombia": "CO", "chile": "CL",
  "israel": "IL", "iran": "IR", "pakistan": "PK",
};

type TmdbCountryDetails = {
  origin_country?: string[];
  production_countries?: Array<{ iso_3166_1?: string }>;
};

async function matchesTmdbCountry(
  movie: ListMovie,
  requestedCountry: string,
): Promise<boolean | null> {
  const tmdbId = String(movie.tmdb?.id ?? "").trim();
  const tmdbType = movie.tmdb?.type === "tv" ? "tv" : movie.tmdb?.type === "movie" ? "movie" : "";
  const expectedIso = COUNTRY_ISO_CODES[requestedCountry];

  if (!tmdbId || !/^\d+$/.test(tmdbId) || !tmdbType || !expectedIso) {
    return null;
  }

  const accessToken = process.env.TMDB_API_READ_ACCESS_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (!accessToken && !apiKey) return null;

  const url = new URL(`https://api.themoviedb.org/3/${tmdbType}/${tmdbId}`);
  url.searchParams.set("language", "en-US");
  if (!accessToken && apiKey) url.searchParams.set("api_key", apiKey);

  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      next: { revalidate: 86400 },
    });
    if (!response.ok) return null;

    const details = (await response.json()) as TmdbCountryDetails;
    const countryCodes = tmdbType === "tv"
      ? details.origin_country || []
      : (details.production_countries || [])
          .map((country) => country.iso_3166_1 || "")
          .filter(Boolean);

    return countryCodes.length > 0 ? countryCodes.includes(expectedIso) : null;
  } catch {
    return null;
  }
};

async function filterMoviesByVerifiedCountry(
  movies: ListMovie[],
  requestedCountry: string,
): Promise<ListMovie[]> {
  const expectedIso = COUNTRY_ISO_CODES[requestedCountry];
  if (!expectedIso) return movies.filter((movie) => belongsToCountry(movie, requestedCountry));

  // Verify TMDB-tagged entries in small batches to avoid flooding the API.
  const output: ListMovie[] = [];
  for (let index = 0; index < movies.length; index += 8) {
    const batch = movies.slice(index, index + 8);
    const verified = await Promise.all(
      batch.map(async (movie) => ({
        movie,
        tmdbMatch: await matchesTmdbCountry(movie, requestedCountry),
      })),
    );

    for (const entry of verified) {
      if (entry.tmdbMatch === false) continue;
      if (entry.tmdbMatch === true || belongsToCountry(entry.movie, requestedCountry)) {
        output.push(entry.movie);
      }
    }
  }
  return output;
}

/** Lấy Anime Nhật Bản: kết hợp danh sách hoạt hình với xác minh quốc gia từ metadata PhimAPI/TMDB. */
export const getAnimeMoviesByCountry = async (
  country: string = "nhat-ban",
  page: number = 1,
  isHome: boolean = true,
): Promise<LatestMoviesResponse> => {
  try {
    // Đọc vài trang Anime để sau khi lọc quốc gia, kệ trang chủ vẫn có đủ lựa chọn.
    const pages = await Promise.all(
      [page, page + 1, page + 2].map((currentPage) =>
        getMoviesByType("hoat-hinh", currentPage, isHome),
      ),
    );
    const successful = pages.filter((result) => result.status);
    if (!successful.length) return failedListResponse();

    const combined = Array.from(
      new Map(
        successful.flatMap((result) => result.items)
          .map((movie) => [movie._id || movie.slug, movie] as const),
      ).values(),
    );
    const filtered = await filterMoviesByVerifiedCountry(
      combined,
      normalizeCountryIdentifier(country),
    );

    return {
      status: true,
      items: filtered,
      pathImage: successful[0]?.pathImage || DEFAULT_CDN_IMAGE,
      pagination: successful[0]?.pagination || emptyPagination(),
    };
  } catch (error) {
    console.error(`Error fetching Anime by country [${country}]:`, error);
    return failedListResponse();
  }
};

export const getMoviesByCountry = async (
  country: string,
  page: number = 1,
  isHome: boolean = false,
): Promise<LatestMoviesResponse> => {
  try {
    const normCountry = normalizeSlug(country);
    const data = await fetchWithFallback<V1ListApiResponse>(
      `/v1/api/quoc-gia/${normCountry}?page=${page}`,
    );

    if (!data || !data.data) return failedListResponse();

    const items = data.data.items || [];
    const cdn =
      data.data.APP_DOMAIN_CDN_IMAGE ||
      data.data.params?.cdnData ||
      DEFAULT_CDN_IMAGE;

    return {
      status: true,
      items: await filterMoviesByVerifiedCountry(
        cleanAndFilterMovies(items, cdn, isHome),
        normCountry,
      ),
      pathImage: cdn,
      pagination: data.data.params?.pagination || emptyPagination(),
    };
  } catch (error) {
    console.error(`Error fetching country [${country}]:`, error);
    return failedListResponse();
  }
};

export const getMoviesByCategory = async (
  category: string,
  page: number = 1,
  isHome: boolean = false,
): Promise<LatestMoviesResponse> => {
  try {
    const normCat = normalizeSlug(category);

    if (normCat === "chieu-rap") {
      return getMoviesByType("phim-le", page, isHome);
    }

    const data = await fetchWithFallback<V1ListApiResponse>(
      `/v1/api/the-loai/${normCat}?page=${page}`,
    );

    if (!data || !data.data) return failedListResponse();

    const items = data.data.items || [];
    const cdn =
      data.data.APP_DOMAIN_CDN_IMAGE ||
      data.data.params?.cdnData ||
      DEFAULT_CDN_IMAGE;

    return {
      status: true,
      items: cleanAndFilterMovies(items, cdn, isHome),
      pathImage: cdn,
      pagination: data.data.params?.pagination || emptyPagination(),
    };
  } catch (error) {
    console.error(`Error fetching category [${category}]:`, error);
    return failedListResponse();
  }
};

export const searchMovies = async (
  keyword: string,
  page: number = 1,
  limit: number = 24,
  isHome: boolean = false,
): Promise<LatestMoviesResponse> => {
  try {
    const cleanKeyword = keyword?.trim();
    if (!cleanKeyword) return failedListResponse();

    const data = await fetchWithFallback<V1ListApiResponse>(
      `/v1/api/tim-kiem?keyword=${encodeURIComponent(cleanKeyword)}&page=${page}&limit=${limit}`,
    );

    if (!data || !data.data) return failedListResponse();

    const items = data.data.items || [];
    const cdn =
      data.data.APP_DOMAIN_CDN_IMAGE ||
      data.data.params?.cdnData ||
      DEFAULT_CDN_IMAGE;

    return {
      status: true,
      items: cleanAndFilterMovies(items, cdn, isHome),
      pathImage: cdn,
      pagination: data.data.params?.pagination || emptyPagination(),
    };
  } catch (error) {
    console.error("Error searching movies:", error);
    return failedListResponse();
  }
};


/** Lấy server dự phòng NguonC trực tiếp từ trình duyệt; nếu không chạy ở browser thì dùng API nội bộ. */
async function getNguonCEpisodes(
  movie: Pick<DetailMovie, "name" | "origin_name" | "original_name" | "year">,
  movieSlug = "",
): Promise<Episode[]> {
  const names = [movie.original_name, movie.origin_name, movie.name]
    .filter((value): value is string => Boolean(value?.trim()));
  if (!names.length) return [];

  const normalize = (value: unknown) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  const expected = Array.from(new Set(names.map(normalize).filter(Boolean)));
  // NguonC đặt tên tiếng Anh cho loạt phim Nhật "Bác Sĩ X".
  // Bổ sung bí danh để tên tiếng Việt của PhimAPI khớp được kết quả tiếng Anh.
  const isDoctorX =
    movieSlug.includes("bac-si-x") ||
    expected.some((name) =>
      name.includes("bac si x") || name.includes("doctor x"),
    );
  if (isDoctorX) {
    expected.push("doctor x", "doctor x surgeon michiko daimon", "bac si x");
  }
  const matches = (a: string, b: string) =>
    a === b || (a.length >= 5 && b.includes(a)) || (b.length >= 5 && a.includes(b));

  try {
    // getMovieDetail được gọi trong Client Component nên ưu tiên kết nối browser,
    // nơi đã được người dùng kiểm tra HTTP 200/CORS thành công.
    if (typeof window !== "undefined") {
      // Tên từ PhimAPI đôi khi bị lỗi mã hóa; luôn thử cả tên Việt đã xác nhận.
      const searchTerms = Array.from(new Set([
        ...names,
        ...(isDoctorX ? ["Bác Sĩ X", "Doctor X"] : []),
      ].filter(Boolean)));
      const searchPayloads = await Promise.all(searchTerms.map(async (term) => {
        const searchUrl =
          "https://phim.nguonc.com/api/films/search?keyword=" +
          encodeURIComponent(term) +
          "&page=1";
        const response = await fetch(searchUrl, {
          method: "GET",
          mode: "cors",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!response.ok) {
          console.warn("[NguonC] Browser search HTTP:", term, response.status);
          return null;
        }
        return response.json();
      }));
      const items = searchPayloads.flatMap((payload: any) =>
        Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload?.data?.items)
            ? payload.data.items
            : [],
      );
      const uniqueItems = Array.from(
        new Map(items.filter((item: any) => item?.slug).map((item: any) => [item.slug, item])).values(),
      );
      const candidates = uniqueItems
        .filter((item: any) => item?.slug)
        .map((item: any) => {
          const titles = [item.original_name, item.origin_name, item.name, item.slug]
            .map(normalize)
            .filter(Boolean);
          const titleMatch = titles.some((candidate: string) =>
            expected.some((wanted) => matches(candidate, wanted)),
          );
          const year = Number(item.year) || 0;
          const yearMatch = !movie.year || !year || year === Number(movie.year);
          const score =
            (titleMatch ? 20 : 0) +
            (expected.some((wanted) => titles.some((candidate: string) => candidate === wanted)) ? 10 : 0) +
            (yearMatch ? 5 : 0);
          return { item, score, titleMatch };
        })
        .filter((entry: any) => entry.titleMatch && entry.score > 0)
        .sort((a: any, b: any) => b.score - a.score);

      const selected = candidates[0]?.item;
      if (!selected?.slug) {
        console.warn("[NguonC] Không tìm thấy phim khớp trong kết quả browser:", items.length);
        return [];
      }

      const detailResponse = await fetch(
        "https://phim.nguonc.com/api/film/" + encodeURIComponent(selected.slug),
        {
          method: "GET",
          mode: "cors",
          headers: { Accept: "application/json" },
          cache: "no-store",
        },
      );
      if (!detailResponse.ok) {
        console.warn("[NguonC] Browser detail HTTP:", detailResponse.status);
        return [];
      }

      const detailPayload = await detailResponse.json();
      const detailMovie =
        detailPayload?.movie ||
        detailPayload?.data?.movie ||
        detailPayload?.data ||
        null;
      const groups = Array.isArray(detailMovie?.episodes) ? detailMovie.episodes : [];
      const serverData: ServerData[] = groups.flatMap((group: any) =>
        (Array.isArray(group?.items) ? group.items : []).flatMap((episode: any) => {
          const embed = episode?.embed || episode?.link_embed || episode?.url || "";
          const m3u8 = episode?.m3u8 || episode?.link_m3u8 || "";
          if (!embed && !m3u8) return [];
          const episodeSlug = String(episode?.slug || episode?.name || "tap-unknown");
          return [{
            name: String(episode?.name || episodeSlug),
            slug: episodeSlug,
            filename: String(episode?.name || ""),
            link_embed: String(embed),
            link_m3u8: String(m3u8),
          }];
        }),
      );
      const uniqueEpisodes = Array.from(
        new Map<string, ServerData>(serverData.map((episode): [string, ServerData] => [episode.slug, episode])).values(),
      );
      return uniqueEpisodes.length
        ? [{ server_name: "Dự phòng", server_data: uniqueEpisodes }]
        : [];
    }

    const params = new URLSearchParams();
    if (movie.name) params.set("name", movie.name);
    if (movie.origin_name) params.set("origin_name", movie.origin_name);
    if (movie.original_name) params.set("original_name", movie.original_name);
    if (movie.year) params.set("year", String(movie.year));
    const response = await fetch(`/api/nguonc?${params.toString()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];
    const payload = await response.json() as { episodes?: Episode[] };
    return Array.isArray(payload.episodes) ? payload.episodes : [];
  } catch (error) {
    console.warn("[NguonC] Không tải được server dự phòng:", error);
    return [];
  }
}

/** Lấy thêm luồng Thuyết minh từ OPhim v1 nếu API có cung cấp cho phim này. */
async function getOPhimNarrationEpisodes(slug: string): Promise<Episode[]> {
  try {
    const response = await fetch(
      `https://ophim1.com/v1/api/phim/${encodeURIComponent(slug)}`,
      {
        next: { revalidate: 1800 },
        headers: { Accept: "application/json", "User-Agent": "PhimLau/1.0" },
      },
    );
    if (!response.ok) return [];

    const payload = (await response.json()) as {
      movie?: { lang?: string };
      episodes?: Array<{ server_name?: string; server_data?: Partial<ServerData>[] }>;
      data?: {
        item?: {
          lang?: string;
          episodes?: Array<{ server_name?: string; server_data?: Partial<ServerData>[] }>;
        };
        episodes?: Array<{ server_name?: string; server_data?: Partial<ServerData>[] }>;
      };
    };

    const item = payload.data?.item;
    const movieLang = String(item?.lang || payload.movie?.lang || "").toLowerCase();
    const rawEpisodes = item?.episodes || payload.data?.episodes || payload.episodes || [];
    const narrationServers = rawEpisodes.filter((server) => {
      const serverName = String(server.server_name || "").toLowerCase();
      return /thuyết\s*minh|thuyet\s*minh|lồng\s*tiếng|long\s*tieng/.test(serverName) ||
        /thuyết\s*minh|thuyet\s*minh/.test(movieLang);
    });

    return narrationServers
      .map((server, index) => {
        const serverData = (server.server_data || [])
          .filter((episode) => episode.link_embed || episode.link_m3u8)
          .map((episode) => ({
            name: episode.name || "",
            slug: episode.slug || `tap-${episode.name || ""}`,
            filename: episode.filename || episode.name || "",
            link_embed: episode.link_embed || "",
            link_m3u8: episode.link_m3u8 || "",
          }));
        if (!serverData.length) return null;
        const sourceName = String(server.server_name || "").trim();
        return {
          server_name: sourceName
            ? `Thuyết minh · OPhim ${sourceName}`
            : `Thuyết minh · OPhim #${index + 1}`,
          server_data: serverData,
        } satisfies Episode;
      })
      .filter((server): server is Episode => server !== null);
  } catch (error) {
    console.warn("Không tải được server Thuyết minh OPhim:", error);
    return [];
  }
}

export const getMovieDetail = async (
  slug: string,
): Promise<MovieDetailResponse | null> => {
  try {
    if (!slug) return null;

    // Huangguo được chuẩn hóa thành DetailMovie/Episode để tái sử dụng
    // nguyên trang chi tiết và trình phát chung của GT.
    if (slug.startsWith("hg-")) {
      const sourceId = slug.slice(3);
      if (!/^[A-Za-z0-9_-]{1,120}$/.test(sourceId)) return null;
      const response = await fetch("/api/experimental/huangguo", {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return null;
      const payload = await response.json() as {
        items?: Array<{
          id?: string; title?: string; cover?: string;
          description?: string; episodeCount?: number; score?: number;
        }>;
      };
      const item = (payload.items || []).find((entry) => entry.id === sourceId);
      if (!item?.title || !item.cover) return null;
      const count = Math.max(1, Math.min(1000, Number(item.episodeCount) || 1));
      const cover = "/api/experimental/huangguo/image?url=" + encodeURIComponent(item.cover);
      const movie: DetailMovie = {
        _id: "hg-" + sourceId,
        name: item.title,
        slug,
        origin_name: item.title,
        poster_url: cover,
        thumb_url: cover,
        year: new Date().getFullYear(),
        view: 0,
        content: item.description || "Phim ngắn HuangguoAI.",
        type: "series",
        status: "ongoing",
        is_copyright: false,
        sub_docquyen: false,
        chieurap: false,
        trailer_url: "",
        time: "",
        episode_current: String(count) + " tập",
        episode_total: String(count),
        quality: "HD",
        lang: "Nguồn HuangguoAI",
        notify: "",
        showtimes: "",
        actor: [],
        director: [],
        category: [{ id: "phim-ngan", name: "Phim ngắn", slug: "phim-ngan" }],
        country: [{ id: "trung-quoc", name: "Trung Quốc", slug: "trung-quoc" }],
      };
      const serverData: ServerData[] = Array.from({ length: count }, (_, index) => {
        const episode = index + 1;
        return {
          name: String(episode),
          slug: "ep-" + episode,
          filename: item.title + " - Tập " + episode,
          link_embed: "",
          // Đây là mã định tuyến nội bộ; watch page đổi sang URL thật
          // bằng API đã xác thực trước khi đưa vào VideoPlayer.
          link_m3u8: "huangguo://" + sourceId + "/" + episode,
        };
      });
      return {
        status: true,
        msg: "HuangguoAI",
        movie,
        episodes: [{ server_name: "HuangguoAI", server_data: serverData }],
      };
    }

    const data = await fetchWithFallback<{
      status: boolean | string;
      msg?: string;
      message?: string;
      movie: DetailMovie;
      episodes: Episode[];
    }>(`/phim/${encodeURIComponent(slug)}`);

    if (!data || !data.movie) return null;

    const movie = data.movie;
    movie.poster_url = formatImageUrl(movie.poster_url);
    movie.thumb_url = formatImageUrl(movie.thumb_url || movie.poster_url);

    const baseEpisodes = data.episodes || [];
    const [narrationEpisodes, nguoncEpisodes, vsmovDetail] = await Promise.all([
      getOPhimNarrationEpisodes(slug),
      getNguonCEpisodes(movie, slug),
      fetchVsmov<MovieDetailResponse>(`/phim/${encodeURIComponent(slug)}`),
    ]);
    // Chỉ bổ sung khi tên và năm không mâu thuẫn; không ghép phim khác.
    const titleKey = (s: string) => s.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const sameMovie = Boolean(vsmovDetail?.movie) &&
      (!vsmovDetail.movie.year || !movie.year || Number(vsmovDetail.movie.year) === Number(movie.year)) &&
      [movie.name, movie.origin_name].some(a => a && [vsmovDetail.movie.name, vsmovDetail.movie.origin_name].some(b => b && titleKey(a) === titleKey(b)));
    const vsmovEpisodes = sameMovie && Array.isArray(vsmovDetail?.episodes) ? vsmovDetail.episodes : [];
    const existingEpisodeUrls = new Set(
      baseEpisodes.flatMap((server) =>
        (server.server_data || []).map((episode) => episode.link_m3u8 || episode.link_embed).filter(Boolean),
      ),
    );
    const uniqueNarrationEpisodes = narrationEpisodes
      .map((server) => ({
        ...server,
        server_data: server.server_data.filter(
          (episode) => !existingEpisodeUrls.has(episode.link_m3u8 || episode.link_embed),
        ),
      }))
      .filter((server) => server.server_data.length > 0);

    const uniqueVsmov = vsmovEpisodes.map(server => ({...server, server_name: 'VSMOV · ' + server.server_name, server_data: (server.server_data || []).filter(ep => (ep.link_m3u8 || ep.link_embed) && !existingEpisodeUrls.has(ep.link_m3u8 || ep.link_embed))})).filter(server => server.server_data.length);
    return {
      status: true,
      msg: data.msg || data.message || "done",
      movie,
      episodes: [...baseEpisodes, ...uniqueNarrationEpisodes, ...nguoncEpisodes, ...uniqueVsmov],
    };
  } catch (error) {
    console.error(`Error fetching movie detail [${slug}]:`, error);
    return null;
  }
};

export const getMoviesFromKKPhim = async (
  type: "phim-le" | "phim-bo" | "hoat-hinh" | "tv-shows",
  page: number = 1,
  isHome: boolean = false,
): Promise<LatestMoviesResponse> => {
  return getMoviesByType(type, page, isHome);
};

export const getMoviesFromNguonC = async (
  type: "phim-le" | "phim-bo" | "hoat-hinh" | "tv-shows",
  page: number = 1,
  isHome: boolean = false,
): Promise<LatestMoviesResponse> => {
  return getMoviesByType(type, page, isHome);
};

export const getImageUrl = (pathImage: string, fileName: string): string => {
  return formatImageUrl(fileName, pathImage);
};

export interface MovieFilterOption {
  id?: string;
  name: string;
  slug: string;
}

export interface MovieFilterOptions {
  categories: MovieFilterOption[];
  countries: MovieFilterOption[];
  years: string[];
}

export interface MovieFilters {
  type?: string;
  category?: string;
  country?: string;
  year?: string;
  sortField?: string;
  sortType?: string;
  sortLang?: string;
}

function extractFilterItems(payload: unknown): MovieFilterOption[] {
  if (!payload || typeof payload !== "object") return [];
  const root = payload as {
    data?: { items?: unknown[] };
    items?: unknown[];
  };
  const rawItems = root.data?.items || root.items || [];
  if (!Array.isArray(rawItems)) return [];
  return rawItems.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Record<string, unknown>;
    const name = String(item.name || item.title || item.year || "").trim();
    const slug = String(item.slug || item.year || "").trim();
    if (!name || !slug) return [];
    return [{ id: item._id ? String(item._id) : undefined, name, slug }];
  });
}

/** Lấy nguyên danh mục thể loại/quốc gia/năm từ PhimAPI, không tự thêm lựa chọn. */
export const getMovieFilterOptions = async (): Promise<MovieFilterOptions> => {
  const [categoryData, countryData, yearData] = await Promise.all([
    fetchWithFallback<unknown>("/the-loai"),
    fetchWithFallback<unknown>("/quoc-gia"),
    fetchWithFallback<unknown>("/nam-phat-hanh"),
  ]);
  const categories = extractFilterItems(categoryData).sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const countries = extractFilterItems(countryData).sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const years = extractFilterItems(yearData)
    .map((item) => item.slug)
    .filter((year) => year.length === 4 && Number.isInteger(Number(year)))
    .sort((a, b) => Number(b) - Number(a));
  return { categories, countries, years };
};

/** Gọi endpoint danh sách PhimAPI với nhiều tiêu chí trong cùng một request. */
export const getFilteredMovies = async (
  filters: MovieFilters,
  page: number = 1,
): Promise<LatestMoviesResponse> => {
  try {
    const type = normalizeSlug(filters.type || "");
    const endpoint = type
      ? `/v1/api/danh-sach/${encodeURIComponent(type)}`
      : "/v1/api/danh-sach";
    const query = new URLSearchParams({ page: String(page) });
    if (filters.category) query.set("category", normalizeSlug(filters.category));
    if (filters.country) query.set("country", normalizeSlug(filters.country));
    if (filters.year) query.set("year", filters.year);
    if (filters.sortField) query.set("sort_field", filters.sortField);
    if (filters.sortType) query.set("sort_type", filters.sortType);
    if (filters.sortLang) query.set("sort_lang", filters.sortLang);
    const data = await fetchWithFallback<V1ListApiResponse>(`${endpoint}?${query.toString()}`);
    if (!data?.data) return failedListResponse();
    const cdn =
      data.data.APP_DOMAIN_CDN_IMAGE ||
      data.data.params?.cdnData ||
      DEFAULT_CDN_IMAGE;
    return {
      status: true,
      items: cleanAndFilterMovies(data.data.items || [], cdn),
      pathImage: cdn,
      pagination: (() => {
        const raw = data.data?.params?.pagination as (Pagination & { pageRanges?: number }) | undefined;
        if (!raw) return emptyPagination();
        const totalItems = Number(raw.totalItems || 0);
        const perPage = Number(raw.totalItemsPerPage || 24);
        return {
          totalItems,
          totalItemsPerPage: perPage,
          currentPage: Number(raw.currentPage || page),
          totalPages: Number(raw.totalPages || Math.ceil(totalItems / perPage) || 1),
        };
      })(),
    };
  } catch (error) {
    console.error("Error fetching filtered movies:", error);
    return failedListResponse();
  }
};
