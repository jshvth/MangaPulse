import type { SearchResult } from "./types";
import { searchAniList } from "./anilist";

export async function searchManga(query: string): Promise<SearchResult[]> {
  return searchAniList(query, 8);
}
