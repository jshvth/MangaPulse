# Supabase Setup

## Voraussetzungen

1. Supabase Account + neues Projekt anlegen.
2. Projekt-Infos notieren:
   - Project URL (z.B. https://PROJECT_REF.supabase.co)
   - Anon Key
   - Service Role Key
   - Database URL (Postgres Connection String)

## CLI (lokal)

```bash
# 1) Supabase CLI installieren (falls noch nicht vorhanden)
# https://supabase.com/docs/guides/cli

# 2) CLI authentifizieren und Projekt verlinken
supabase login
supabase link --project-ref PROJECT_REF

# 3) Migrationen pushen
supabase db push

# 4) Edge Function deployen
supabase functions deploy release-check

# 5) Secret fuer den Cron-Aufruf setzen
supabase secrets set \
  MP_CRON_SECRET=YOUR_RANDOM_CRON_SECRET

# Optional (E-Mail Notifications via Resend)
supabase secrets set \
  RESEND_API_KEY=YOUR_RESEND_KEY \
  RESEND_FROM_EMAIL='MangaPulse <noreply@deinedomain.de>'
```

## Cron Job (3-Tage-Mindestabstand je Manga)

1. Stelle sicher, dass in der Datenbank die Extensions aktiviert sind:
   - `pg_cron`
   - `pg_net`
   - `supabase_vault`

2. Store the project URL, publishable key, and same cron secret in Supabase Vault, then run `supabase/cron/release_check.sql` in the SQL Editor. Do not commit the cron secret.

The function checks the private `x-mangapulse-cron-secret` header itself. The cron job invokes it daily at 09:00 UTC. `MIN_DAYS_BETWEEN_CHECKS` defaults to 3, so each manga is only checked every three days; failed API lookups can retry on the next daily run.

