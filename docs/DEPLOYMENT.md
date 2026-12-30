# Deployment

MangaPulse uses Vercel for the frontend and Supabase for authentication and data.

## Vercel

- Root Directory: `frontend`
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`

Set these environment variables in the Vercel project:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SITE_URL` (the deployed site URL, used for auth redirects)

After changing environment variables, redeploy the frontend.

## Supabase

Link the CLI to the project and apply any new migrations:

```bash
supabase login
supabase link --project-ref PROJECT_REF
supabase db push
```

In Supabase Authentication URL Configuration, set the deployed site as the Site URL and add local and deployed URLs to the allowed redirect URLs. Auth, collection storage, profiles, and community features use the Supabase project configured in the frontend environment.

Manga metadata comes from Jikan and AniList. Bookstore search uses OpenStreetMap and Overpass without a paid API key.
