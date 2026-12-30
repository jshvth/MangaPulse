# Architecture

MangaPulse is a React frontend backed by Supabase. Users sign in, search for manga, maintain a collection, and find other collectors through profiles and follows.

## Main pieces

- `frontend/`: React, Vite, TypeScript, Tailwind, Supabase client
- `supabase/migrations/`: database schema, triggers, and row-level access policies
- `mcp-server/`: optional local MCP tools for database and API workflows
- `docs/`: setup and feature documentation

## Data flow

1. Supabase Auth manages accounts and sessions.
2. The frontend searches Jikan and uses AniList as a fallback source.
3. Signed-in users save manga and volume progress in their Supabase collection.
4. Profiles and follow relationships support community discovery and read-only public shelf previews.
6. Bookstore lookup queries OpenStreetMap and Overpass from the frontend.

## Data

The main app tables include `user_mangas`, `user_profiles`, `user_follows`, and `user_manga_volumes`.

## External services

- Jikan API (MyAnimeList data)
- AniList GraphQL
- OpenStreetMap + Overpass for bookstore lookup
- Supabase Auth and Postgres
