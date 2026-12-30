# release-check

Edge Function for scheduled release checks. The cron job invokes it daily, while
`MIN_DAYS_BETWEEN_CHECKS` (default: 3) limits each manga to one successful API
check every three days.

## Env Variablen

Pflicht:
- Supabase-injected project URL and server secret key
- `MP_CRON_SECRET` (shared only with the Vault-backed cron request)

Optional:
- `JIKAN_BASE_URL` (Default: https://api.jikan.moe/v4)
- `JIKAN_DELAY_MS` (Default: 500)
- `MIN_DAYS_BETWEEN_CHECKS` (Default: 3)
- `GOOGLE_BOOKS_BASE_URL` (Default: https://www.googleapis.com/books/v1)
- `GOOGLE_BOOKS_API_KEY` (not required)
- `GOOGLE_BOOKS_MAX_RESULTS` (Default: 10)
- `NOTIFICATION_BATCH_LIMIT` (Default: 200)
- `RESEND_API_KEY` (aktiviert E-Mail Versand)
- `RESEND_FROM_EMAIL` (z.B. "MangaPulse <noreply@deinedomain.de>")
- `RESEND_BASE_URL` (Default: https://api.resend.com)

## Ablauf

1. Manga aus `user_mangas` laden und zuletzt erfolgreiche Pruefung beachten.
2. Jikan und AniList fuer bekannte Baende abfragen.
3. Neue Baende und optionale Google-Books-Termine in `manga_releases` speichern.
4. Neue erkannte Baende in `notification_queue` vormerken.
5. Faellige Termine fuer Pulse markieren.
6. E-Mails via Resend senden, wenn die beiden Resend-Secrets gesetzt sind.

Platform JWT verification is disabled for this function because the project uses
publishable keys. The handler accepts only POST requests with the matching
`x-mangapulse-cron-secret` header.
