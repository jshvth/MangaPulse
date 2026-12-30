-- Upserting the volume checklist uses UPDATE when a volume already exists.
create policy "user_manga_volumes_update_own" on public.user_manga_volumes
for update
using (
  exists (
    select 1 from public.user_mangas um
    where um.id = user_manga_volumes.user_manga_id
      and um.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.user_mangas um
    where um.id = user_manga_volumes.user_manga_id
      and um.user_id = auth.uid()
  )
);
