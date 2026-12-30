# Local setup

## Requirements

- Node.js 18 or newer and npm
- A Supabase project with Auth enabled

## Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local` with your Supabase project URL and anon key:

```dotenv
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_SITE_URL=http://localhost:5173
```

Start the local site:

```bash
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

## Supabase database

To link the CLI and apply pending migrations:

```bash
supabase login
supabase link --project-ref PROJECT_REF
supabase db push
```

The migrations set up the app’s tables and access policies.

## Auth redirects

In Supabase Authentication URL Configuration, add the local URL and your deployed site URL to the allowed redirect URLs. Keep `VITE_SITE_URL` aligned with the URL where the app is running.

## Optional MCP server

```bash
cd mcp-server
npm install
npm run build
node dist/index.js
```
