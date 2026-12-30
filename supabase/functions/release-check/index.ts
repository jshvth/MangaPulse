// Supabase Edge Function: release-check
// Triggered daily by pg_cron; each manga is checked every 3 days by default.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (data: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json" },
    ...init,
  });

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? Deno.env.get("MP_SUPABASE_URL");
const readServiceRoleKey = () => {
  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacyKey) return legacyKey;

  try {
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (typeof secretKeys.default === "string") return secretKeys.default;
  } catch {
    // Continue to the explicit compatibility secret below.
  }

  return Deno.env.get("MP_SUPABASE_SERVICE_ROLE_KEY");
};
const SUPABASE_SERVICE_ROLE_KEY = readServiceRoleKey();
const MP_CRON_SECRET = Deno.env.get("MP_CRON_SECRET");
const JIKAN_BASE_URL = Deno.env.get("JIKAN_BASE_URL") ?? "https://api.jikan.moe/v4";
const JIKAN_DELAY_MS = Number(Deno.env.get("JIKAN_DELAY_MS") ?? 500);
const GOOGLE_BOOKS_BASE_URL =
  Deno.env.get("GOOGLE_BOOKS_BASE_URL") ?? "https://www.googleapis.com/books/v1";
const GOOGLE_BOOKS_API_KEY = Deno.env.get("GOOGLE_BOOKS_API_KEY");
const GOOGLE_BOOKS_MAX_RESULTS = Number(Deno.env.get("GOOGLE_BOOKS_MAX_RESULTS") ?? 10);

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const RESEND_FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL");
const RESEND_BASE_URL = Deno.env.get("RESEND_BASE_URL") ?? "https://api.resend.com";
const NOTIFICATION_BATCH_LIMIT = Number(
  Deno.env.get("NOTIFICATION_BATCH_LIMIT") ?? 200
);
const MIN_DAYS_BETWEEN_CHECKS = Number(Deno.env.get("MIN_DAYS_BETWEEN_CHECKS") ?? 3);

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing MP_SUPABASE_URL or MP_SUPABASE_SERVICE_ROLE_KEY env vars");
}

const supabase = createClient(SUPABASE_URL ?? "", SUPABASE_SERVICE_ROLE_KEY ?? "", {
  auth: { persistSession: false },
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type JikanManga = {
  mal_id: number;
  title: string;
  volumes: number | null;
  url?: string | null;
};

type AniListManga = {
  id: number;
  idMal: number | null;
  title: string;
  volumes: number | null;
  url?: string | null;
};

type GoogleBookItem = {
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    publishedDate?: string;
    infoLink?: string;
    canonicalVolumeLink?: string;
  };
};

type UpcomingRelease = {
  volume: number;
  releaseDate: string;
  sourceUrl: string | null;
};

const ANILIST_ID_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: MANGA) {
      id
      idMal
      title {
        romaji
        english
      }
      siteUrl
      volumes
    }
  }
`;

const ANILIST_SEARCH_QUERY = `
  query ($search: String, $perPage: Int) {
    Page(perPage: $perPage) {
      media(search: $search, type: MANGA, sort: [SEARCH_MATCH]) {
        id
        idMal
        title {
          romaji
          english
        }
        siteUrl
        volumes
      }
    }
  }
`;

async function fetchByMalId(malId: number): Promise<JikanManga | null> {
  const res = await fetch(`${JIKAN_BASE_URL}/manga/${malId}`);
  if (!res.ok) return null;
  const body = await res.json();
  if (!body?.data) return null;
  return {
    mal_id: body.data.mal_id,
    title: body.data.title,
    volumes: body.data.volumes ?? null,
    url: body.data.url ?? null,
  };
}

async function searchByTitle(title: string): Promise<JikanManga | null> {
  const url = `${JIKAN_BASE_URL}/manga?q=${encodeURIComponent(title)}&limit=1`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const body = await res.json();
  const hit = body?.data?.[0];
  if (!hit) return null;
  return {
    mal_id: hit.mal_id,
    title: hit.title,
    volumes: hit.volumes ?? null,
    url: hit.url ?? null,
  };
}

async function fetchAniListById(id: number): Promise<AniListManga | null> {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ query: ANILIST_ID_QUERY, variables: { id } }),
  });
  if (!res.ok) return null;
  const body = await res.json();
  const media = body?.data?.Media;
  if (!media) return null;
  return {
    id: media.id,
    idMal: media.idMal ?? null,
    title: media.title?.english ?? media.title?.romaji ?? "Untitled",
    volumes: media.volumes ?? null,
    url: media.siteUrl ?? null,
  };
}

async function searchAniListByTitle(title: string): Promise<AniListManga | null> {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      query: ANILIST_SEARCH_QUERY,
      variables: { search: title, perPage: 1 },
    }),
  });
  if (!res.ok) return null;
  const body = await res.json();
  const hit = body?.data?.Page?.media?.[0];
  if (!hit) return null;
  return {
    id: hit.id,
    idMal: hit.idMal ?? null,
    title: hit.title?.english ?? hit.title?.romaji ?? "Untitled",
    volumes: hit.volumes ?? null,
    url: hit.siteUrl ?? null,
  };
}

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function extractVolumeNumber(text: string): number | null {
  const match = text.match(/\b(?:vol(?:ume)?|volume|vol\.|v\.|no\.?)\s*([0-9]{1,3})\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return null;
  return value;
}

function lastDayOfMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function parsePublishedDate(dateStr: string): string | null {
  if (!dateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  if (/^\d{4}-\d{2}$/.test(dateStr)) {
    const [yearStr, monthStr] = dateStr.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return null;
    const day = lastDayOfMonth(year, month);
    return `${yearStr}-${monthStr.padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  if (/^\d{4}$/.test(dateStr)) {
    return `${dateStr}-12-31`;
  }
  return null;
}

async function fetchGoogleBooks(title: string): Promise<GoogleBookItem[]> {
  const params = new URLSearchParams();
  params.set("q", `intitle:${title} manga`);
  params.set("printType", "books");
  params.set("maxResults", String(GOOGLE_BOOKS_MAX_RESULTS));
  if (GOOGLE_BOOKS_API_KEY) {
    params.set("key", GOOGLE_BOOKS_API_KEY);
  }

  const res = await fetch(`${GOOGLE_BOOKS_BASE_URL}/volumes?${params.toString()}`);
  if (!res.ok) return [];
  const body = await res.json();
  return body?.items ?? [];
}

function findUpcomingFromGoogleBooks(
  title: string,
  minVolume: number,
  items: GoogleBookItem[]
): UpcomingRelease[] {
  const normalizedTitle = normalizeText(title);
  const results: UpcomingRelease[] = [];

  for (const item of items) {
    const info = item.volumeInfo;
    if (!info?.title) continue;
    const combined = `${info.title} ${info.subtitle ?? ""}`.trim();
    const normalizedCombined = normalizeText(combined);
    if (!normalizedCombined.includes(normalizedTitle)) continue;

    const volume = extractVolumeNumber(combined);
    if (!volume || volume < minVolume) continue;

    const releaseDate = parsePublishedDate(info.publishedDate ?? "");
    if (!releaseDate) continue;

    results.push({
      volume,
      releaseDate,
      sourceUrl: info.canonicalVolumeLink ?? info.infoLink ?? null,
    });
  }

  return results.sort((a, b) => a.volume - b.volume);
}

async function enqueueNotifications(
  rows: Array<{ user_manga_id: string; release_id: string }>
) {
  if (!rows.length) return;
  const payload = rows.map((row) => ({
    user_manga_id: row.user_manga_id,
    release_id: row.release_id,
    channel: "email",
  }));

  await supabase
    .from("notification_queue")
    .upsert(payload, { onConflict: "user_manga_id,release_id,channel" });
}

async function sendPendingNotifications() {
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL) {
    return { attempted: 0, sent: 0, failed: 0 };
  }

  const { data: pending, error } = await supabase
    .from("notification_queue")
    .select(
      "id, user_manga_id, release_id, manga_releases(volume), user_mangas(user_id, title)"
    )
    .eq("status", "pending")
    .limit(NOTIFICATION_BATCH_LIMIT);

  if (error || !pending?.length) {
    return { attempted: 0, sent: 0, failed: 0 };
  }

  let attempted = 0;
  let sent = 0;
  let failed = 0;
  const successfulUserMangaIds = new Set<string>();

  for (const item of pending) {
    attempted += 1;

    const manga = Array.isArray(item.user_mangas)
      ? item.user_mangas[0]
      : item.user_mangas;
    const release = Array.isArray(item.manga_releases)
      ? item.manga_releases[0]
      : item.manga_releases;
    const userId = manga?.user_id as string | undefined;
    const title = manga?.title as string | undefined;
    const volume = release?.volume as number | undefined;

    if (!userId || !title) {
      failed += 1;
      await supabase
        .from("notification_queue")
        .update({ status: "failed", error: "Missing user or title" })
        .eq("id", item.id);
      continue;
    }

    const { data: userData, error: userError } =
      await supabase.auth.admin.getUserById(userId);

    const email = userData?.user?.email ?? null;

    if (userError || !email) {
      failed += 1;
      await supabase
        .from("notification_queue")
        .update({ status: "failed", error: "Missing user email" })
        .eq("id", item.id);
      continue;
    }

    const subject = volume
      ? `Neue Manga-Veroeffentlichung: ${title} Band ${volume}`
      : `Neue Manga-Veroeffentlichung: ${title}`;

    const bodyText = volume
      ? `Gute Nachrichten! Ein neuer Band von ${title} ist verfuegbar: Band ${volume}.`
      : `Gute Nachrichten! Es gibt ein neues Update zu ${title}.`;

    const res = await fetch(`${RESEND_BASE_URL}/emails`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [email],
        subject,
        text: bodyText,
      }),
    });

    if (!res.ok) {
      failed += 1;
      const errText = await res.text();
      await supabase
        .from("notification_queue")
        .update({ status: "failed", error: errText.slice(0, 500) })
        .eq("id", item.id);
      continue;
    }

    sent += 1;
    successfulUserMangaIds.add(item.user_manga_id as string);

    await supabase
      .from("notification_queue")
      .update({ status: "sent", sent_at: new Date().toISOString(), error: null })
      .eq("id", item.id);
  }

  for (const userMangaId of successfulUserMangaIds) {
    await supabase
      .from("user_mangas")
      .update({ needs_notification: false, last_notified_at: new Date().toISOString() })
      .eq("id", userMangaId);
  }

  return { attempted, sent, failed };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return json({ ok: false, error: "Use POST" }, { status: 405 });
  }

  if (!MP_CRON_SECRET) {
    console.error("Missing MP_CRON_SECRET");
    return json({ ok: false, error: "Function is not configured" }, { status: 500 });
  }

  const suppliedCronSecret = req.headers.get("x-mangapulse-cron-secret") ?? "";
  if (suppliedCronSecret !== MP_CRON_SECRET) {
    return json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { data: mangas, error } = await supabase
    .from("user_mangas")
    .select(
      "id, user_id, title, mal_id, source, source_id, source_url, latest_volume, current_volume, last_checked_at"
    );

  if (error) {
    console.error("DB error:", error);
    return json({ ok: false, error: "DB error" }, { status: 500 });
  }

  let updated = 0;
  let checked = 0;
  let skipped = 0;
  let releasesCreated = 0;
  let dateTriggered = 0;

  for (const manga of mangas ?? []) {
    const lastCheckedAt = manga.last_checked_at
      ? Date.parse(manga.last_checked_at)
      : null;
    const minIntervalMs = MIN_DAYS_BETWEEN_CHECKS * 24 * 60 * 60 * 1000;
    if (lastCheckedAt && Date.now() - lastCheckedAt < minIntervalMs) {
      skipped += 1;
      continue;
    }

    checked += 1;
    let jikan: JikanManga | null = null;
    let anilist: AniListManga | null = null;

    if (manga.mal_id) {
      jikan = await fetchByMalId(manga.mal_id);
    }

    if (!jikan && manga.title) {
      jikan = await searchByTitle(manga.title);
    }

    if (manga.source === "anilist" && manga.source_id) {
      const id = Number(manga.source_id);
      if (Number.isFinite(id)) {
        anilist = await fetchAniListById(id);
      }
    }

    if (!anilist && manga.title) {
      anilist = await searchAniListByTitle(manga.title);
    }

    const volumeCandidates = [jikan?.volumes, anilist?.volumes].filter(
      (value): value is number => typeof value === "number" && !Number.isNaN(value)
    );
    const latestVolume = volumeCandidates.length
      ? Math.max(...volumeCandidates)
      : null;
    const resolvedLatestVolume = latestVolume ?? manga.latest_volume;

    const resolvedMalId = jikan?.mal_id ?? anilist?.idMal ?? manga.mal_id ?? null;
    const resolvedSource = manga.source ?? (anilist ? "anilist" : "jikan");
    const resolvedSourceId =
      manga.source_id ??
      (anilist ? String(anilist.id) : resolvedMalId ? String(resolvedMalId) : null);

    // The first successful scan establishes a baseline. Only a later increase
    // represents a newly detected release and should enqueue a notification.
    const hasNew =
      latestVolume !== null &&
      manga.latest_volume !== null &&
      latestVolume > manga.latest_volume;
    let releaseWriteFailed = false;

    if (latestVolume !== null && latestVolume > (manga.latest_volume ?? 0)) {
      const start = (manga.latest_volume ?? 0) + 1;
      const end = latestVolume;
      const releaseRows = [] as Array<{
        user_manga_id: string;
        volume: number;
        release_date: string | null;
        source: string;
        source_url: string | null;
      }>;

      for (let volume = start; volume <= end; volume += 1) {
        releaseRows.push({
          user_manga_id: manga.id,
          volume,
          release_date: null,
          source: jikan ? "jikan" : anilist ? "anilist" : "unknown",
          source_url: jikan?.url ?? anilist?.url ?? null,
        });
      }

      const { data: inserted, error: insertError } = await supabase
        .from("manga_releases")
        .upsert(releaseRows, {
          onConflict: "user_manga_id,volume",
          ignoreDuplicates: true,
        })
        .select("id, user_manga_id");

      if (!insertError && inserted?.length) {
        releasesCreated += inserted.length;
        if (hasNew) {
          await enqueueNotifications(
            inserted.map((row) => ({
              user_manga_id: row.user_manga_id,
              release_id: row.id,
            }))
          );
        }
      } else if (insertError) {
        releaseWriteFailed = true;
        console.error("Release insert failed for manga:", manga.id, insertError);
      }
    }

    if (manga.title) {
      const baseVolume = Math.max(manga.latest_volume ?? 0, manga.current_volume ?? 0);
      const minVolume = baseVolume + 1;
      const googleItems = await fetchGoogleBooks(manga.title);
      const upcoming = findUpcomingFromGoogleBooks(manga.title, minVolume, googleItems);
      const todayIso = new Date().toISOString().slice(0, 10);
      const upcomingFiltered = upcoming.filter((item) => item.releaseDate >= todayIso);

      if (upcomingFiltered.length) {
        const { data: inserted, error: insertError } = await supabase
          .from("manga_releases")
          .upsert(
            upcomingFiltered.map((item) => ({
              user_manga_id: manga.id,
              volume: item.volume,
              release_date: item.releaseDate,
              source: "google_books",
              source_url: item.sourceUrl,
            })),
            { onConflict: "user_manga_id,volume" }
          )
          .select("id, user_manga_id");

        if (!insertError && inserted?.length) {
          releasesCreated += inserted.length;
        }
      }
    }

    const { error: updateError } = await supabase
      .from("user_mangas")
      .update({
        latest_volume: releaseWriteFailed ? manga.latest_volume : resolvedLatestVolume,
        needs_notification: hasNew,
        last_checked_at:
          (jikan || anilist) && !releaseWriteFailed
            ? new Date().toISOString()
            : manga.last_checked_at,
        mal_id: resolvedMalId,
        source: resolvedSource,
        source_id: resolvedSourceId,
        source_url: jikan?.url ?? anilist?.url ?? manga.source_url,
      })
      .eq("id", manga.id);

    if (!updateError && hasNew) {
      updated += 1;
    }

    // Be nice to rate limits
    await sleep(JIKAN_DELAY_MS);
  }

  const notificationResult = await sendPendingNotifications();

  const todayIso = new Date().toISOString().slice(0, 10);
  const { data: dueReleases } = await supabase
    .from("manga_releases")
    .select("user_manga_id")
    .not("release_date", "is", null)
    .lte("release_date", todayIso);

  const dueIds = Array.from(
    new Set((dueReleases ?? []).map((row) => row.user_manga_id))
  );

  if (dueIds.length) {
    const { error: dueError } = await supabase
      .from("user_mangas")
      .update({ needs_notification: true })
      .in("id", dueIds);

    if (!dueError) {
      dateTriggered = dueIds.length;
    }
  }

  return json({
    ok: true,
    checked,
    skipped,
    updated,
    releasesCreated,
    dateTriggered,
    notifications: notificationResult,
  });
});
