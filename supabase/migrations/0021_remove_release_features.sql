-- Remove the unused release tracking and notification schema.
-- This project has no release data to retain.
drop table if exists public.notification_queue cascade;
drop table if exists public.manga_releases cascade;

alter table public.user_mangas
  drop column if exists needs_notification,
  drop column if exists last_checked_at,
  drop column if exists last_notified_at;
