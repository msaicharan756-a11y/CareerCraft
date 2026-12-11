create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title varchar(160) not null default 'My Resume',
  full_name varchar(160) not null,
  email varchar(190) not null,
  phone varchar(40) not null default '',
  location varchar(160) not null default '',
  summary text not null default '',
  education text not null default '',
  experience text not null default '',
  skills text not null default '',
  projects text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_title varchar(160) not null,
  company varchar(160) not null,
  content text not null,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists resumes_set_updated_at on public.resumes;
create trigger resumes_set_updated_at
before update on public.resumes
for each row execute function public.set_updated_at();

alter table public.resumes enable row level security;
alter table public.cover_letters enable row level security;

revoke all on table public.resumes from public, anon, authenticated;
revoke all on table public.cover_letters from public, anon, authenticated;
grant select, insert, update, delete on table public.resumes to authenticated;
grant select, insert, update, delete on table public.cover_letters to authenticated;

drop policy if exists "Users manage their own resumes" on public.resumes;
create policy "Users manage their own resumes"
on public.resumes
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own cover letters" on public.cover_letters;
create policy "Users manage their own cover letters"
on public.cover_letters
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
