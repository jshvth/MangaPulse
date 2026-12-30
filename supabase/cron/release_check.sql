-- Invoke the release-check Edge Function daily; it gates each manga to 3 days.
-- Store the two real project values in Vault before running this file.

-- Run these once in the Supabase SQL Editor, replacing all values:
-- select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co', 'project_url');
-- select vault.create_secret('YOUR_PUBLISHABLE_KEY', 'publishable_key');
-- select vault.create_secret('YOUR_RANDOM_CRON_SECRET', 'cron_secret');

-- The function has platform JWT verification disabled and checks this private
-- header itself. Keep cron_secret identical to the MP_CRON_SECRET function secret.
-- Remove earlier schedules before creating the current one.
select cron.unschedule(jobid)
from cron.job
where jobname in (
  'release-check-every-5-days',
  'release-check-every-3-days',
  'release-check-daily-gate'
);

-- Check once a day. MIN_DAYS_BETWEEN_CHECKS in the function gates each manga
-- to a minimum of 3 days and lets failed API lookups retry the following day.
select
  cron.schedule(
    'release-check-daily-gate',
    '0 9 * * *',
    $$
    select
      net.http_post(
          url:= (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/release-check',
          headers:=jsonb_build_object(
            'Content-type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'publishable_key'),
            'x-mangapulse-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
          ),
          body:=concat('{"invoked_at": "', now(), '"}')::jsonb
      ) as request_id;
    $$
  );
