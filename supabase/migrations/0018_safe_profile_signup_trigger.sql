-- Keep profile creation reliable after email signup while limiting the
-- privileged function to the row supplied by the auth.users trigger.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (user_id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(coalesce(new.raw_user_meta_data->>'display_name', '')), ''),
      nullif(
        trim(
          coalesce(new.raw_user_meta_data->>'first_name', '') || ' ' ||
          coalesce(new.raw_user_meta_data->>'last_name', '')
        ),
        ''
      )
    )
  )
  on conflict (user_id) do nothing;

  return new;
exception when others then
  -- Do not fail account creation if profile metadata cannot be saved.
  return new;
end;
$$;
