// HonestClaim: owner-only case dashboard API.
//
// Every request must carry the owner's Supabase sign-in token. The function checks
// the token with Supabase Auth, then checks the email against private.settings
// "admin_emails". Only then does it read or change cases with the service role.
//
//   POST {action: "list"}                       all cases, newest first, plus visits per day and source (21 days)
//   POST {action: "files", id}                  file names with 10-minute view links
//   POST {action: "update", id, fields}         change tracking fields
//   POST {action: "delete", id}                 delete a case and its files (data requests)
//   POST {action: "kit_link", id}               (re)issue the private kit link for a paid case, to send on WhatsApp

import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "claim-documents";
const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?honestclaim\.in$/,
  /^https:\/\/([a-z0-9-]+\.)?honestclaim\.pages\.dev$/,
  /^http:\/\/localhost(:\d+)?$/,
];
const STATUSES = ["awaiting_upload", "uploaded", "estimate_sent", "checked", "paid", "report_ready", "report_sent", "closed"];
const KIT_DAYS = 30;
const OUTCOMES = ["", "pending", "recovered_full", "recovered_part", "rejected", "not_pursued", "no_case"];
const EDITABLE: Record<string, "text" | "num" | "bool" | "time" | "list" | "status" | "outcome"> = {
  status: "status",
  outcome: "outcome",
  notes: "text",
  deduction_types: "list",
  amount_claimed: "num",
  amount_paid_by_insurer: "num",
  amount_recoverable: "num",
  amount_recovered: "num",
  paid: "bool",
  estimate_sent_at: "time",
  paid_at: "time",
  report_sent_at: "time",
};
const COLUMNS =
  "id, ref, created_at, name, whatsapp, insurer, claim_type, status, file_count, uploaded_at, delete_after, files_deleted_at, deduction_types, amount_claimed, amount_paid_by_insurer, amount_recoverable, amount_recovered, paid, paid_at, estimate_sent_at, report_sent_at, outcome, notes, updated_at, source, campaign, cashless, check_result, payment_method, amount_paid, razorpay_payment_id, kit_expires_at, report_generated_at, kit_result";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

class Problem extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function cors(origin: string) {
  const ok = ALLOWED_ORIGINS.some((r) => r.test(origin));
  return {
    "Access-Control-Allow-Origin": ok ? origin : "https://honestclaim.in",
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

async function owner(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) throw new Problem("Sign in first.", 401);
  const { data, error } = await db.auth.getUser(token);
  const user = data?.user;
  if (error || !user?.email || !user.email_confirmed_at) throw new Problem("Sign in again.", 401);
  const { data: ok } = await db.rpc("admin_check", { p_email: user.email });
  if (ok !== true) throw new Problem("This account does not have access.", 403);
  return user.email;
}

function clean(fields: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields || {})) {
    const kind = EDITABLE[k];
    if (!kind) continue;
    if (v === null || v === "") {
      out[k] = kind === "list" ? [] : kind === "bool" ? false : kind === "status" ? undefined : null;
      if (out[k] === undefined) delete out[k];
      continue;
    }
    if (kind === "num") {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 1e9) throw new Problem(`${k} must be an amount in rupees.`);
      out[k] = Math.round(n * 100) / 100;
    } else if (kind === "bool") out[k] = v === true;
    else if (kind === "time") {
      const t = new Date(String(v));
      if (isNaN(t.getTime())) throw new Problem(`${k} is not a date.`);
      out[k] = t.toISOString();
    } else if (kind === "list") {
      if (!Array.isArray(v)) throw new Problem(`${k} must be a list.`);
      out[k] = v.map((x) => String(x).trim().slice(0, 60)).filter(Boolean).slice(0, 20);
    } else if (kind === "status") {
      if (!STATUSES.includes(String(v))) throw new Problem("Unknown status.");
      out[k] = v;
    } else if (kind === "outcome") {
      if (!OUTCOMES.includes(String(v))) throw new Problem("Unknown outcome.");
      out[k] = v || null;
    } else out[k] = String(v).slice(0, 4000);
  }
  out.updated_at = new Date().toISOString();
  return out;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function handle(body: Record<string, unknown>) {
  const id = String(body.id || "");
  if (body.action !== "list" && !UUID.test(id)) throw new Problem("Unknown case.");

  if (body.action === "list") {
    const { data, error } = await db.from("cases").select(COLUMNS).order("created_at", { ascending: false }).limit(1000);
    if (error) throw new Problem("Could not load cases.", 500);
    const { data: visits } = await db.rpc("visit_stats", { p_days: 21 });
    const { data: events } = await db.rpc("event_stats", { p_days: 21 });
    const { data: payments } = await db.from("payments").select("created_at, razorpay_payment_id, ref_entered, amount, method, flag, case_id")
      .order("created_at", { ascending: false }).limit(200);
    return { cases: data, visits: visits ?? [], events: events ?? [], payments: payments ?? [] };
  }

  if (body.action === "files") {
    const { data: objs, error } = await db.storage.from(BUCKET).list(id, { limit: 100, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Problem("Could not list files.", 500);
    const files = [];
    for (const o of objs || []) {
      if (!o.id) continue; // skip folder placeholders
      const path = `${id}/${o.name}`;
      const { data: s } = await db.storage.from(BUCKET).createSignedUrl(path, 600);
      files.push({ name: o.name, size: o.metadata?.size ?? null, url: s?.signedUrl ?? null });
    }
    return { files };
  }

  if (body.action === "update") {
    const fields = clean(body.fields as Record<string, unknown>);
    const { data, error } = await db.from("cases").update(fields).eq("id", id).select(COLUMNS).maybeSingle();
    if (error || !data) throw new Problem("Could not save.", 500);
    return { case: data };
  }

  if (body.action === "kit_link") {
    const { data: c } = await db.from("cases").select("paid").eq("id", id).maybeSingle();
    if (!c?.paid) throw new Problem("Mark the case paid first.");
    const a = new Uint8Array(24);
    crypto.getRandomValues(a);
    const t = btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    const hash = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const expires = new Date(Date.now() + KIT_DAYS * 24 * 3600 * 1000).toISOString();
    const { error } = await db.from("cases").update({ kit_token_hash: hash, kit_expires_at: expires }).eq("id", id);
    if (error) throw new Problem("Could not create the link.", 500);
    return { kit_url: `https://honestclaim.in/kit?t=${t}`, expires_at: expires };
  }

  if (body.action === "delete") {
    const { data: objs } = await db.storage.from(BUCKET).list(id, { limit: 100 });
    const paths = (objs || []).filter((o) => o.id).map((o) => `${id}/${o.name}`);
    if (paths.length) {
      const { error } = await db.storage.from(BUCKET).remove(paths);
      if (error) throw new Problem("Could not delete the files.", 500);
    }
    const { error } = await db.from("cases").delete().eq("id", id);
    if (error) throw new Problem("Could not delete the case.", 500);
    return { deleted: true };
  }

  throw new Problem("Unknown action.");
}

Deno.serve(async (req) => {
  const headers = { ...cors(req.headers.get("origin") || ""), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Use POST." }), { status: 405, headers });
  try {
    await owner(req);
    const body = await req.json().catch(() => ({}));
    return new Response(JSON.stringify(await handle(body)), { status: 200, headers });
  } catch (e) {
    const status = e instanceof Problem ? e.status : 500;
    const message = e instanceof Problem ? e.message : "Something went wrong.";
    if (!(e instanceof Problem)) console.error(e);
    return new Response(JSON.stringify({ error: message }), { status, headers });
  }
});
