// HonestClaim kit engine: turns what the customer typed from their settlement letter, bill and
// policy into a line-by-line verdict (strong / arguable / valid), the recoverable range, a report
// and a grievance letter. Port of docs/audit-kit/tools/audit_calc.py plus the deduction playbook
// (docs/audit-kit/2-deductions.md) and templates (4-templates.md). Runs only on the server.

export type V = "strong" | "arguable" | "valid";
type Tri = "yes" | "no" | "unsure" | null;

export interface Row {
  label: string; amount: number; verdict: V; recoverable: number;
  why: string; rule: string; evidence?: string; from_hospital?: number; letter?: string;
}

const HEADS = ["room", "icu", "doctor", "nursing", "surgeon", "anaesthetist", "ot", "procedure", "pharmacy",
  "consumables", "implants", "diagnostics", "other"] as const;
const AME = ["doctor", "nursing", "surgeon", "anaesthetist", "ot", "procedure"];
const LINE_TYPES = ["room_excess", "proportionate", "non_payable", "rc", "copay", "deductible", "sub_limit", "discount", "other"] as const;
const REASONS = ["waiting_ped", "waiting_specific", "waiting_initial", "non_disclosure", "not_justified", "exclusion", "documents", "other"] as const;

// Non-payable items: what the customer picks for each deducted item.
export const NP_ITEMS: Record<string, { label: string; kind: "strong" | "cond" | "valid" | "hospital" | "ask" | "cond_arg"; when?: string; rule: string }> = {
  medicine: { label: "Medicines or drugs", kind: "strong", rule: "Medicines and drugs are not on IRDAI’s non-payable lists (Annexure I, Lists I–IV, NonPay-2019); policy wordings list them among covered hospitalisation expenses." },
  surgical: { label: "Surgical items used in treatment (sutures, staplers, catheters, IV sets, syringes, cannulas, wound dressings)", kind: "ask", rule: "Check the item against IRDAI’s 2019 Lists III and IV (NonPay-2019). If it is listed there, it is part of the procedure or treatment charge and a network hospital should not bill it separately; if it is on no list, it is a medical expense used in treatment." },
  implant: { label: "Implant or medical device", kind: "strong", rule: "Implants are not on IRDAI’s non-payable lists (Annexure I, Lists I–IV, NonPay-2019); policy wordings cover devices implanted internally during surgery." },
  gloves: { label: "Sterile gloves", kind: "cond", when: "Were they sterile (surgical) gloves?", rule: "IRDAI List I item 56: “Sterilized Gloves payable / unsterilized gloves not payable” (note as printed in policy wordings filed with IRDAI) (NonPay-2019)." },
  ecg: { label: "ECG electrodes", kind: "cond", when: "Used in the OT or ICU (up to 5 per visit)?", rule: "IRDAI List I item 55: up to 5 electrodes for every case visiting OT or ICU; for a longer ICU stay, at least one set every second day (note as printed in policy wordings filed with IRDAI) (NonPay-2019)." },
  nebuliser: { label: "Nebulisation kit", kind: "cond", when: "Was nebulisation needed during the stay?", rule: "IRDAI List I item 57: “Payable reasonably if used during hospitalisation” (note as printed in policy wordings filed with IRDAI) (NonPay-2019)." },
  spine_belt: { label: "Belt or brace (lumbo-sacral / spine)", kind: "cond_arg", when: "After lumbar spine surgery?", rule: "IRDAI List I item 47 (lumbo sacral belt): “Payable for cases who have undergone surgery of lumbar spine” (note as printed in policy wordings filed with IRDAI); some policies mark belts and braces not payable, so check your policy’s Annexure (NonPay-2019)." },
  vasofix: { label: "Vasofix safety (IV cannula)", kind: "cond", when: "Within 3 in the first 48 hours, then 1 a day?", rule: "IRDAI List I item 68: “Payable - maximum of 3 in 48 hours and then 1 in 24 hours” (note as printed in policy wordings filed with IRDAI) (NonPay-2019)." },
  air_bed: { label: "Nimbus / air / water bed", kind: "cond", when: "ICU stay over 3 days, or a paraplegic patient?", rule: "IRDAI List I item 48: payable for an ICU stay of more than 3 days or for paraplegia/quadriplegia, at about ₹200 a day (note as printed in policy wordings filed with IRDAI) (NonPay-2019)." },
  creams: { label: "Prescribed creams, powders or lotions", kind: "cond", when: "Were they prescribed medicines (not toiletries)?", rule: "IRDAI List I item 54: prescribed pharmaceuticals are payable (NonPay-2019)." },
  sugar_free: { label: "Sugar-free tablets", kind: "cond", when: "Sugar-free versions of medicines that were payable?", rule: "IRDAI List I item 53 (NonPay-2019)." },
  diet: { label: "Patient's diet", kind: "cond", when: "Was it the patient's own diet provided by the hospital?", rule: "IRDAI List I item 9 excludes food charges other than the patient’s diet provided by the hospital, so the patient’s own diet is not in that exclusion (NonPay-2019)." },
  sling: { label: "Arm sling", kind: "cond_arg", when: "One sling for an upper-arm fracture?", rule: "IRDAI List I items 19 and 40 (slings, arm sling). Check the note against these items in your policy’s Annexure; many policies print them as not payable (NonPay-2019)." },
  leggings: { label: "Leggings / compression stockings", kind: "cond", when: "After varicose vein or bariatric surgery?", rule: "IRDAI List I item 10: payable in varicose vein surgery, and in some wordings bariatric surgery too (note as printed in policy wordings filed with IRDAI) (NonPay-2019)." },
  traction: { label: "Pelvic traction belt", kind: "cond", when: "For PIVD needing traction?", rule: "IRDAI List I item 63: “Payable in case of PIVD requiring traction” (note as printed in policy wordings filed with IRDAI) (NonPay-2019)." },
  binder: { label: "Abdominal binder", kind: "cond_arg", when: "After major abdominal surgery (C-section, hysterectomy, hernia repair, laparotomy)?", rule: "IRDAI List I item 51. IRDAI’s earlier standard list said it “should be paid at least in post surgery patients of major abdominal surgery”; check your policy’s note (NonPay-2019)." },
  plain: { label: "Food for attendants, toiletries, phone, laundry, diapers and similar", kind: "valid", rule: "IRDAI List I: optional items, not payable without an add-on (NonPay-2019)." },
  bundled: { label: "Gown, caps, shoe covers, admission kit, registration, gauze, cotton and similar", kind: "hospital", rule: "IRDAI Lists II–IV: part of room, procedure or treatment charges; a network hospital should not bill them separately (NonPay-2019)." },
  misc: { label: "Unexplained “misc.”, “sundries” or “kit” charges", kind: "ask", rule: "Ask the hospital for the item-wise break-up before deciding. IRDAI List II puts unexplained miscellaneous charges in room charges (NonPay-2019)." },
};

export const EXCLUSIONS_NOT_ALLOWED: Record<string, string> = {
  mental: "Mental illness, stress or psychological disorders",
  neuro_dev: "Behavioural or neurodevelopmental disorders (speech disorders, stammering, dyslexia)",
  congenital_internal: "Internal congenital or genetic disease",
  puberty_menopause: "Puberty or menopause-related disorders",
  amd: "Age-related macular degeneration",
  not_following_advice: "Not seeking or not following medical advice",
  modern_treatment: "A listed modern treatment (robotic surgery, oral chemotherapy, immunotherapy, intravitreal injections and others)",
};
// Exclusions confirmed on IRDAI's own pages as barred outright (IRDAI/HLT/REG/CIR/177/09/2019): Chapter II lists
// internal congenital and genetic diseases and puberty/menopause disorders; Chapter V says listed modern treatment
// methods "shall be covered" (sub-limits may apply). The others are covered under policies filed since 2019, but often
// with conditions or a waiting period, so they are arguable rather than strong.
const EXCL_BARRED: Record<string, string> = {
  congenital_internal: "Chapter II", puberty_menopause: "Chapter II", modern_treatment: "Chapter V",
};

// ---------------- input cleaning ----------------
function num(v: unknown, max = 1e8) { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : 0; }
function numOrNull(v: unknown, max = 1e8) { if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; }
function txt(v: unknown, max = 200) { return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : ""; }
function tri(v: unknown): Tri { return v === "yes" || v === "no" || v === "unsure" ? v : null; }
function date(v: unknown) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ""; }

export function cleanInputs(raw: Record<string, any>, claimType: "short_paid" | "rejected") {
  const d = raw?.details ?? {}, p = raw?.policy ?? {}, s = raw?.stay ?? {}, b = raw?.bill ?? {}, r = raw?.reject ?? {};
  const bill: Record<string, number> = {};
  for (const h of HEADS) bill[h] = num(b[h]);
  const lines = (Array.isArray(raw?.lines) ? raw.lines : []).slice(0, 40).map((l: any) => ({
    type: LINE_TYPES.includes(l?.type) ? l.type : "other",
    label: txt(l?.label, 120),
    amount: num(l?.amount),
    item: typeof l?.item === "string" && NP_ITEMS[l.item] ? l.item : "",
    cond: tri(l?.cond),
    basis: tri(l?.basis),
    in_policy: tri(l?.in_policy),
  })).filter((l: any) => l.amount > 0);
  return {
    claim_type: claimType,
    details: {
      patient: txt(d.patient, 80), holder: txt(d.holder, 80), relation: txt(d.relation, 40),
      claim_no: txt(d.claim_no, 40), policy_no: txt(d.policy_no, 40), hospital: txt(d.hospital, 120), city: txt(d.city, 60),
      admit: date(d.admit), discharge: date(d.discharge), letter_date: date(d.letter_date),
      email: txt(d.email, 120), phone: txt(d.phone, 20), gro: txt(d.gro, 160), reason_text: txt(d.reason_text, 300),
    },
    policy: {
      room_limit: p.room_limit === "none" ? null : numOrNull(p.room_limit_amount, 1e6),
      room_limit_mode: p.room_limit === "none" ? "none" : p.room_limit === "unsure" ? "unsure" : "amount",
      addon: tri(p.addon), network: tri(p.network), cashless: tri(p.cashless),
      copay_pct: Math.min(100, num(p.copay_pct, 100)), copay_in_policy: tri(p.copay_in_policy),
      deductible_in_schedule: tri(p.deductible_in_schedule),
      first_start: date(p.first_start), months_cover: numOrNull(p.months_cover, 600),
    },
    stay: { room_days: num(s.room_days, 365), rent: num(s.rent, 1e6), flat_pricing: tri(s.flat_pricing) },
    bill, paid: num(raw?.paid), lines,
    reject: {
      reason: REASONS.includes(r.reason) ? r.reason : "other",
      clause_named: tri(r.clause_named), clause: txt(r.clause, 120), claimed: num(r.claimed),
      diagnosed_before: tri(r.diagnosed_before), accident: tri(r.accident), disclosed: tri(r.disclosed),
      tests_at_proposal: tri(r.tests_at_proposal), specialist: tri(r.specialist), day_care: tri(r.day_care),
      docs_asked: tri(r.docs_asked), heart_bp_sugar: tri(r.heart_bp_sugar), waiting_months: numOrNull(r.waiting_months, 120),
      exclusion: typeof r.exclusion === "string" && EXCLUSIONS_NOT_ALLOWED[r.exclusion] ? r.exclusion : "",
    },
  };
}
export type Inputs = ReturnType<typeof cleanInputs>;

// ---------------- helpers ----------------
export function rupees(n: number) {
  const v = Math.round(n), s = String(Math.abs(v));
  let out = s;
  if (s.length > 3) {
    let head = s.slice(0, -3); const tail = s.slice(-3); const parts: string[] = [];
    while (head.length > 2) { parts.unshift(head.slice(-2)); head = head.slice(0, -2); }
    if (head) parts.unshift(head);
    out = parts.join(",") + "," + tail;
  }
  return (v < 0 ? "-₹" : "₹") + out;
}
function addDays(iso: string, days: number) { const t = new Date(iso + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + days); return t.toISOString().slice(0, 10); }
export function nice(iso: string) {
  if (!iso) return "";
  const t = new Date(iso + "T00:00:00Z");
  return t.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
function monthsBetween(a: string, b: string) {
  if (!a || !b) return null;
  const x = new Date(a + "T00:00:00Z"), y = new Date(b + "T00:00:00Z");
  return (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + (y.getUTCMonth() - x.getUTCMonth()) - (y.getUTCDate() < x.getUTCDate() ? 1 : 0);
}

// ---------------- short-paid claims ----------------
function shortPaid(i: Inputs) {
  const rows: Row[] = [];
  const notes: string[] = [];
  const lim = i.policy.room_limit, mode = i.policy.room_limit_mode;
  const rent = i.stay.rent, days = i.stay.room_days;
  const excessAllowed = lim != null && rent > lim ? (rent - lim) * days : 0;
  const addon = i.policy.addon === "yes";
  const network = i.policy.network === "yes";

  // Room rent excess lines.
  const excessTaken = i.lines.filter((l) => l.type === "room_excess").reduce((a, l) => a + l.amount, 0);
  if (excessTaken > 0) {
    if (mode === "none") {
      rows.push({ label: "Room rent above limit", amount: excessTaken, verdict: "strong", recoverable: excessTaken,
        why: "Your policy has no room-rent limit, so no room-rent cut is allowed.", rule: "Policy schedule (room rent: no limit).",
        evidence: "Policy schedule page showing room rent", letter: `A room-rent deduction of ${rupees(excessTaken)} was made, but my policy schedule has no room-rent limit. No such deduction is permitted under the policy.` });
    } else if (mode === "unsure" || lim == null) {
      rows.push({ label: "Room rent above limit", amount: excessTaken, verdict: "arguable", recoverable: excessTaken,
        why: "Check the room-rent limit on your policy schedule. If there is none, this whole cut is recoverable.", rule: "Policy schedule.", evidence: "Policy schedule page showing room rent" });
    } else {
      const over = Math.max(0, excessTaken - excessAllowed);
      if (over > 0.5) rows.push({ label: "Room rent cut above the limit's real difference", amount: over, verdict: "strong", recoverable: over,
        why: `Your limit is ${rupees(lim)} a day and the room cost ${rupees(rent)} a day for ${days} days, so the most that can be cut is ${rupees(excessAllowed)}.`,
        rule: "Policy room-rent limit; PD-2020.", letter: `The room-rent excess at my policy limit of ${rupees(lim)} per day for ${days} days is ${rupees(excessAllowed)}, but ${rupees(excessTaken)} was deducted. The extra ${rupees(over)} is not supported by the policy.` });
      if (excessTaken - over > 0.5) rows.push({ label: "Room rent above your policy limit", amount: excessTaken - over, verdict: "valid", recoverable: 0,
        why: `This is the difference between the room you used (${rupees(rent)}/day) and your limit (${rupees(lim)}/day). It follows the policy.`, rule: "Policy room-rent limit." });
    }
  }

  // Proportionate deduction (audit_calc.proportionate).
  const pdTaken = i.lines.filter((l) => l.type === "proportionate").reduce((a, l) => a + l.amount, 0);
  const pd = { applies: false, ratio: 1, ame_total: 0, allowed: 0, taken: pdTaken, over: 0 };
  if (pdTaken > 0) {
    if (mode === "none" || (lim != null && rent > 0 && rent <= lim)) {
      pd.over = pdTaken;
      const why = mode === "none" ? "Your policy has no room-rent limit, so no proportionate deduction is allowed." : "Your room rent was within the limit, so no proportionate deduction is allowed.";
      rows.push({ label: "Proportionate deduction", amount: pdTaken, verdict: "strong", recoverable: pdTaken, why, rule: "PD-2020 (IRDAI proportionate deduction norms).",
        letter: `A proportionate deduction of ${rupees(pdTaken)} was applied. ${why} Under IRDAI's norms on proportionate deduction, it must be paid.` });
    } else if (lim == null || rent <= 0) {
      rows.push({ label: "Proportionate deduction", amount: pdTaken, verdict: "arguable", recoverable: pdTaken,
        why: "Enter your room-rent limit and the room rent per day to check this. It must never touch medicines, consumables, implants, tests or ICU charges.", rule: "PD-2020." });
    } else {
      pd.applies = true;
      pd.ratio = lim / rent;
      pd.ame_total = AME.reduce((a, h) => a + (i.bill[h] || 0), 0);
      pd.allowed = (1 - pd.ratio) * pd.ame_total;
      if (i.stay.flat_pricing === "yes") pd.allowed = 0;
      pd.over = Math.max(0, pdTaken - pd.allowed);
      if (pd.over > 0.5) rows.push({ label: "Proportionate deduction above what the rules allow", amount: pd.over, verdict: "strong", recoverable: pd.over,
        why: i.stay.flat_pricing === "yes"
          ? "The hospital charges the same for doctors, nursing and OT whatever the room, so no proportionate deduction is allowed."
          : `At most ${rupees(pd.allowed)} can be cut: (1 − ${rupees(lim)} ÷ ${rupees(rent)}) × ${rupees(pd.ame_total)} of doctor, nursing, surgeon, anaesthetist, OT and procedure charges. Medicines, consumables, implants, tests and ICU cannot be cut.`,
        rule: "PD-2020: pharmacy, consumables, implants, diagnostics and ICU are never part of associated medical expenses.",
        evidence: i.stay.flat_pricing === "yes" ? "Hospital tariff card showing the same rates for all rooms" : "Itemised bill; insurer's calculation sheet",
        letter: i.stay.flat_pricing === "yes"
          ? `A proportionate deduction of ${rupees(pdTaken)} was applied. The hospital does not charge different rates by room category (tariff card enclosed). Under IRDAI's norms, no proportionate deduction is permitted on expenses the hospital does not price by room category.`
          : `A proportionate deduction of ${rupees(pdTaken)} was applied. Under IRDAI's norms on proportionate deduction, it can apply only to associated medical expenses, never to pharmacy, consumables, implants, diagnostics or ICU charges. On my bill the most that can be deducted is ${rupees(pd.allowed)}, so ${rupees(pd.over)} has been over-deducted.` });
      if (pd.allowed > 0.5) {
        const v: V = i.stay.flat_pricing === "no" ? "valid" : "arguable";
        rows.push({ label: v === "valid" ? "Proportionate deduction within the rules" : "Rest of the proportionate deduction (if the hospital's rates are the same for every room)", amount: Math.min(pdTaken, pd.allowed), verdict: v, recoverable: v === "valid" ? 0 : Math.min(pdTaken, pd.allowed),
          why: v === "valid" ? "This part follows the IRDAI formula for a room above your limit." : "This part is recoverable only if the hospital charges the same doctor, nursing and OT rates for every room. Ask the hospital for its tariff card.",
          rule: "PD-2020.", evidence: v === "valid" ? undefined : "Hospital tariff card",
          letter: v === "valid" ? undefined : `Further, if the hospital's tariff shows that doctor, nursing and OT charges do not vary by room category, the remaining proportionate deduction of ${rupees(Math.min(pdTaken, pd.allowed))} is also not permitted.` });
      }
    }
  }

  // Item lines.
  for (const l of i.lines) {
    const label = l.label || ({ non_payable: "Non-payable item", rc: "Reasonable and customary cut", copay: "Co-payment", deductible: "Deductible", sub_limit: "Sub-limit", discount: "Hospital discount", other: "Other deduction" } as Record<string, string>)[l.type] || "Deduction";
    if (l.type === "non_payable") {
      const it = NP_ITEMS[l.item] ?? NP_ITEMS.misc;
      const name = l.label || it.label;
      if (addon) { rows.push({ label: name, amount: l.amount, verdict: "strong", recoverable: l.amount, why: "Your policy has a consumables / non-payable items add-on, which covers these items.", rule: "Policy add-on wording.", evidence: "Add-on page of the policy schedule", letter: `${rupees(l.amount)} was deducted for “${name}” as non-payable. My policy includes the consumables / non-payable items add-on, which covers these items.` }); continue; }
      if (it.kind === "strong") rows.push({ label: name, amount: l.amount, verdict: "strong", recoverable: l.amount, why: "Medicines and implants are not on IRDAI’s non-payable lists.", rule: it.rule, letter: `${rupees(l.amount)} was deducted for “${name}” as non-payable. These do not appear on any of IRDAI's lists of non-payable items (Annexure I, Lists I–IV, IRDAI/HLT/REG/CIR/176/09/2019) and are part of the hospitalisation expenses covered by my policy.` });
      else if (it.kind === "cond" || it.kind === "cond_arg") {
        const met = l.cond;
        const v: V = met === "yes" ? (it.kind === "cond_arg" ? "arguable" : "strong") : met === "no" ? "valid" : "arguable";
        rows.push({ label: name, amount: l.amount, verdict: v, recoverable: v === "valid" ? 0 : l.amount,
          why: met === "yes" ? `Payable here: you answered yes to “${it.when}”` : met === "no" ? "Not payable in your situation under the IRDAI list." : `Payable only if the answer to “${it.when}” is yes. Check the discharge summary.`,
          rule: it.rule, letter: v === "valid" ? undefined : `${rupees(l.amount)} was deducted for “${name}”. ${it.rule.replace(/\(NonPay-2019\)/, "(IRDAI/HLT/REG/CIR/176/09/2019)")} The condition applies in my case.` });
      } else if (it.kind === "valid") rows.push({ label: name, amount: l.amount, verdict: "valid", recoverable: 0, why: "These are fairly excluded unless you have a consumables add-on.", rule: it.rule });
      else if (it.kind === "hospital") rows.push({ label: name, amount: l.amount, verdict: "valid", recoverable: 0, from_hospital: network ? l.amount : 0,
        why: network ? "The insurer can deduct these, but they are part of the room or procedure charge, so a network hospital should not have billed you separately. Ask the hospital to waive them." : "These are part of the room or procedure charge and are usually not paid separately.", rule: it.rule });
      else rows.push({ label: name, amount: l.amount, verdict: "arguable", recoverable: l.amount, why: l.item === "surgical" ? "These may be on IRDAI’s List III or IV (part of the procedure or treatment charge) or on no list. Check the item against the lists; if it is on no list, it is a medical expense." : "We can’t tell what is inside this charge. Ask the hospital for the item-wise break-up; medicines inside it are not on IRDAI’s non-payable lists.", rule: it.rule, evidence: "Item-wise pharmacy and consumables break-up",
        letter: `${rupees(l.amount)} was deducted as “${name}” without an item-wise explanation. Please give the item-wise basis and the list in IRDAI’s Annexure I (IRDAI/HLT/REG/CIR/176/09/2019) under which each item is treated as non-payable.` });
    } else if (l.type === "rc") {
      const v: V = l.basis === "yes" ? "arguable" : "strong";
      rows.push({ label, amount: l.amount, verdict: v, recoverable: l.amount,
        why: v === "strong" ? "The insurer gave no basis. IRDAI’s standard definition compares the hospital’s standard charges with prevailing charges in the same area for similar services, so ask for that comparison." : "The insurer gave a comparison. Check it against the hospital’s published rates; CGHS rates for your city are a reference point.",
        rule: "IRDAI standard definition of Reasonable and Customary Charges; IRDAI Master Circular on Health, 29 May 2024, cl. 17(b).",
        evidence: v === "strong" ? undefined : "Hospital rate list; CGHS rates for the city",
        letter: `${rupees(l.amount)} was deducted as exceeding “reasonable and customary” charges${v === "strong" ? " without any basis being shown" : ""}. Under the policy definition, the charges must be compared with identical or similar services in the same area. Please share the hospital-by-hospital comparison relied on, with reference to the specific policy terms as required by clause 17(b) of the IRDAI Master Circular on Health Insurance Business (29 May 2024), or pay this amount.` });
    } else if (l.type === "copay") {
      const pct = i.policy.copay_pct;
      if (i.policy.copay_in_policy === "no") rows.push({ label, amount: l.amount, verdict: "strong", recoverable: l.amount, why: "Your policy schedule has no co-payment.", rule: "Policy schedule.", letter: `A co-payment of ${rupees(l.amount)} was deducted, but my policy schedule provides for no co-payment.` });
      else if (pct > 0 && i.paid > 0) {
        const expected = (pct / 100) * (i.paid + l.amount);
        const over = Math.max(0, l.amount - expected);
        if (over > 1) rows.push({ label: "Co-payment applied to the wrong amount", amount: over, verdict: "strong", recoverable: over,
          why: `A ${pct}% co-pay on the admissible amount comes to about ${rupees(expected)}. It looks like it was applied before other deductions, on a larger amount.`, rule: "Policy co-payment clause (check how it says co-pay is applied).",
          letter: `A co-payment of ${rupees(l.amount)} was deducted. At ${pct}% of the admissible claim, it should be about ${rupees(expected)}. The co-payment appears to have been applied before other deductions. Please recompute it on the admissible amount.` });
        rows.push({ label, amount: l.amount - over, verdict: "valid", recoverable: 0, why: `Your policy has a ${pct}% co-pay, applied correctly to this part.`, rule: "Policy co-payment clause." });
      } else rows.push({ label, amount: l.amount, verdict: i.policy.copay_in_policy === "unsure" ? "arguable" : "valid", recoverable: i.policy.copay_in_policy === "unsure" ? l.amount : 0, why: "Check the co-pay percentage on your policy schedule and that it was applied after other deductions.", rule: "Policy co-payment clause." });
    } else if (l.type === "deductible" || l.type === "sub_limit") {
      const q = l.type === "deductible" ? i.policy.deductible_in_schedule : l.in_policy;
      const v: V = q === "no" ? "strong" : q === "yes" ? "valid" : "arguable";
      const what = l.type === "deductible" ? "deductible" : "sub-limit";
      rows.push({ label, amount: l.amount, verdict: v, recoverable: v === "valid" ? 0 : l.amount,
        why: v === "valid" ? `The ${what} is written in your policy, so it applies.` : v === "strong" ? `This ${what} is not written in your policy. A cap or deduction must be in the policy to apply.` : `Check that this ${what} is written in your policy schedule or wording, for this treatment by name.`,
        rule: "Policy schedule and wording.", letter: v === "valid" ? undefined : `${rupees(l.amount)} was deducted as a ${what}. ${v === "strong" ? "No such " + what + " appears in my policy schedule or wording." : "Please quote the clause and schedule entry that provides for it."}` });
    } else if (l.type === "discount") {
      rows.push({ label, amount: l.amount, verdict: "valid", recoverable: 0, why: "Hospital discounts are passed on to you; this is normal. Check it was taken only once.", rule: "IRDAI circular IRDA/TPA/MISC/CIR/117/06/2015: discounts from hospitals must be passed on to the policyholder." });
    } else if (l.type === "other") {
      rows.push({ label, amount: l.amount, verdict: "arguable", recoverable: l.amount, why: "Ask the insurer for the clause and the basis of this deduction. If none is given, it is challengeable.", rule: "IRDAI Master Circular on Health, 29 May 2024, cl. 17(b).",
        letter: `${rupees(l.amount)} was deducted as “${label}”. No specific policy clause or basis of calculation has been given for this deduction.` });
    }
  }

  const billTotal = HEADS.reduce((a, h) => a + (i.bill[h] || 0), 0);
  const listed = i.lines.reduce((a, l) => a + l.amount, 0);
  const deducted = billTotal > 0 ? billTotal - i.paid : listed;
  const gap = billTotal > 0 ? deducted - listed : 0;
  if (Math.abs(gap) > 1) notes.push(`Your deduction lines add up to ${rupees(listed)}, but the bill minus the amount paid is ${rupees(deducted)}. A line may be missing (co-pay, discount, deductible or a deposit). Check the settlement letter again.`);
  return { rows, pd, bill_total: billTotal, paid: i.paid, deducted, notes };
}

// ---------------- rejected claims ----------------
function rejected(i: Inputs, today: string) {
  const r = i.reject, rows: Row[] = [], notes: string[] = [];
  const months = i.policy.months_cover ?? monthsBetween(i.policy.first_start, i.details.admit || today);
  const amt = r.claimed;
  const add = (label: string, verdict: V, why: string, rule: string, letter: string, evidence?: string) =>
    rows.push({ label, amount: amt, verdict, recoverable: verdict === "valid" ? 0 : amt, why, rule, letter, evidence });

  switch (r.reason) {
    case "waiting_ped":
    case "waiting_specific": {
      const wait = r.waiting_months ?? 36;
      if (r.reason === "waiting_specific" && r.heart_bp_sugar === "yes" && r.diagnosed_before !== "yes")
        add("Waiting period for a heart, BP or diabetes condition", "strong", "For hypertension, diabetes and heart conditions, a waiting period cannot exceed 90 days unless the condition was pre-existing and disclosed.", "IRDAI Exclusions Guidelines 2019, Ch. VI(5).",
          "The claim was rejected under a waiting period. Under IRDAI's Guidelines on Standardization of Exclusions (2019, Chapter VI(5)), a waiting period for hypertension, diabetes or cardiac conditions cannot exceed 90 days unless the condition was pre-existing and disclosed. That is not the case here.");
      if (months != null && months >= Math.min(wait, 36))
        add("Waiting period already served", "strong", `You have about ${months} months of continuous cover. IRDAI says the maximum waiting period under a health policy shall not be more than 36 months (older policy years may say 48).`, "IRDAI Health Department FAQs (waiting period); Master Circular on Health, 29 May 2024 (portability and migration credits).",
          `I have held continuous cover for ${months} months${i.policy.first_start ? `, since ${nice(i.policy.first_start)}` : ""}, including renewals and portability. IRDAI states that the maximum waiting period under a health insurance policy shall not be more than 36 months, and accrued waiting periods are protected on renewal, portability and migration (Master Circular on Health Insurance Business, 29 May 2024). That period has been served.`, "Earlier policy schedules showing continuous cover");
      if (r.diagnosed_before === "no")
        add("Condition first found after cover started", "strong", "IRDAI’s standard definition: a pre-existing disease is one diagnosed, or for which treatment or advice was given, within 48 months before the policy started. Yours was first found after cover began.", "IRDAI standard definition of Pre-existing Disease.",
          "The condition was first diagnosed after my cover began. Under IRDAI's standard definition, a pre-existing disease is one diagnosed by a physician, or for which medical advice or treatment was recommended or received, within 48 months prior to the effective date of the policy. Please share the dated medical record from that period that you rely on.", "Doctor's note on when the condition was first diagnosed");
      else if (r.diagnosed_before === "unsure" || r.diagnosed_before === null)
        add("Evidence that it was pre-existing", "arguable", "Ask for the dated record showing diagnosis, treatment or advice within the look-back period in IRDAI’s definition (48 months before the policy started). An undated “known case of” line doesn’t show when.", "IRDAI standard definition of Pre-existing Disease; Master Circular on Health, 29 May 2024, cl. 17(b).",
          "Please share the specific dated medical record on which you rely to treat this condition as pre-existing, showing diagnosis, advice or treatment within 48 months before my policy started, as IRDAI's standard definition requires. A general reference such as “known case of” without a date does not show when the condition was diagnosed.", "Doctor's note on when the condition was first diagnosed");
      if (!rows.length) add("Waiting period", "valid", "From what you entered, the waiting period seems to apply to this claim.", "Policy waiting-period clause.", "");
      break;
    }
    case "waiting_initial":
      if (r.accident === "yes") add("First 30 days, but an accident", "strong", "IRDAI’s standard 30-day exclusion does not apply to claims arising from an accident.", "IRDAI standard exclusion Code-Excl03 (Exclusions Guidelines 2019).", "The claim arises from an accident. The standard exclusion Code-Excl03 excludes illness in the first 30 days except claims arising due to an accident.");
      else if (months != null && months >= 1) add(months > 12 ? "Initial 30 days already passed" : "Initial 30 days counted from the first policy", months > 12 ? "strong" : "arguable", months > 12 ? "IRDAI’s standard 30-day exclusion does not apply once you have had continuous cover for more than twelve months." : "The standard exclusion counts 30 days from the first policy commencement date, so check your first policy start date.", "IRDAI standard exclusion Code-Excl03 (Exclusions Guidelines 2019).", months > 12 ? `My cover has been continuous for ${months} months. The standard exclusion Code-Excl03 provides that it does not apply where the insured person has continuous coverage for more than twelve months.` : `My cover has been continuous for ${months} months. The standard exclusion Code-Excl03 applies to illness within 30 days from the first policy commencement date, which had already passed.`, "Earlier policy schedules");
      else add("First 30 days of a new policy", "valid", "For an illness in the first 30 days of a brand-new policy, this rejection usually follows the policy.", "IRDAI standard exclusion Code-Excl03.", "");
      break;
    case "non_disclosure":
      if (months != null && months >= 60) add("Moratorium: 60 months of cover", "strong", "After sixty continuous months of cover, IRDAI says no claim can be contested for non-disclosure or misrepresentation, except on grounds of established fraud.", "IRDAI Master Circular on Health, 29 May 2024 (moratorium period); IRDAI Health Department FAQs.",
        `I have held continuous cover for ${months} months. Under the moratorium provision of the IRDAI Master Circular on Health Insurance Business (29 May 2024), after sixty continuous months of coverage no policy or claim can be contested for non-disclosure or misrepresentation except on grounds of established fraud.`, "Earlier policy schedules");
      if (r.disclosed === "yes") add("It was disclosed", "strong", "You told the insurer at the time of buying. The Supreme Court held that once a policy is issued after assessing the medical condition, a disclosed condition can’t be cited to reject the claim.", "Manmohan Nanda v United India Assurance, Supreme Court, Civil Appeal 8386/2015, 6 Dec 2021.",
        "The condition was disclosed in my proposal form. The Supreme Court has held that once the policy has been issued after assessing the medical condition of the insured, the insurer cannot repudiate the claim by citing an existing medical condition which was disclosed in the proposal form (Manmohan Nanda v United India Assurance Co. Ltd., Civil Appeal No. 8386/2015, 6 December 2021).", "Copy of the proposal form");
      if (r.tests_at_proposal === "yes") add("Medical tests at the time of buying", "arguable", "The insurer assessed your health before issuing the policy. In Manmohan Nanda the Supreme Court relied on such a pre-policy medical assessment.", "Manmohan Nanda v United India Assurance, Supreme Court, 6 Dec 2021.",
        "The insurer conducted medical tests before issuing the policy and accepted the risk after assessing them.", "Pre-policy medical test reports");
      add("Details of the alleged non-disclosure", "arguable", "Ask which proposal-form question you are said to have answered wrongly and what evidence the insurer relies on. IRDAI requires full details with reference to the specific policy terms.", "IRDAI Master Circular on Health, 29 May 2024, cl. 17(b).",
        "Please share the proposal-form question relied on and the evidence of the alleged non-disclosure, with full details and reference to the specific terms and conditions of the policy, as required by clause 17(b) of the IRDAI Master Circular on Health Insurance Business (29 May 2024).", "Copy of the proposal form");
      break;
    case "not_justified":
      if (r.day_care === "yes") add("Listed day-care procedure", "strong", "IRDAI’s standard definition of hospitalisation allows admission under 24 hours for specified procedures, and day-care treatment is done in under 24 hours.", "IRDAI standard definitions of Hospitalization and Day Care Treatment; policy day-care list.", "The treatment is a listed day-care procedure. Under the standard definitions, hospitalisation of less than 24 consecutive hours is admissible for specified procedures/treatments, and day care treatment is undertaken in less than 24 hours.");
      if (r.specialist !== "yes") add("No medical basis shared for the rejection", "strong", "Your treating doctor advised admission and the insurer has shared no medical opinion saying otherwise. IRDAI requires full details with reference to the specific policy terms, and the standard wording excludes only admissions primarily for tests.", "IRDAI Master Circular on Health, 29 May 2024, cl. 17(a)–(b); standard exclusion Code-Excl04.",
        "My treating doctor advised admission and I received active treatment, so this was not an admission primarily for diagnostics and evaluation (standard exclusion Code-Excl04). No medical opinion to the contrary has been shared with me. Please share the full details and the specific policy terms relied on, as required by clause 17(b) of the IRDAI Master Circular on Health Insurance Business (29 May 2024), and confirm that the rejection was approved by your Claims Review Committee under clause 17(a).", "Treating doctor's certificate explaining why admission was needed");
      else add("Insurer has a specialist opinion", "arguable", "Get a short certificate from your doctor explaining why admission was needed (symptoms, IV treatment, monitoring), and ask for the insurer’s opinion in full.", "IRDAI Master Circular on Health, 29 May 2024, cl. 17(b).",
        "My treating doctor has certified why admission was needed (enclosed). Please share the full opinion relied on and the qualifications of the doctor who gave it.", "Treating doctor's certificate");
      break;
    case "exclusion":
      if (r.exclusion && EXCL_BARRED[r.exclusion]) add("Exclusion IRDAI does not allow", "strong", r.exclusion === "modern_treatment" ? "IRDAI’s 2019 exclusion guidelines say listed modern treatment methods shall be covered (sub-limits may apply)." : `IRDAI’s 2019 exclusion guidelines list this among exclusions not allowed in health policies.`, `IRDAI Exclusions Guidelines 2019 (IRDAI/HLT/REG/CIR/177/09/2019), ${EXCL_BARRED[r.exclusion]}.`,
        r.exclusion === "modern_treatment"
          ? "The claim was rejected for a listed modern treatment method. Under Chapter V of IRDAI's Guidelines on Standardization of Exclusions in Health Insurance Contracts (IRDAI/HLT/REG/CIR/177/09/2019), these treatment methods shall be covered, subject to any sub-limit stated in the policy."
          : `The claim was rejected under an exclusion relating to ${EXCLUSIONS_NOT_ALLOWED[r.exclusion].toLowerCase()}. Chapter II of IRDAI's Guidelines on Standardization of Exclusions in Health Insurance Contracts (IRDAI/HLT/REG/CIR/177/09/2019) lists this among exclusions that shall not be allowed in health insurance policies.`);
      else if (r.exclusion) add("Exclusion IRDAI restricts", "arguable", "Since IRDAI’s 2019 exclusion guidelines, policies cover this, though often with conditions or a waiting period. Check what your policy wording says and whether those conditions were met.", "IRDAI Exclusions Guidelines 2019 (IRDAI/HLT/REG/CIR/177/09/2019); your policy wording.",
        `The claim was rejected under an exclusion relating to ${EXCLUSIONS_NOT_ALLOWED[r.exclusion].toLowerCase()}. Please give the exact policy clause relied on, with full details as required by clause 17(b) of the IRDAI Master Circular on Health Insurance Business (29 May 2024), and explain how it is consistent with IRDAI's Guidelines on Standardization of Exclusions in Health Insurance Contracts (IRDAI/HLT/REG/CIR/177/09/2019).`);
      else add("Check the exclusion's wording", "arguable", "IRDAI’s 2019 guidelines set standard wording for common exclusions. Check that your diagnosis falls within the exact words of the clause, and ask for the specific policy terms relied on.", "IRDAI Exclusions Guidelines 2019, Ch. III; Master Circular on Health, 29 May 2024, cl. 17(b).",
        "Please give the exact exclusion clause relied on, in the standard wording set by IRDAI's Guidelines on Standardization of Exclusions (2019), with full details as required by clause 17(b) of the IRDAI Master Circular on Health Insurance Business (29 May 2024). My treatment does not fall within its terms.");
      break;
    case "documents":
      if (i.policy.cashless === "yes") add("Cashless: insurer collects documents", "strong", "IRDAI says insurers and TPAs shall collect the required documents from the hospital; the policyholder is not required to submit them.", "IRDAI Master Circular on Health, 29 May 2024, cl. 17(c).",
        "Under clause 17(c) of the IRDAI Master Circular on Health Insurance Business (29 May 2024), insurers and TPAs shall collect the required documents from the hospitals, and the policyholder shall not be required to submit the documents.");
      else if (r.docs_asked !== "yes") add("No written request for the document", "strong", "The insurer never asked you in writing for the specific document, and IRDAI says insurers and TPAs shall collect the required documents from the hospital.", "IRDAI Master Circular on Health, 29 May 2024, cl. 17(c).",
        "I was never asked in writing for any specific missing document. Under clause 17(c) of the IRDAI Master Circular on Health Insurance Business (29 May 2024), insurers and TPAs shall collect the required documents from the hospitals. I enclose the documents I hold and request that the claim be reopened and settled.");
      else add("Documents and delay", "arguable", "Send the documents now with a covering letter asking the insurer to reopen the claim, and ask why they were not collected from the hospital.", "IRDAI Master Circular on Health, 29 May 2024, cl. 17(c); your policy's claim documents clause.",
        "I enclose the remaining documents and request that the claim be reopened and decided on merit. Under clause 17(c) of the IRDAI Master Circular on Health Insurance Business (29 May 2024), insurers and TPAs shall collect the required documents from the hospitals.");
      break;
    default:
      add("Reason given by the insurer", "arguable", "Ask for the exact clause and the documents relied on. If none is given, the rejection is challengeable.", "IRDAI Master Circular on Health, 29 May 2024, cl. 17(a)–(b).",
        `The claim was rejected citing “${i.details.reason_text || "policy terms"}”. Please give the specific clause relied on and the documents and medical opinion considered.`);
  }
  if (r.clause_named === "no") rows.push({ label: "No policy clause named", amount: 0, verdict: "strong", recoverable: 0, why: "When a claim is rejected or partly disallowed, IRDAI requires full details with reference to the specific policy terms.", rule: "IRDAI Master Circular on Health, 29 May 2024, cl. 17(b).",
    letter: "Your letter does not give the specific terms and conditions of the policy relied on. Clause 17(b) of the IRDAI Master Circular on Health Insurance Business (29 May 2024) provides that where a claim is repudiated or disallowed partially, “details shall be conveyed to the claimant along with full details giving reference to the specific terms and conditions of the policy document.”" });
  return { rows, bill_total: amt, paid: 0, deducted: amt, notes, months };
}

// ---------------- totals, report and letter ----------------
export function run(i: Inputs, todayIso?: string) {
  const today = todayIso ?? new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const core = i.claim_type === "rejected" ? rejected(i, today) : shortPaid(i);
  const rows = core.rows;
  let strong = rows.filter((r) => r.verdict === "strong").reduce((a, r) => a + r.recoverable, 0);
  let arguable = rows.filter((r) => r.verdict === "arguable").reduce((a, r) => a + r.recoverable, 0);
  const valid = rows.filter((r) => r.verdict === "valid").reduce((a, r) => a + r.amount, 0);
  const fromHospital = rows.reduce((a, r) => a + (r.from_hospital || 0), 0);
  let low = strong, high = strong + arguable;
  if (i.claim_type === "rejected") {
    const amt = i.reject.claimed;
    // Grounds are alternatives for the same amount, so don't add them up.
    low = rows.some((r) => r.verdict === "strong") ? amt : 0;
    high = rows.some((r) => r.verdict !== "valid") ? amt : 0;
    strong = low; arguable = high - low;
  }
  low = Math.min(low, core.deducted || low); high = Math.min(high, core.deducted || high);
  const evidence = [...new Set(rows.map((r) => r.evidence).filter(Boolean) as string[])];
  const deadlines = { letter_date: today, gro_reply_by: addDays(today, 14), ombudsman_from: addDays(today, 31) };
  const worth = rows.some((r) => r.verdict !== "valid" && (r.recoverable > 0 || r.amount === 0));
  const result = {
    claim_type: i.claim_type, rows, notes: core.notes,
    bill_total: core.bill_total, paid: core.paid, deducted: core.deducted,
    totals: { strong, arguable, valid, low, high, from_hospital: fromHospital },
    evidence, deadlines, worth_challenging: worth,
    letter: worth ? letter(i, rows, high, deadlines) : "",
    escalation: worth ? escalation(i, high) : "",
  };
  return result;
}

function letter(i: Inputs, rows: Row[], disputed: number, dl: { letter_date: string; gro_reply_by: string }) {
  const d = i.details;
  const name = d.holder || d.patient || "{your name}";
  const ins = "{insurer}";
  const pts = rows.filter((r) => r.verdict !== "valid" && r.letter);
  const lines: string[] = [];
  lines.push(`To: The Grievance Redressal Officer, ${ins}${d.gro ? ` (${d.gro})` : ""}`);
  lines.push(`Date: ${nice(dl.letter_date)}`);
  const subj = i.claim_type === "rejected" ? "Grievance against rejection of claim" : "Grievance on short settlement of claim";
  lines.push(`Subject: ${subj} ${d.claim_no || "{claim number}"}, policy ${d.policy_no || "{policy number}"}, patient ${d.patient || "{patient name}"}`);
  lines.push("", "Dear Sir/Madam,", "");
  const stay = `${d.hospital || "{hospital}"}${d.city ? ", " + d.city : ""}${d.admit ? ` from ${nice(d.admit)}` : ""}${d.discharge ? ` to ${nice(d.discharge)}` : ""}`;
  if (i.claim_type === "rejected") {
    lines.push(`My claim ${d.claim_no || "{claim number}"} under policy ${d.policy_no || "{policy number}"} for hospitalisation at ${stay} was rejected by your letter${d.letter_date ? ` dated ${nice(d.letter_date)}` : ""}${i.reject.clause ? `, citing clause ${i.reject.clause}` : ""}. I dispute the rejection for the following reasons:`);
  } else {
    lines.push(`My claim ${d.claim_no || "{claim number}"} under policy ${d.policy_no || "{policy number}"} for hospitalisation at ${stay} was settled${d.letter_date ? ` on ${nice(d.letter_date)}` : ""}. You paid ${rupees(i.paid)} against a hospital bill of ${rupees(HEADS.reduce((a, h) => a + (i.bill[h] || 0), 0))}. I dispute the following deductions, totalling ${rupees(disputed)}:`);
  }
  lines.push("");
  pts.forEach((r, n) => {
    lines.push(`${n + 1}. ${r.label}${r.amount > 0 && i.claim_type !== "rejected" ? `: ${rupees(r.recoverable)}` : ""}.`);
    lines.push(r.letter as string, "");
  });
  lines.push("I request you to:");
  if (i.claim_type === "rejected") {
    lines.push(`(a) reconsider and admit the claim of ${rupees(i.reject.claimed)};`);
    lines.push("(b) share the decision of your Claims Review Committee on this repudiation, and the documents and medical opinion relied on, as required by clause 17(a)–(b) of the IRDAI Master Circular on Health Insurance Business dated 29 May 2024.");
  } else {
    lines.push(`(a) pay the balance of ${rupees(disputed)}, with interest at 2% above the bank rate for the delay, as provided in the claim settlement clause of my policy;`);
    lines.push("(b) where you maintain any deduction, give the specific policy clause and the basis of calculation, with full details, as required by clause 17(b) of the IRDAI Master Circular on Health Insurance Business dated 29 May 2024.");
  }
  lines.push("", `I ask for a written reply within 14 days, by ${nice(dl.gro_reply_by)}. If the matter is not resolved, I will approach IRDAI through Bima Bharosa and the Insurance Ombudsman.`, "");
  const enc = [i.claim_type === "rejected" ? "rejection letter" : "settlement letter", "final hospital bill", ...new Set(rows.filter((r) => r.verdict !== "valid").map((r) => r.evidence).filter(Boolean) as string[])];
  lines.push(`Enclosed: ${enc.map((e) => e.charAt(0).toLowerCase() + e.slice(1)).join("; ")}.`, "");
  lines.push("Yours faithfully,", name);
  if (d.relation) lines.push(d.relation);
  lines.push([d.phone, d.email].filter(Boolean).join(" · ") || "{phone} · {email}");
  return lines.join("\n");
}

function escalation(i: Inputs, amount: number) {
  const d = i.details;
  return `Complaint against {insurer} on claim ${d.claim_no || "{claim number}"}, policy ${d.policy_no || "{policy number}"}. I complained to the insurer's grievance officer on {date} (complaint reference {number}). {I received no reply within one month / I received a reply on {date} that does not address my points.} The disputed amount is ${rupees(amount)}. My grounds are set out in the enclosed grievance letter. Relief sought: payment of ${rupees(amount)} with interest for the delay.`;
}
