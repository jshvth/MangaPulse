export type MangaEntry = {
  id: string;
  malId: number | null;
  source: "anilist";
  sourceId: string;
  title: string;
  image: string | null;
  url: string | null;
  totalVolumes: number | null;
  ownedVolumes: number;
  status: "reading" | "completed" | "paused" | "planned";
  lastUpdated: string;
};

export type SearchResult = {
  source: "anilist";
  sourceId: string;
  malId: number | null;
  title: string;
  image: string | null;
  url: string | null;
  totalVolumes: number | null;
};
