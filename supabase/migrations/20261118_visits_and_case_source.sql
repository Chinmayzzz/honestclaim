-- Cookie-free visit counter and per-case source (applied 18 Nov 2026).
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source text not null default 'direct',
  campaign text,
  path text not null default '/',
  device text
);
alter table public.visits enable row level security;
revoke all on public.visits from anon, authenticated;
create index if not exists visits_created_at_idx on public.visits (created_at);

alter table public.cases add column if not exists source text, add column if not exists campaign text;

create or replace function public.visit_stats(p_days int default 21)
returns table(day date, source text, visits bigint)
language sql stable security definer set search_path = public as $$
  select (v.created_at at time zone 'Asia/Kolkata')::date as day, v.source, count(*) as visits
  from public.visits v
  where v.created_at >= now() - make_interval(days => greatest(1, least(p_days, 400)))
  group by 1, 2 order by 1, 2
$$;
revoke all on function public.visit_stats(int) from public, anon, authenticated;
grant execute on function public.visit_stats(int) to service_role;
