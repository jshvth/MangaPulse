# MangaPulse

MangaPulse is a manga collection and community app. Create an account, find manga through Jikan and AniList, track your collection and progress, and discover other readers.

## Features

- Supabase sign up, sign in, and persistent collection
- Manga search using Jikan with AniList fallback
- Collection status and volume progress tracking
- Profiles, collector search, and follow system
- Read-only previews of other users’ collections
- Optional bookstore lookup with OpenStreetMap and Overpass

## Quick links

- [Local setup](docs/SETUP.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Project status](docs/STATUS.md)
- [Feature index](docs/features/README.md)

## Run locally

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```dotenv
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SITE_URL=http://localhost:5173
```

Then start Vite:

```bash
npm run dev
```

The app needs a configured Supabase project. See [setup](docs/SETUP.md) and [deployment](docs/DEPLOYMENT.md).

## Repository

- `frontend/` React, Vite, TypeScript, and Tailwind app
- `supabase/` database migrations and configuration
- `mcp-server/` optional local MCP server for database and API tools
- `docs/` setup and feature documentation
