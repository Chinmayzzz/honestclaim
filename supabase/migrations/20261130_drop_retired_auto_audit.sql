-- Remove the retired auto-audit pipeline (owner approved, 30 Nov 2026).
-- It ran only for document uploads (retired 21 Nov) and was switched off; the audits table had 0 rows.
-- For the record, the dropped functions were:
--   private.queue_audit()   trigger on public.cases: when status became 'uploaded' and settings.auto_audit = 'on',
--                           inserted an audits row and POSTed to the (never deployed) "audit" Edge Function
--                           with the x-internal-token header.
--   private.retry_audits()  re-queued stuck audits rows and POSTed them again (its cron was already stopped).
drop trigger if exists cases_queue_audit on public.cases;
drop function if exists private.queue_audit();
drop function if exists private.retry_audits();
drop table if exists public.audits;
delete from private.settings where key in ('internal_token', 'auto_audit', 'auto_send');
