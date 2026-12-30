-- Profiles are visible to signed-in community members only.
-- Migration 0013 accidentally replaced the authenticated policy with a public one.
drop policy if exists "profiles_public_select" on public.user_profiles;

drop policy if exists "user_profiles_select_authenticated" on public.user_profiles;
create policy "user_profiles_select_authenticated" on public.user_profiles
for select using (auth.role() = 'authenticated');

-- Community pages show follower counts and lists to signed-in members.
drop policy if exists "user_follows_select_authenticated" on public.user_follows;
create policy "user_follows_select_authenticated" on public.user_follows
for select using (auth.role() = 'authenticated');
