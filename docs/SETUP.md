**Setup**

This doc covers local development for the frontend and Supabase resources.

**Related Feature Docs**
- `docs/features/README.md`

**Prerequisites**
- Node.js 18+
- npm
- Supabase project (cloud)
- Optional: Supabase CLI

**Frontend**
1. Install deps
```bash
cd frontend
npm install
```
2. Create `frontend/.env.local`
```bash
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SITE_URL=http://localhost:5173
```
3. Run dev server
```bash
npm run dev
```

**Supabase (cloud)**
1. Log in and link the CLI to the project, then apply migrations
```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```
2. Deploy edge function
```bash
supabase functions deploy release-check
```
3. Generate a random cron secret, then set it as an Edge Function secret. Keep this value private.
```bash
openssl rand -hex 32
supabase secrets set MP_CRON_SECRET=<the-generated-value>
```
4. In Supabase SQL Editor, store `project_url`, `publishable_key`, and the same `cron_secret` in Vault as shown at the top of `supabase/cron/release_check.sql`, then run that SQL file.
5. Add your local and production URLs to Supabase Auth Redirect URLs.

**Edge Function Config**
- `MIN_DAYS_BETWEEN_CHECKS` default is 3
- `JIKAN_DELAY_MS` default is 500
- Optional: `GOOGLE_BOOKS_API_KEY` for release dates
- The cron job runs daily; the function only rechecks each manga after the configured minimum interval.

**MCP Server (optional)**
1. Install deps
```bash
cd mcp-server
npm install
```
2. Build and run
```bash
npm run build
node dist/index.js
```

**Ethereal Test Emails (optional)**
Use this to test the email flow without a verified domain.
```bash
cd mcp-server
export SUPABASE_URL=your_supabase_url
export SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
npm run send:ethereal
```
