// HonestClaim: the ₹99 self-serve audit kit.
//
//   POST {action: "load", t}              case basics, saved inputs and last result for this kit link
//   POST {action: "generate", t, inputs}  save inputs, run the engine, save and return the report + letter
//   POST {action: "preview", t, inputs}   run the engine without saving; live totals while the customer types
//
// t is the private kit token from the link /kit?t=...; only its SHA-256 is stored, it expires
// after 30 days and works only for a paid case.

import { createClient } from "npm:@supabase/supabase-js@2";
import { cleanInputs, run, NP_ITEMS, EXCLUSIONS_NOT_ALLOWED } from "./engine.ts";

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?honestclaim\.in$/,
  /^https:\/\/([a-z0-9-]+\.)?honestclaim\.pages\.dev$/,
  /^http:\/\/localhost(:\d+)?$/,
];
const MAX_INPUT = 24_000; // bytes of JSON; keeps rows small on the free database

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

class Problem extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function kitCase(t: unknown) {
  if (typeof t !== "string" || !/^[A-Za-z0-9_-]{20,64}$/.test(t)) throw new Problem(403, "This kit link is not valid. Message us on WhatsApp and we'll send a new one.");
  const { data: c } = await db.from("cases")
    .select("id, ref, name, whatsapp, insurer, claim_type, cashless, paid, kit_expires_at, kit_inputs, kit_result, check_answers")
    .eq("kit_token_hash", await sha256(t)).maybeSingle();
  if (!c || !c.paid) throw new Problem(403, "This kit link is not valid. Message us on WhatsApp and we'll send a new one.");
  if (!c.kit_expires_at || new Date(c.kit_expires_at) < new Date()) throw new Problem(410, "This kit link has expired. Message us on WhatsApp and we'll send a new one.");
  return c;
}

function fill(text: string, insurer: string) { return text.replaceAll("{insurer}", insurer); }

async function handle(body: Record<string, unknown>) {
  const c = await kitCase(body.t);
  if (body.action === "load") {
    return {
      ref: c.ref, name: c.name, whatsapp: c.whatsapp, insurer: c.insurer, claim_type: c.claim_type, cashless: c.cashless,
      check: c.check_answers ?? null, inputs: c.kit_inputs ?? null, result: c.kit_result ?? null,
      expires_at: c.kit_expires_at,
      lists: {
        items: Object.entries(NP_ITEMS).map(([k, v]) => ({ key: k, label: v.label, when: v.when ?? null })),
        exclusions: Object.entries(EXCLUSIONS_NOT_ALLOWED).map(([k, v]) => ({ key: k, label: v })),
      },
    };
  }
  if (body.action === "preview") {
    const raw = body.inputs;
    if (!raw || typeof raw !== "object" || JSON.stringify(raw).length > MAX_INPUT) throw new Problem(400, "Please check the details and try again.");
    const r = run(cleanInputs(raw as Record<string, any>, c.claim_type));
    return {
      preview: {
        totals: r.totals, bill_total: r.bill_total, paid: r.paid, deducted: r.deducted, worth_challenging: r.worth_challenging,
        rows: r.rows.map((x) => ({ label: x.label, amount: x.amount, verdict: x.verdict, recoverable: x.recoverable })),
      },
    };
  }
  if (body.action === "generate") {
    const raw = body.inputs;
    if (!raw || typeof raw !== "object" || JSON.stringify(raw).length > MAX_INPUT) throw new Problem(400, "Please check the details and try again.");
    const inputs = cleanInputs(raw as Record<string, any>, c.claim_type);
    if (!inputs.details.phone) inputs.details.phone = "+91 " + c.whatsapp;
    if (c.claim_type === "rejected" && !inputs.reject.claimed) throw new Problem(400, "Enter the amount you claimed.");
    if (c.claim_type === "short_paid" && !inputs.lines.length) throw new Problem(400, "Add at least one deduction from your settlement letter.");
    const result = run(inputs);
    result.letter = fill(result.letter, c.insurer);
    result.escalation = fill(result.escalation, c.insurer);
    const now = new Date().toISOString();
    const { error } = await db.from("cases").update({
      kit_inputs: inputs, kit_result: result, report_generated_at: now, status: "report_ready",
      amount_recoverable: result.totals.high, updated_at: now,
    }).eq("id", c.id);
    if (error) throw error;
    return { result };
  }
  throw new Problem(400, "Please try again.");
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const h = {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.some((r) => r.test(origin)) ? origin : "https://honestclaim.in",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  if (req.method !== "POST" || !ALLOWED_ORIGINS.some((r) => r.test(origin))) return new Response(JSON.stringify({ error: "Not allowed." }), { status: 403, headers: h });
  try {
    const body = await req.json();
    return new Response(JSON.stringify(await handle(body)), { status: 200, headers: h });
  } catch (e) {
    const status = e instanceof Problem ? e.status : 500;
    if (!(e instanceof Problem)) console.error(e);
    const msg = e instanceof Problem ? e.message : "Something went wrong. Please try again, or message us on WhatsApp.";
    return new Response(JSON.stringify({ error: msg }), { status, headers: h });
  }
});
