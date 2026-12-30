# Supabase setup

## Voraussetzungen

1. Ein Supabase-Projekt mit aktiviertem Auth anlegen.
2. Projekt-URL und anon key für `frontend/.env.local` bereithalten.

## CLI (lokal)

```bash
supabase login
supabase link --project-ref PROJECT_REF
supabase db push
```

Die Migrationen richten Tabellen, Trigger und Zugriffsrichtlinien ein.
