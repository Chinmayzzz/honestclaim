-- Defence in depth (30 Nov 2026): the browser never reads or writes tables directly.
-- All access goes through Edge Functions using the service role, so the public roles
-- need no table privileges at all. RLS (enabled, no policies) already blocks them;
-- this removes the grants too. Undo with: grant select, insert, update, delete on ... to anon, authenticated;
revoke all on table public.cases, public.payments, public.audits, public.visits from anon, authenticated;
