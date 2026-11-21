// HonestClaim: ₹99 audit kit payments (Razorpay).
//
//   POST {action: "order", ref, secret}          create a Razorpay order for this case
//   POST {action: "verify", ref, secret, razorpay_order_id, razorpay_payment_id, razorpay_signature}
//                                                check the checkout signature, mark paid, return the kit link
//   POST ?webhook=1  (from Razorpay, X-Razorpay-Signature)
//                                                payment.captured / order.paid: mark the case paid even if the
//                                                customer closed the tab, and match Payment Page payments by the
//                                                "Case reference" they typed. Unmatched payments are flagged.
//
// Secrets (Supabase → Edge Functions → Secrets; the owner sets them):
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
// Until they are set, "order" answers that payments are being set up.

import { createClient } from "npm:@supabase/supabase-js@2";

const PRICE_PAISE = 9900;
const KIT_DAYS = 30;
const SITE = "https://honestclaim.in";
const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?honestclaim\.in$/,
  /^https:\/\/([a-z0-9-]+\.)?honestclaim\.pages\.dev$/,
  /^http:\/\/localhost(:\d+)?$/,
];
const KEY_ID = Deno.env.get("RAZORPAY_KEY_ID") ?? "";
const KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET") ?? "";
const WEBHOOK_SECRET = Deno.env.get("RAZORPAY_WEBHOOK_SECRET") ?? "";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

class Problem extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

const enc = new TextEncoder();
function hex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256(text: string) { return hex(await crypto.subtle.digest("SHA-256", enc.encode(text))); }
async function hmac(secret: string, text: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function token() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const REF = /^HC-[A-HJ-NP-Z2-9]{6}$/;

async function caseFor(ref: unknown, secret: unknown) {
  if (typeof ref !== "string" || !REF.test(ref) || typeof secret !== "string" || secret.length < 20) {
    throw new Problem(400, "Please run the free check again.");
  }
  const { data: c } = await db.from("cases")
    .select("id, ref, name, whatsapp, secret_hash, paid, razorpay_order_id, status")
    .eq("ref", ref).maybeSingle();
  if (!c || !c.secret_hash || !same(c.secret_hash, await sha256(secret))) throw new Problem(403, "Please run the free check again.");
  return c;
}

// Issue (or re-issue) the private kit link. Only the hash is stored.
export async function issueKit(caseId: string, base = SITE) {
  const t = token();
  const expires = new Date(Date.now() + KIT_DAYS * 24 * 3600 * 1000).toISOString();
  const { error } = await db.from("cases").update({ kit_token_hash: await sha256(t), kit_expires_at: expires }).eq("id", caseId);
  if (error) throw error;
  return `${base}/kit?t=${t}`;
}

async function markPaid(caseId: string, p: { payment_id: string; order_id: string | null; amount: number; method: string }) {
  const { data: c } = await db.from("cases").select("paid, status").eq("id", caseId).maybeSingle();
  if (!c || c.paid) return false;
  await db.from("cases").update({
    paid: true, paid_at: new Date().toISOString(), status: c.status === "report_ready" ? c.status : "paid",
    razorpay_payment_id: p.payment_id, razorpay_order_id: p.order_id, payment_method: p.method, amount_paid: p.amount,
    updated_at: new Date().toISOString(),
  }).eq("id", caseId).eq("paid", false);
  return true;
}

async function order(body: Record<string, unknown>) {
  const c = await caseFor(body.ref, body.secret);
  if (c.paid) throw new Problem(409, "This case is already paid. Message us on WhatsApp and we'll resend your kit link.");
  if (!KEY_ID || !KEY_SECRET) throw new Problem(503, "Online payment is being set up. Message us on WhatsApp and we'll send you a payment link.");
  // Reuse a recent order for this case instead of creating many.
  if (c.razorpay_order_id) {
    return { key: KEY_ID, order_id: c.razorpay_order_id, amount: PRICE_PAISE, name: c.name, contact: "+91" + c.whatsapp, ref: c.ref };
  }
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${KEY_ID}:${KEY_SECRET}`) },
    body: JSON.stringify({ amount: PRICE_PAISE, currency: "INR", receipt: c.ref, notes: { ref: c.ref } }),
  });
  const o = await res.json().catch(() => ({}));
  if (!res.ok || !o.id) { console.error("razorpay order", res.status, o?.error?.description); throw new Problem(502, "Payment could not start. Please try again in a minute."); }
  await db.from("cases").update({ razorpay_order_id: o.id }).eq("id", c.id);
  return { key: KEY_ID, order_id: o.id, amount: PRICE_PAISE, name: c.name, contact: "+91" + c.whatsapp, ref: c.ref };
}

async function verify(body: Record<string, unknown>, origin: string) {
  const c = await caseFor(body.ref, body.secret);
  const oid = String(body.razorpay_order_id || ""), pid = String(body.razorpay_payment_id || ""), sig = String(body.razorpay_signature || "");
  if (!KEY_SECRET || !oid || !pid || !sig) throw new Problem(400, "We could not confirm the payment. Message us on WhatsApp with your reference.");
  if (oid !== c.razorpay_order_id) throw new Problem(400, "This payment is for a different case. Message us on WhatsApp.");
  if (!same(await hmac(KEY_SECRET, `${oid}|${pid}`), sig)) throw new Problem(400, "We could not confirm the payment. Message us on WhatsApp with your reference.");
  await db.from("payments").upsert({ razorpay_payment_id: pid, razorpay_order_id: oid, case_id: c.id, ref_entered: c.ref, amount: PRICE_PAISE / 100, method: "website" },
    { onConflict: "razorpay_payment_id", ignoreDuplicates: true });
  await markPaid(c.id, { payment_id: pid, order_id: oid, amount: PRICE_PAISE / 100, method: "website" });
  // Send the customer back to the site they paid on (live site, or a preview while testing).
  const base = origin && !origin.startsWith("http://localhost") && ALLOWED_ORIGINS.some((r) => r.test(origin)) ? origin : SITE;
  return { kit_url: await issueKit(c.id, base) };
}

function refIn(notes: unknown) {
  if (!notes || typeof notes !== "object") return null;
  for (const v of Object.values(notes as Record<string, unknown>)) {
    const m = String(v ?? "").toUpperCase().replace(/[\s_]/g, "").replace(/^HC(?!-)/, "HC-").match(/HC-[A-HJ-NP-Z2-9]{6}/);
    if (m) return m[0];
  }
  return null;
}

async function webhook(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  if (!WEBHOOK_SECRET || !sig || !same(await hmac(WEBHOOK_SECRET, raw), sig)) return new Response("bad signature", { status: 400 });
  let ev: Record<string, any>;
  try { ev = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  if (ev.event !== "payment.captured" && ev.event !== "order.paid") return new Response("ignored", { status: 200 });
  const p = ev.payload?.payment?.entity;
  if (!p?.id) return new Response("no payment", { status: 200 });

  const amount = Number(p.amount || 0) / 100;
  const orderId: string | null = p.order_id ?? null;
  // Website orders: match by order id. Payment Page: match by the typed case reference.
  let c: { id: string; ref: string } | null = null;
  let method = "payment_page";
  if (orderId) {
    const { data } = await db.from("cases").select("id, ref").eq("razorpay_order_id", orderId).maybeSingle();
    if (data) { c = data; method = "website"; }
  }
  const typed = refIn(p.notes) ?? refIn(ev.payload?.order?.entity?.notes);
  if (!c && typed) {
    const { data } = await db.from("cases").select("id, ref").eq("ref", typed).maybeSingle();
    c = data;
  }
  const flag = !c ? "no_match" : amount + 0.5 < PRICE_PAISE / 100 ? "wrong_amount" : null;
  const { error } = await db.from("payments").insert({
    razorpay_payment_id: p.id, razorpay_order_id: orderId, case_id: c?.id ?? null, ref_entered: typed, amount, method, flag,
  });
  if (error && error.code !== "23505") throw error;           // 23505: already handled (idempotent)
  if (c && !flag) await markPaid(c.id, { payment_id: p.id, order_id: orderId, amount, method });
  return new Response("ok", { status: 200 });
}

function cors(origin: string) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.some((r) => r.test(origin)) ? origin : SITE,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "POST" && url.searchParams.has("webhook")) {
    try { return await webhook(req); } catch (e) { console.error(e); return new Response("error", { status: 500 }); }
  }
  const origin = req.headers.get("origin") ?? "";
  const h = cors(origin);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Use POST." }), { status: 405, headers: h });
  if (!ALLOWED_ORIGINS.some((r) => r.test(origin))) return new Response(JSON.stringify({ error: "Not allowed." }), { status: 403, headers: h });
  try {
    const body = await req.json();
    const out = body.action === "order" ? await order(body) : body.action === "verify" ? await verify(body, origin) : null;
    if (!out) throw new Problem(400, "Please try again.");
    return new Response(JSON.stringify(out), { status: 200, headers: h });
  } catch (e) {
    const status = e instanceof Problem ? e.status : 500;
    if (!(e instanceof Problem)) console.error(e);
    const msg = e instanceof Problem ? e.message : "Something went wrong. Please message us on WhatsApp with your reference.";
    return new Response(JSON.stringify({ error: msg }), { status, headers: h });
  }
});
