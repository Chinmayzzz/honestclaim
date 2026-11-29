// HonestClaim free check: shallow, category-level verdicts from a few tap answers.
// The detailed rules, calculations and letters live only in the paid kit function.

export type Verdict = "challengeable" | "depends" | "valid";
export interface Point { key: string; title: string; verdict: Verdict; why: string }

export const SHORT_KEYS = ["room_rent", "non_payable", "reasonable_customary", "copay", "deductible", "sub_limit", "other"] as const;
export const REJECT_KEYS = ["waiting_ped", "waiting_initial", "non_disclosure", "not_justified", "exclusion", "documents", "other"] as const;
export const COVER = ["lt1", "1to3", "3to5", "5plus"] as const;
const TRI = ["yes", "no", "unsure"] as const;

const TITLES: Record<string, string> = {
  room_rent: "Room rent limit / proportionate deduction",
  non_payable: "Non-payable items and consumables",
  reasonable_customary: "“Reasonable and customary” cut",
  copay: "Co-payment",
  deductible: "Deductible",
  sub_limit: "Sub-limit on a treatment",
  waiting_ped: "Pre-existing disease or waiting period",
  waiting_initial: "First 30 days of the policy",
  non_disclosure: "Non-disclosure at the time of buying",
  not_justified: "“Hospitalisation not needed” / could be OPD",
  exclusion: "Policy exclusion",
  documents: "Missing documents or late intimation",
  other: "Other reason",
};

export interface Answers {
  claim_type: "short_paid" | "rejected";
  cashless: boolean | null;
  bill: number | null;
  paid: number | null;
  items: string[];
  cover: typeof COVER[number] | null;
  accident: typeof TRI[number] | null;
  room_limit: typeof TRI[number] | null;
  addon: typeof TRI[number] | null;
  clause_named: typeof TRI[number] | null;
}

function tri(v: unknown) { return TRI.includes(v as typeof TRI[number]) ? v as typeof TRI[number] : null; }
function amount(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 1e8 ? Math.round(n) : null;
}

export function cleanAnswers(a: Record<string, unknown>): Answers | string {
  const claim_type = a.claim_type;
  if (claim_type !== "short_paid" && claim_type !== "rejected") return "Choose whether the claim was paid less or rejected.";
  const allowed: readonly string[] = claim_type === "short_paid" ? SHORT_KEYS : REJECT_KEYS;
  const items = Array.isArray(a.items) ? [...new Set(a.items.map(String).filter((k) => allowed.includes(k)))] : [];
  if (!items.length) return claim_type === "short_paid" ? "Pick at least one deduction you see on the letter." : "Pick the reason the letter gives.";
  const bill = amount(a.bill), paid = amount(a.paid);
  if (bill == null || bill < 100) return "Enter the hospital bill amount.";
  if (claim_type === "short_paid" && (paid == null || paid > bill)) return "Enter the amount the insurer paid (less than the bill).";
  return {
    claim_type, items, bill, paid: claim_type === "rejected" ? 0 : paid,
    cashless: a.cashless === true ? true : a.cashless === false ? false : null,
    cover: COVER.includes(a.cover as typeof COVER[number]) ? a.cover as typeof COVER[number] : null,
    accident: tri(a.accident), room_limit: tri(a.room_limit), addon: tri(a.addon), clause_named: tri(a.clause_named),
  };
}

function point(key: string, verdict: Verdict, why: string): Point {
  return { key, title: TITLES[key], verdict, why };
}

export function runCheck(a: Answers) {
  const pts: Point[] = [];
  const longCover = a.cover === "5plus";
  const over3 = a.cover === "3to5" || a.cover === "5plus";
  for (const k of a.items) {
    switch (k) {
      case "room_rent":
        pts.push(a.room_limit === "no"
          ? point(k, "challengeable", "If your policy has no room-rent limit, a room-rent or proportionate cut should not be there at all.")
          : point(k, "depends", "The extra room rent above your limit is usually valid. But IRDAI’s 2020 norms bar any proportionate cut on pharmacy, consumables, implants, medical devices, diagnostics and ICU charges."));
        break;
      case "non_payable":
        pts.push(a.addon === "yes"
          ? point(k, "challengeable", "With a consumables or non-payable add-on, these items should be paid as the add-on says.")
          : point(k, "depends", "Food, toiletries and similar optional items are usually fairly excluded. But IRDAI’s 2019 list marks some items payable (sterilized gloves, ECG electrodes in OT/ICU, a nebulisation kit used in the stay), and medicines and implants are not on its non-payable lists."));
        break;
      case "reasonable_customary":
        pts.push(point(k, "challengeable", "IRDAI’s standard definition compares the hospital’s charges with prevailing charges in the same area for similar services. Ask the insurer to show that comparison; if it can’t, the cut is open to challenge."));
        break;
      case "copay":
        pts.push(point(k, "valid", "Usually valid if your policy schedule has a co-pay. Check the percentage and how your policy says it is applied."));
        break;
      case "deductible":
        pts.push(point(k, "valid", "Usually valid if the deductible is in your policy schedule and taken only once."));
        break;
      case "sub_limit":
        pts.push(point(k, "depends", "A sub-limit applies only if your policy schedule or wording sets it for that treatment. If it doesn’t, ask for the clause."));
        break;
      case "waiting_ped":
        pts.push(over3
          ? point(k, "challengeable", "IRDAI says the maximum waiting period under a health policy shall not be more than 36 months, and waiting time carries over on renewal and porting. Older policy years may say 48.")
          : point(k, "depends", "Under IRDAI’s standard definition, a pre-existing disease is one diagnosed, or treated or advised on, within 48 months before the policy started. Ask the insurer for the dated record it relies on."));
        break;
      case "waiting_initial":
        pts.push(a.accident === "yes"
          ? point(k, "challengeable", "IRDAI’s standard 30-day exclusion does not apply to claims arising from an accident.")
          : a.cover && a.cover !== "lt1"
            ? point(k, "challengeable", "IRDAI’s standard 30-day exclusion does not apply once you have had continuous cover for more than twelve months.")
            : point(k, "valid", "Usually valid for an illness in the first 30 days of a new policy."));
        break;
      case "non_disclosure":
        pts.push(longCover
          ? point(k, "challengeable", "After sixty continuous months of cover, IRDAI says no claim can be contested for non-disclosure or misrepresentation, except for established fraud.")
          : point(k, "depends", "If you disclosed the condition and the policy was issued after a medical assessment, the Supreme Court (2021) held the insurer cannot reject the claim on that ground."));
        break;
      case "not_justified":
        pts.push(point(k, "challengeable", "IRDAI’s standard definitions allow stays under 24 hours for listed day-care procedures, and only admissions primarily for tests are excluded. Your doctor’s written advice is your main evidence; ask which clause and opinion the insurer relied on."));
        break;
      case "exclusion":
        pts.push(point(k, "depends", "IRDAI’s 2019 exclusion guidelines list exclusions that are not allowed in health policies and set standard wording for others. Check the clause against them."));
        break;
      case "documents":
        pts.push(a.cashless === true
          ? point(k, "challengeable", "IRDAI’s 2024 Master Circular says insurers and TPAs shall collect the required documents from the hospital; the policyholder is not required to submit them.")
          : point(k, "depends", "IRDAI’s 2024 Master Circular says insurers and TPAs shall collect the required documents from the hospital. Ask which document is missing and why it wasn’t collected."));
        break;
      default:
        pts.push(point("other", "depends", "We need the exact wording from your letter to say more. The kit walks you through it, or ask us on WhatsApp."));
    }
  }
  if (a.clause_named === "no") {
    pts.push({ key: "no_clause", title: "No policy clause named", verdict: "challengeable",
      why: "IRDAI’s 2024 Master Circular (clause 17(b)) says that when a claim is rejected or partly disallowed, the insurer must give full details with reference to the specific policy terms." });
  }
  const disputed = Math.max(0, (a.bill ?? 0) - (a.paid ?? 0));
  const counts = { challengeable: 0, depends: 0, valid: 0 };
  for (const p of pts) counts[p.verdict]++;
  const overall = counts.challengeable ? "worth_challenging" : counts.depends ? "maybe" : "likely_valid";
  return { points: pts, disputed, counts, overall };
}
