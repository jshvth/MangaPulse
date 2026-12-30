**Deployment**

This project is designed for Vercel (frontend) + Supabase (backend).

**Related Feature Docs**
- `docs/features/README.md`

**Vercel**
- Root Directory: `frontend`
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`

**Vercel Environment Variables**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- No API key required for the OpenStreetMap bookstore search
- `VITE_SITE_URL` (your Vercel URL, used for auth email redirects)
  - Example: `https://manga-pulse-liart.vercel.app`

After setting variables, trigger a new deploy.

**Supabase**
- Migrations live in `supabase/migrations/`
- Edge function lives in `supabase/functions/release-check/`
- Cron schedule SQL in `supabase/cron/release_check.sql`
- Apply pending migrations and deploy the Edge Function after linking the Supabase CLI to the project.
- Set a random `MP_CRON_SECRET` Edge Function secret. Store the same value, the project URL, and the publishable key in Supabase Vault, then run `supabase/cron/release_check.sql`.
- Platform JWT verification is disabled for this function; its handler checks the private cron header itself.
- Data sources: Jikan + AniList
- Optional: `GOOGLE_BOOKS_API_KEY` (release date lookup)
 - Auth: add your Vercel URL to **Redirect URLs** in Supabase Auth settings

**Notes**
- The frontend expects Supabase auth to be enabled.
- Release scans run on the cron schedule and populate `manga_releases`.
- The function enforces `MIN_DAYS_BETWEEN_CHECKS` to avoid accidental re-runs.
