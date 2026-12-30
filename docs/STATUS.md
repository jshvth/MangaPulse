**Project Status**

This document summarizes what is implemented, what is not fully working yet (and why), plus the alternatives currently in place.

**Live deployment check**
- The app build and public Supabase endpoints have been checked locally.
- The live project currently allows anonymous reads from `user_profiles`; migration `0017_authenticated_profile_reads.sql` closes that access.
- Migration `0017` also enables signed-in community members to read follow relationships. Migration `0019` adds the update policy required when the volume checklist upserts an already-owned volume.
- The Release Function endpoint requires a valid JWT. The cron SQL now uses the service-role JWT from Vault; the deployed schedule and secrets still need to be verified/applied.
- The Supabase CLI is not authenticated in this workspace, so the migration, Edge Function deploy, secrets, and cron job cannot be changed or verified remotely here.

**Related Feature Docs**
- `docs/features/README.md`

**Working (Implemented)**
- Auth with Supabase (sign up, sign in, sign out)
- Email confirmation required before sign-in
- Persistent user collection stored in `user_mangas`
- Search via Jikan + AniList fallback
- Manga detail page with progress, status, and Amazon link
- Release history view (last 10 entries from `manga_releases`)
- Release scan Edge Function and three-day per-manga check gate (deployment needs setup below)
- Automated notifications in-app via **Pulse** badge + dropdown
- New release flags via `needs_notification`
- Manual upcoming release entry (volume + date)
- Automated release date discovery via Google Books (optional)
- Location search UI (OpenStreetMap + Overpass)
- Community search (name/city) with follow/unfollow
- Public profile view with read-only collection preview (signed-in users)

**Not Fully Working Yet (and Why)**
- **Live Supabase policies and release schedule**
  - The active project has an older policy that exposes profiles to anonymous reads and hides other users' follow rows from community views. Migrations `0017`–`0019` fix those policies and the volume-checklist upsert policy.
  - The schedule and function secrets must be applied in Supabase; the current CLI session is not authenticated, so their live state is unverified.
- **Email notifications**
  - Why: Resend requires a verified domain for reliable sending.
  - Current status: API integration exists in the Edge Function, but we are not using it without a verified domain.
- **Automatic volume release dates from anime/manga APIs**
  - Why: Jikan/AniList do not provide consistent **per-volume release dates**.
  - Current status: We use Google Books as an optional alternative and allow manual entry.
- **OpenStreetMap availability**
  - Why: Overpass instances can rate-limit or be temporarily unavailable.
  - Current status: Fallback endpoints + retry logic are implemented.

**Alternatives Implemented**
- **Email → In-app notifications**
  - Instead of email, the UI shows a “Pulse” badge + notification panel.
  - Fully automated: cron scan sets `needs_notification` and the UI displays it.
- **Missing release dates → Google Books + manual entry**
  - Google Books is used to infer release dates (optional API key).
  - Manual entry on the detail page lets us cover missing data.
- **Email testing → Ethereal**
  - A local sender script can deliver test emails via Ethereal.

**Current Automation Pipeline (End-to-End)**
1. Cron invokes the function daily; each manga is checked every 3 days.
2. Edge Function scans `user_mangas`.
3. Jikan + AniList update volumes.
4. Google Books checks for upcoming release dates (optional).
5. New releases update `manga_releases`.
6. `needs_notification` is set.
7. Pulse shows notifications in the UI.
8. When release date is due, `needs_notification` is set again.

**Known Limitations**
- Google Books matching is heuristic and may miss or mis-match some volumes.
- Release dates can be incomplete or only month/year; we convert to a full date.
- Overpass rate limits can temporarily block location search requests.

**Next Steps (If Needed)**
- Verify a domain to enable Resend email delivery.
- Add smarter Google Books matching (ISBN or exact volume naming).
- Add a dedicated “Upcoming Releases” section in the Collection page.
- Add “Mark as read” / “Clear notifications” for Pulse.
