-- HonestClaim v2: free check + ₹99 self-serve audit kit (21 Nov 2026).
-- Additive only: no table, column or data is dropped.

-- 1. Cases: new statuses and fields for the check, payment and kit.
alter table public.cases drop constraint if exists cases_status_check;
alter table public.cases add constraint cases_status_check check (status = any (array[
  'awaiting_upload','uploaded','estimate_sent',          -- old concierge flow (kept for history)
  'checked',                                             -- free check completed
  'paid',                                                -- ₹99 kit paid
  'report_ready',                                        -- kit report generated
  'report_sent','closed']));
-- (Default status stays 'awaiting_upload' so the live upload form keeps working until v2
--  ships; the new check action sets status = 'checked' explicitly.)
alter table public.cases alter column secret_hash drop not null;

alter table public.cases
  add column if not exists cashless boolean,
  add column if not exists check_answers jsonb,
  add column if not exists check_result jsonb,
  add column if not exists razorpay_order_id text,
  add column if not exists razorpay_payment_id text,
  add column if not exists payment_method text,          -- 'website' | 'payment_page'
  add column if not exists amount_paid numeric,          -- what the customer paid us, ₹
  add column if not exists kit_token_hash text,
  add column if not exists kit_expires_at timestamptz,
  add column if not exists kit_inputs jsonb,
  add column if not exists kit_result jsonb,
  add column if not exists report_generated_at timestamptz,
  add column if not exists paid_notified_at timestamptz;

create unique index if not exists cases_kit_token_hash_key on public.cases (kit_token_hash) where kit_token_hash is not null;
create index if not exists cases_order_idx on public.cases (razorpay_order_id) where razorpay_order_id is not null;

-- 2. Payments seen by the Razorpay webhook (dedupe, and flag ones that match no case).
create table if not exists public.payments (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  razorpay_payment_id text not null unique,
  razorpay_order_id text,
  case_id uuid references public.cases(id) on delete set null,
  ref_entered text,
  amount numeric not null,                               -- ₹
  method text,                                           -- website | payment_page
  flag text                                              -- null = ok; no_match | wrong_amount
);
alter table public.payments enable row level security;   -- server only, like cases

-- 3. Funnel events share the cookie-free visits table.
alter table public.visits add column if not exists kind text not null default 'visit';

create or replace function public.visit_stats(p_days integer default 21)
returns table(day date, source text, visits bigint)
language sql stable security definer set search_path to 'public' as $$
  select (v.created_at at time zone 'Asia/Kolkata')::date as day, v.source, count(*) as visits
  from public.visits v
  where v.kind = 'visit'
    and v.created_at >= now() - make_interval(days => greatest(1, least(p_days, 400)))
  group by 1, 2 order by 1, 2
$$;

create or replace function public.event_stats(p_days integer default 21)
returns table(kind text, source text, n bigint)
language sql stable security definer set search_path to 'public' as $$
  select v.kind, v.source, count(*) from public.visits v
  where v.kind <> 'visit'
    and v.created_at >= now() - make_interval(days => greatest(1, least(p_days, 400)))
  group by 1, 2 order by 1, 2
$$;
revoke all on function public.event_stats(integer) from public, anon, authenticated;

-- 4. Keep the free database small.
--    The auto-audit retry job is off (auto_audit = off) but ran every 10 minutes, filling the
--    cron log. Unschedule it; it can be re-created from the earlier migration if auto-audit returns.
select cron.unschedule('retry-audits') where exists (select 1 from cron.job where jobname = 'retry-audits');

create or replace function private.cleanup()
returns void language plpgsql security definer set search_path to '' as $$
begin
  -- Free checks that were never paid: contact details and answers go after 90 days.
  delete from public.cases where status = 'checked' and paid = false and created_at < now() - interval '90 days';
  -- Kit inputs and results 12 months after payment go with the case (case purge in the Edge Function).
  -- Payment log after 12 months (Razorpay keeps the financial record).
  delete from public.payments where created_at < now() - interval '12 months';
  -- Scheduler and HTTP logs after 7 days.
  delete from cron.job_run_details where end_time < now() - interval '7 days';
end $$;

select cron.unschedule('hc-cleanup') where exists (select 1 from cron.job where jobname = 'hc-cleanup');
select cron.schedule('hc-cleanup', '45 21 * * *', 'select private.cleanup();');  -- 03:15 IST
