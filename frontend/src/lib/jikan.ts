import type { SearchResult } from "./types";

const JIKAN_BASE_URL = "https://api.jikan.moe/v4";

type JikanManga = {
  mal_id: number;
  title: string;
  images?: { webp?: { image_url?: string }; jpg?: { image_url?: string } };
  url?: string | null;
  volumes?: number | null;
};

export async function searchJikan(query: string, limit = 6): Promise<SearchResult[]> {
  if (!query.trim()) return [];
  const url = `${JIKAN_BASE_URL}/manga?q=${encodeURIComponent(query)}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Jikan request failed");
  }
  const body: { data?: JikanManga[] } = await res.json();
  const data = Array.isArray(body.data) ? body.data : [];
  return data.map((item) => ({
    source: "jikan",
    sourceId: String(item.mal_id),
    malId: item.mal_id ?? null,
    title: item.title,
    image:
      item.images?.webp?.image_url ?? item.images?.jpg?.image_url ?? null,
    url: item.url ?? null,
    totalVolumes: item.volumes ?? null,
  }));
}

export async function getJikanMangaStats(malId: number): Promise<{
  score: number | null;
  popularity: number | null;
  url: string | null;
}> {
  const res = await fetch(`${JIKAN_BASE_URL}/manga/${malId}`);
  if (!res.ok) {
    throw new Error("Jikan request failed");
  }
  const body: { data?: { score?: number | null; popularity?: number | null; url?: string | null } } = await res.json();
  const data = body?.data;
  return {
    score: typeof data?.score === "number" ? data.score : null,
    popularity: typeof data?.popularity === "number" ? data.popularity : null,
    url: data?.url ?? null,
  };
}
