-- Website text editing (admin version of bennorbom.github.io).
-- Run once in the Supabase project (the same one Prosect accounts use):
--   Dashboard → SQL Editor → New query → paste this file → Run.
-- Safe to run again.
--
-- public.site_content  one row with the published text edits; anyone can read it (the site loads it on every page),
--                      only site admins can change it.
-- public.site_admins   who may edit: add your account with the statement at the end.
-- public.site_content_history  every earlier version, kept automatically (not readable from the website).

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.site_admins enable row level security;
drop policy if exists "see own admin row" on public.site_admins;
create policy "see own admin row" on public.site_admins for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.site_admins from anon, authenticated;
grant select on public.site_admins to authenticated;

create table if not exists public.site_content (
  id         int primary key default 1 check (id = 1),
  edits      jsonb       not null default '{"text": {}}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.site_content enable row level security;
drop policy if exists "anyone reads the site text" on public.site_content;
drop policy if exists "admins change the site text" on public.site_content;
create policy "anyone reads the site text" on public.site_content for select to anon, authenticated using (true);
create policy "admins change the site text" on public.site_content for update to authenticated
  using (exists (select 1 from public.site_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.site_admins a where a.user_id = (select auth.uid())));
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant update (edits, updated_at, updated_by) on public.site_content to authenticated;

insert into public.site_content (id) values (1) on conflict (id) do nothing;

create table if not exists public.site_content_history (
  id       bigint generated always as identity primary key,
  edits    jsonb not null,
  saved_at timestamptz not null default now(),
  saved_by uuid
);
alter table public.site_content_history enable row level security; -- no policies: only the dashboard can read it
revoke all on public.site_content_history from anon, authenticated;

create or replace function public.site_content_keep_history() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.site_content_history (edits, saved_at, saved_by) values (old.edits, old.updated_at, old.updated_by);
  return new;
end $$;
revoke all on function public.site_content_keep_history() from public, anon, authenticated;

drop trigger if exists site_content_keep_history on public.site_content;
create trigger site_content_keep_history before update on public.site_content
  for each row execute function public.site_content_keep_history();

-- Make your account a site admin (create the account first, on /admin/ or in the Prosect app, and confirm the email).
-- Replace the address with yours:
insert into public.site_admins (user_id)
select id from auth.users where email = 'YOUR-EMAIL@example.com'
on conflict (user_id) do nothing;

-- To undo a bad publish: look at public.site_content_history in Table Editor, then
--   update public.site_content set edits = (select edits from public.site_content_history where id = <id>) where id = 1;
