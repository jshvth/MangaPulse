-- AniList is now the sole manga metadata source in the app.
alter table public.user_mangas
  alter column source set default 'anilist';
