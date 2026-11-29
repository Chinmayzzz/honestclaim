// HonestClaim: one Edge Function for the upload flow.
//
//   POST {action: "create", ...}   check the form, record the case, return one-time
//                                  upload links (valid 2 hours) for each file
//   POST {action: "complete", ...} confirm the files arrived; mark the case uploaded
//   POST {action: "check", ...}    free check: tap answers in, instant verdicts out; records
//                                  the case (status "checked") and returns its reference and a
//                                  secret the browser keeps to start payment for this case
//   POST {action: "event", ...}    funnel event (check_start, check_step, checkout_open), counted like a visit
//   POST {action: "visit", ...}    count one visit: page, where the visitor came from,
//                                  phone or computer. No IP, cookies or identifiers.
//   POST {action: "purge"}         daily job: delete documents past their 29 days,
//                                  abandoned uploads after 7 days, cases after 12 months
//
// The website never holds a secret key. The service role key below is provided to
// Edge Functions by Supabase and stays on the server.

import { createClient } from "npm:@supabase/supabase-js@2";
import { cleanAnswers, runCheck } from "./check.ts";

const BUCKET = "claim-documents";
const CONSENT_VERSION = "2026-11-14";
const CHECK_CONSENT_VERSION = "2026-11-21";
const MAX_FILE = 10 * 1024 * 1024; // 10 MB, matches the bucket limit
const MAX_PER_KIND = 10;
const KINDS = ["letter", "bill", "policy"] as const;
const TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};
const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?honestclaim\.in$/,
  /^https:\/\/([a-z0-9-]+\.)?honestclaim\.pages\.dev$/,
  /^http:\/\/localhost(:\d+)?$/,
];

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

function originOk(origin: string) {
  return ALLOWED_ORIGINS.some((r) => r.test(origin));
}

function headers(origin: string) {
  return {
    "Access-Control-Allow-Origin": originOk(origin) ? origin : "https://honestclaim.in",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, x-purge-token",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

function reply(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes: number) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Case reference people can read out on WhatsApp: no 0/O or 1/I.
function newRef() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const a = new Uint8Array(6);
  crypto.getRandomValues(a);
  return "HC-" + Array.from(a).map((b) => letters[b % letters.length]).join("");
}

function cleanText(v: unknown, min: number, max: number) {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  return t.length >= min && t.length <= max ? t : null;
}

function cleanWhatsapp(v: unknown) {
  if (typeof v !== "string") return null;
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

const SOURCE = /^[a-z0-9_.-]{1,40}$/;
function cleanSource(v: unknown) {
  return typeof v === "string" && SOURCE.test(v) ? v : null;
}
function cleanCampaign(v: unknown) {
  return typeof v === "string" && /^[a-z0-9_.-]{1,60}$/.test(v) ? v : null;
}

class Problem extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function create(body: Record<string, unknown>) {
  if (body.website) throw new Problem(400, "Please try again.");
  const name = cleanText(body.name, 2, 80);
  if (!name) throw new Problem(400, "Enter your name.");
  const whatsapp = cleanWhatsapp(body.whatsapp);
  if (!whatsapp) throw new Problem(400, "Enter a 10-digit Indian mobile number for WhatsApp.");
  const insurer = cleanText(body.insurer, 2, 80);
  if (!insurer) throw new Problem(400, "Enter your insurer's name.");
  const claimType = body.claim_type;
  if (claimType !== "short_paid" && claimType !== "rejected") throw new Problem(400, "Choose whether the claim was short-paid or rejected.");
  if (body.consent !== true || body.consent_version !== CONSENT_VERSION) throw new Problem(400, "Please tick the consent box to continue.");

  const files = Array.isArray(body.files) ? body.files : [];
  const counts: Record<string, number> = { letter: 0, bill: 0, policy: 0 };
  for (const f of files) {
    if (!f || typeof f !== "object") throw new Problem(400, "Please choose your files again.");
    const { kind, type, size } = f as Record<string, unknown>;
    if (!KINDS.includes(kind as typeof KINDS[number])) throw new Problem(400, "Please choose your files again.");
    if (typeof type !== "string" || !TYPES[type]) throw new Problem(400, "Files must be PDFs or photos (JPG, PNG, WEBP or HEIC).");
    if (typeof size !== "number" || size <= 0 || size > MAX_FILE) throw new Problem(400, "Each file must be under 10 MB.");
    counts[kind as string]++;
  }
  for (const k of KINDS) {
    if (counts[k] === 0) throw new Problem(400, "Add at least one file for each of the three documents.");
    if (counts[k] > MAX_PER_KIND) throw new Problem(400, "Up to 10 files per document, please.");
  }

  // Limits: 3 cases per number per day, 300 cases a day overall.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const mine = await admin.from("cases").select("id", { count: "exact", head: true })
    .eq("whatsapp", whatsapp).gte("created_at", since);
  if ((mine.count ?? 0) >= 3) throw new Problem(429, "We have already received three claims from this number today. Message us on WhatsApp if you need to send more.");
  const all = await admin.from("cases").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((all.count ?? 0) >= 300) throw new Problem(429, "We are receiving a lot of claims today. Please try again tomorrow, or message us on WhatsApp.");

  const secret = randomHex(24);
  let row: { id: string; ref: string } | null = null;
  for (let i = 0; i < 4 && !row; i++) {
    const { data, error } = await admin.from("cases").insert({
      ref: newRef(), name, whatsapp, insurer, claim_type: claimType,
      consent_version: CONSENT_VERSION, secret_hash: await sha256(secret),
      source: cleanSource(body.source), campaign: cleanCampaign(body.campaign),
    }).select("id, ref").single();
    if (!error) row = data;
    else if (error.code !== "23505") throw error; // 23505: duplicate ref, try another
  }
  if (!row) throw new Error("could not create a case reference");

  const seen: Record<string, number> = { letter: 0, bill: 0, policy: 0 };
  const uploads = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i] as { kind: string; type: string };
    seen[f.kind]++;
    const path = `${row.id}/${f.kind}-${seen[f.kind]}.${TYPES[f.type]}`;
    const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error) throw error;
    uploads.push({ index: i, path, url: data.signedUrl });
  }
  return { ref: row.ref, id: row.id, secret, uploads };
}

async function complete(body: Record<string, unknown>) {
  const id = typeof body.id === "string" ? body.id : "";
  const secret = typeof body.secret === "string" ? body.secret : "";
  if (!/^[0-9a-f-]{36}$/.test(id) || !secret) throw new Problem(400, "Please try again.");
  const { data: c } = await admin.from("cases").select("id, ref, secret_hash, status").eq("id", id).maybeSingle();
  if (!c || c.secret_hash !== await sha256(secret)) throw new Problem(403, "Please try again.");
  const { data: objs, error } = await admin.storage.from(BUCKET).list(id, { limit: 100 });
  if (error) throw error;
  const count = (objs ?? []).filter((o) => o.name && o.id).length;
  if (count === 0) throw new Problem(400, "Your files did not arrive. Please try again.");
  await admin.from("cases").update({ status: "uploaded", file_count: count, uploaded_at: new Date().toISOString() })
    .eq("id", id).eq("status", "awaiting_upload");
  return { ref: c.ref, file_count: count };
}

async function limits(whatsapp: string) {
  // 3 cases per number per day, 300 a day overall.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const mine = await admin.from("cases").select("id", { count: "exact", head: true })
    .eq("whatsapp", whatsapp).gte("created_at", since);
  if ((mine.count ?? 0) >= 3) throw new Problem(429, "You have already done three checks from this number today. Message us on WhatsApp if you need another.");
  const all = await admin.from("cases").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((all.count ?? 0) >= 300) throw new Problem(429, "We are getting a lot of checks today. Please try again tomorrow, or message us on WhatsApp.");
}

async function check(body: Record<string, unknown>) {
  if (body.website) throw new Problem(400, "Please try again.");
  const name = cleanText(body.name, 2, 80);
  if (!name) throw new Problem(400, "Enter your name.");
  const whatsapp = cleanWhatsapp(body.whatsapp);
  if (!whatsapp) throw new Problem(400, "Enter a 10-digit Indian mobile number for WhatsApp.");
  const insurer = cleanText(body.insurer, 2, 80);
  if (!insurer) throw new Problem(400, "Enter your insurer's name.");
  if (body.consent !== true || body.consent_version !== CHECK_CONSENT_VERSION) throw new Problem(400, "Please tick the consent box to continue.");
  const answers = cleanAnswers((body.answers ?? {}) as Record<string, unknown>);
  if (typeof answers === "string") throw new Problem(400, answers);
  await limits(whatsapp);

  const result = runCheck(answers);
  const secret = randomHex(24);
  let row: { id: string; ref: string } | null = null;
  for (let i = 0; i < 4 && !row; i++) {
    const { data, error } = await admin.from("cases").insert({
      ref: newRef(), name, whatsapp, insurer, claim_type: answers.claim_type, status: "checked",
      consent_version: CHECK_CONSENT_VERSION, secret_hash: await sha256(secret),
      cashless: answers.cashless, check_answers: answers, check_result: result,
      deduction_types: answers.items, amount_claimed: answers.bill, amount_paid_by_insurer: answers.paid,
      source: cleanSource(body.source), campaign: cleanCampaign(body.campaign),
    }).select("id, ref").single();
    if (!error) row = data;
    else if (error.code !== "23505") throw error;
  }
  if (!row) throw new Error("could not create a case reference");
  return { ref: row.ref, secret, result };
}

const EVENTS = ["check_start", "check_step", "checkout_open"];
// check_step records which screen of the free check was reached, as /check#<step>.
const STEPS = ["type", "amounts", "items", "reason", "contact"];
async function event(body: Record<string, unknown>, origin: string) {
  if (!origin || !EVENTS.includes(String(body.kind))) return { ok: false };
  if (body.kind === "check_step" && !STEPS.includes(String(body.step))) return { ok: false };
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await admin.from("visits").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= 50000) return { ok: true };
  await admin.from("visits").insert({ kind: String(body.kind), source: cleanSource(body.source) ?? "direct",
    campaign: cleanCampaign(body.campaign), path: body.kind === "check_step" ? `/check#${body.step}` : "/check" });
  return { ok: true };
}

async function visit(body: Record<string, unknown>, origin: string) {
  if (!origin) return { ok: false };
  const path = typeof body.path === "string" && /^\/[A-Za-z0-9\/._-]{0,80}$/.test(body.path) ? body.path : "/";
  const device = body.device === "mobile" || body.device === "desktop" ? body.device : null;
  // Safety cap: ignore anything beyond 50,000 visits a day.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await admin.from("visits").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= 50000) return { ok: true };
  const { error } = await admin.from("visits").insert({
    source: cleanSource(body.source) ?? "direct", campaign: cleanCampaign(body.campaign), path, device,
  });
  if (error) throw error;
  return { ok: true };
}

async function removeFolder(id: string) {
  const { data } = await admin.storage.from(BUCKET).list(id, { limit: 100 });
  const paths = (data ?? []).map((o) => `${id}/${o.name}`);
  if (paths.length) await admin.storage.from(BUCKET).remove(paths);
  return paths.length;
}

async function purge(req: Request) {
  const token = req.headers.get("x-purge-token") ?? "";
  const { data: ok } = await admin.rpc("check_purge_token", { token });
  if (ok !== true) throw new Problem(403, "Not allowed.");
  const now = new Date().toISOString();
  let files = 0, cases = 0;

  // Documents past their 29 days.
  const { data: due } = await admin.from("cases").select("id").lt("delete_after", now).is("files_deleted_at", null).limit(500);
  for (const c of due ?? []) {
    files += await removeFolder(c.id);
    await admin.from("cases").update({ files_deleted_at: now }).eq("id", c.id);
  }

  // Abandoned forms (never finished uploading) after 7 days, with any partial files.
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const { data: stale } = await admin.from("cases").select("id").eq("status", "awaiting_upload").lt("created_at", weekAgo).limit(500);
  for (const c of stale ?? []) {
    files += await removeFolder(c.id);
    await admin.from("cases").delete().eq("id", c.id);
    cases++;
  }

  // Case records (contact details and case summary) after 12 months.
  const yearAgo = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString();
  const { data: old } = await admin.from("cases").select("id").lt("created_at", yearAgo).limit(500);
  for (const c of old ?? []) {
    files += await removeFolder(c.id);
    await admin.from("cases").delete().eq("id", c.id);
    cases++;
  }
  // Visit counts after 12 months.
  await admin.from("visits").delete().lt("created_at", yearAgo);
  return { files_deleted: files, cases_deleted: cases };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
  if (req.method !== "POST") return reply({ error: "Use POST." }, 405, origin);
  if (origin && !originOk(origin)) return reply({ error: "Not allowed." }, 403, origin);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Please try again." }, 400, origin); }

  try {
    if (body.action === "create") return reply(await create(body), 200, origin);
    if (body.action === "complete") return reply(await complete(body), 200, origin);
    if (body.action === "check") return reply(await check(body), 200, origin);
    if (body.action === "event") return reply(await event(body, origin), 200, origin);
    if (body.action === "visit") return reply(await visit(body, origin), 200, origin);
    if (body.action === "purge") return reply(await purge(req), 200, origin);
    return reply({ error: "Please try again." }, 400, origin);
  } catch (e) {
    if (e instanceof Problem) return reply({ error: e.message }, e.status, origin);
    console.error(e);
    return reply({ error: "Something went wrong on our side. Please try again, or message us on WhatsApp." }, 500, origin);
  }
});
