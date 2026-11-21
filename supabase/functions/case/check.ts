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
          : point(k, "depends", "The extra room rent above your limit is usually valid. But the proportionate cut must not touch medicines, consumables, implants, tests or ICU charges, and insurers often get this wrong."));
        break;
      case "non_payable":
        pts.push(a.addon === "yes"
          ? point(k, "challengeable", "With a consumables or non-payable add-on, these items should be paid as the add-on says.")
          : point(k, "depends", "Many items like food and toiletries are fairly excluded. But medicines, surgical items used in treatment, and some listed items (sterile gloves, ECG electrodes, nebuliser kits) should be paid."));
        break;
      case "reasonable_customary":
        pts.push(point(k, "challengeable", "The insurer must show what it compared your charges with. Commissions have ordered refunds where it gave no basis."));
        break;
      case "copay":
        pts.push(point(k, "valid", "Usually valid if your policy has a co-pay. Check it was applied after other deductions, not on the full bill."));
        break;
      case "deductible":
        pts.push(point(k, "valid", "Usually valid if the deductible is in your policy schedule and taken only once."));
        break;
      case "sub_limit":
        pts.push(point(k, "depends", "A cap must be written in your policy for that treatment by name. If it isn't, the cut can be challenged."));
        break;
      case "waiting_ped":
        pts.push(over3
          ? point(k, "challengeable", "Waiting periods for pre-existing and listed diseases can be at most 36 months of continuous cover (rules from April 2024). Older policy years may say 48.")
          : point(k, "depends", "The insurer must show the condition was diagnosed or treated in the 36 months before cover started. A vague “known case of” note is weak evidence."));
        break;
      case "waiting_initial":
        pts.push(a.accident === "yes"
          ? point(k, "challengeable", "The first-30-days rule does not apply to accidents.")
          : a.cover && a.cover !== "lt1"
            ? point(k, "challengeable", "The 30-day wait applies only at the very start of your first policy, not after renewals.")
            : point(k, "valid", "Usually valid for an illness in the first 30 days of a new policy."));
        break;
      case "non_disclosure":
        pts.push(longCover
          ? point(k, "challengeable", "After 60 months of continuous cover, a claim cannot be refused for non-disclosure except for proven fraud.")
          : point(k, "depends", "The insurer must prove the fact was known to you, was asked about, and matters to this claim."));
        break;
      case "not_justified":
        pts.push(point(k, "challengeable", "Your treating doctor decides if admission was needed. The insurer needs a contrary specialist opinion to override it."));
        break;
      case "exclusion":
        pts.push(point(k, "depends", "Exclusions are read narrowly, and some exclusions are not allowed at all under IRDAI rules."));
        break;
      case "documents":
        pts.push(a.cashless === true
          ? point(k, "challengeable", "For cashless claims, the insurer or TPA must collect the documents from the hospital.")
          : point(k, "depends", "A genuine claim should not fail on a technical delay alone, especially if the insurer never asked for a specific document in writing."));
        break;
      default:
        pts.push(point("other", "depends", "We need the exact wording from your letter to say more. The kit walks you through it, or ask us on WhatsApp."));
    }
  }
  if (a.clause_named === "no") {
    pts.push({ key: "no_clause", title: "No policy clause named", verdict: "challengeable",
      why: "IRDAI rules require the insurer to name the exact policy clause for every deduction or rejection." });
  }
  const disputed = Math.max(0, (a.bill ?? 0) - (a.paid ?? 0));
  const counts = { challengeable: 0, depends: 0, valid: 0 };
  for (const p of pts) counts[p.verdict]++;
  const overall = counts.challengeable ? "worth_challenging" : counts.depends ? "maybe" : "likely_valid";
  return { points: pts, disputed, counts, overall };
}
