# Project status

MangaPulse is focused on account access, personal manga collections, and community features. Release scanning and automatic notifications have been removed from the app.

## Main features

- Supabase sign up, sign in, and sign out
- Persistent collection with manga status and volume progress
- Manga search through Jikan with AniList fallback
- User profiles, profile search, follow and unfollow
- Read-only collection previews for signed-in community members
- Optional OpenStreetMap and Overpass bookstore search

## Operations

The frontend is intended for Vercel and uses Supabase for Auth and Postgres. New database migrations can be applied with `supabase db push`. There is no release-check Edge Function or cron schedule in the current app workflow.

Migrations remove old release and notification tables, unschedule any previous `release-check` cron jobs, and clear all existing user accounts and their app data for a clean start.

## Known limits

- Jikan and AniList metadata can be incomplete or inconsistent.
- OpenStreetMap Overpass servers can rate-limit or temporarily fail.
- Release dates are entered manually; they are not discovered or checked automatically.
