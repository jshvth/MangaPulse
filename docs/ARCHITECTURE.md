**Architecture**

MangaPulse uses a React frontend, Supabase for auth + storage, and a scheduled Edge Function for release checks.

**Related Feature Docs**
- `docs/features/README.md`

**Data Model**
- `user_mangas` stores the user library
- `manga_releases` stores detected releases
- `notification_queue` stores pending notifications

**Data Sources**
- Jikan API (MyAnimeList) for volumes + MAL IDs
- AniList GraphQL for fallback volumes + metadata
- Google Books for optional volume release dates
- OpenStreetMap + Overpass for nearby bookstores

**Release Flow**
1. Cron invokes `release-check` daily; the function gates each manga to 3 days
2. Function reads all `user_mangas`
3. Jikan + AniList are queried and merged
4. Google Books (optional) checks for upcoming volume release dates
5. New releases are inserted into `manga_releases`
6. `needs_notification` is set when a new volume is found
7. If a `manga_releases.release_date` is due, the manga is flagged for notification

**Cron Logic**
- `pg_cron` invokes the function daily at 09:00 UTC
- The Edge Function enforces `MIN_DAYS_BETWEEN_CHECKS` per manga (3 days by default)
- `last_checked_at` is updated per manga after each scan

**Frontend Flow**
- Collection page loads from `user_mangas`
- Detail page pulls recent `manga_releases`
- Auth handled via Supabase Auth
- Bookstore search uses OpenStreetMap (no key)

**Directories**
- `frontend/` UI and client logic
- `supabase/` migrations and edge functions
- `mcp-server/` local tools for DB + API workflows
