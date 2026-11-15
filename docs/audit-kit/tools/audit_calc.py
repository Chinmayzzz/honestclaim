#!/usr/bin/env python3
"""HonestClaim audit calculator.

Recomputes the proportionate deduction the policy allows, compares it with what the
insurer deducted, and totals every deduction line by verdict (strong / arguable /
valid) to give the estimate range.

Usage:
    python3 audit_calc.py case.json            # prints a markdown summary
    python3 audit_calc.py case.json --json     # machine-readable result
    python3 audit_calc.py --example > case.json

Input (all amounts in rupees):
{
  "ref": "HC-ABC123",
  "policy": {
    "room_rent_limit_per_day": 5000,      # null = no room-rent limit
    "ame_heads": ["doctor", "nursing", "surgeon", "anaesthetist", "ot", "procedure"]
  },
  "stay": {
    "room_days": 4,                       # days in the normal room (not ICU)
    "room_rent_actual_per_day": 8000,
    "hospital_differential_billing": true # false / null if not proven
  },
  "bill": {"room": 32000, "icu": 0, "doctor": 12000, "nursing": 6000, "surgeon": 60000,
           "anaesthetist": 15000, "ot": 25000, "procedure": 0, "pharmacy": 40000,
           "consumables": 12000, "implants": 0, "diagnostics": 18000, "other": 3000},
  "insurer": {"paid": 180000,
              "proportionate_deduction": 62000},   # what the insurer cut for PD, excl. rent excess
  "lines": [   # every deduction on the settlement letter, with your verdict
    {"label": "Non-payable: sterile gloves", "amount": 1800, "verdict": "strong",
     "recoverable": 1800, "basis": "NonPay-2019 List I item 56"}
  ]
}
"""

import json
import sys

# Heads IRDAI never allows inside 'associate medical expenses' (PD-2020), plus ICU.
NEVER_AME = {"pharmacy", "consumables", "implants", "medical_devices", "diagnostics", "icu"}
VERDICTS = ("strong", "arguable", "valid")

EXAMPLE = {
    "ref": "HC-EXAMPLE",
    "policy": {"room_rent_limit_per_day": 5000,
               "ame_heads": ["doctor", "nursing", "surgeon", "anaesthetist", "ot", "procedure"]},
    "stay": {"room_days": 4, "room_rent_actual_per_day": 8000, "hospital_differential_billing": True},
    "bill": {"room": 32000, "icu": 0, "doctor": 12000, "nursing": 6000, "surgeon": 60000,
             "anaesthetist": 15000, "ot": 25000, "procedure": 0, "pharmacy": 40000,
             "consumables": 12000, "implants": 0, "diagnostics": 18000, "other": 3000},
    "insurer": {"paid": 135025, "proportionate_deduction": 62625},
    "lines": [
        {"label": "Room rent above limit", "amount": 12000, "verdict": "valid", "recoverable": 0,
         "basis": "Policy room limit ₹5,000/day x 4 days"},
        {"label": "Non-payable: sterile gloves, ECG electrodes", "amount": 2400, "verdict": "strong",
         "recoverable": 2400, "basis": "NonPay-2019 List I items 55, 56"},
        {"label": "Non-payable: attendant food, toiletries", "amount": 950, "verdict": "valid",
         "recoverable": 0, "basis": "NonPay-2019 List I"},
        {"label": "Surgeon fee above R&C", "amount": 10000, "verdict": "arguable", "recoverable": 10000,
         "basis": "No comparison data given (Rules G)"},
    ],
}


def rupees(n):
    """Indian digit grouping: 12,34,567."""
    n = round(float(n))
    sign = "-" if n < 0 else ""
    s = str(abs(int(n)))
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        s = ",".join(parts) + "," + tail
    return f"{sign}₹{s}"


def proportionate(case):
    """What the policy permits for proportionate deduction, vs what the insurer took."""
    policy, stay, bill = case.get("policy", {}), case.get("stay", {}), case.get("bill", {})
    insurer = case.get("insurer", {})
    limit = policy.get("room_rent_limit_per_day")
    actual = stay.get("room_rent_actual_per_day") or 0
    days = stay.get("room_days") or 0
    taken = float(insurer.get("proportionate_deduction") or 0)
    out = {"applies": False, "rent_excess": 0.0, "ratio": 1.0, "ame_total": 0.0,
           "allowed": 0.0, "taken": taken, "over_deducted": 0.0, "notes": []}

    if limit is None:
        out["notes"].append("Policy has no room-rent limit: any proportionate deduction is over-deducted.")
        out["over_deducted"] = taken
        return out
    if actual <= limit or days <= 0:
        out["notes"].append("Room rent within the limit: no proportionate deduction is allowed.")
        out["over_deducted"] = taken
        return out

    out["applies"] = True
    out["rent_excess"] = (actual - limit) * days
    out["ratio"] = limit / actual
    heads = [h for h in policy.get("ame_heads", []) if h not in NEVER_AME]
    dropped = [h for h in policy.get("ame_heads", []) if h in NEVER_AME]
    if dropped:
        out["notes"].append("Removed from AME because IRDAI never allows them: " + ", ".join(dropped) + ".")
    out["ame_total"] = sum(float(bill.get(h) or 0) for h in heads)
    out["allowed"] = (1 - out["ratio"]) * out["ame_total"]

    if stay.get("hospital_differential_billing") is False:
        out["notes"].append("Hospital does not price services by room category: no proportionate deduction "
                            "allowed (only the rent excess).")
        out["allowed"] = 0.0
    elif stay.get("hospital_differential_billing") is None:
        out["notes"].append("Not yet known whether the hospital prices by room category. If it does not, "
                            "the whole proportionate deduction is recoverable.")

    out["over_deducted"] = max(0.0, taken - out["allowed"])
    return out


def totals(case, pd):
    sums = {v: 0.0 for v in VERDICTS}
    rows = []
    for line in case.get("lines", []):
        v = str(line.get("verdict", "")).lower()
        if v not in VERDICTS:
            raise ValueError(f"Line '{line.get('label')}' has verdict '{v}'; use strong, arguable or valid.")
        rec = float(line.get("recoverable", line.get("amount", 0)) if v != "valid" else 0)
        if rec > float(line.get("amount", 0)) + 0.5:
            raise ValueError(f"Line '{line.get('label')}' recovers more than was deducted.")
        sums[v] += rec if v != "valid" else float(line.get("amount", 0))
        rows.append((line.get("label", ""), float(line.get("amount", 0)), v, rec, line.get("basis", "")))

    # Anything above the IRDAI formula is always a strong point.
    if pd["over_deducted"] > 0.5:
        sums["strong"] += pd["over_deducted"]
        rows.append(("Proportionate deduction above what the rules allow", pd["taken"], "strong",
                     pd["over_deducted"], "PD-2020 (Rules E)"))
    # The rest of the PD is recoverable only if the hospital prices the same for all rooms.
    if pd["applies"] and case.get("stay", {}).get("hospital_differential_billing") is None and pd["allowed"] > 0.5:
        sums["arguable"] += pd["allowed"]
        rows.append(("Remaining proportionate deduction, if hospital prices are the same for all rooms",
                     pd["allowed"], "arguable", pd["allowed"], "PD-2020 (Rules E); needs tariff card"))
    return sums, rows


def run(case):
    pd = proportionate(case)
    sums, rows = totals(case, pd)
    bill_total = sum(float(v or 0) for v in case.get("bill", {}).values())
    paid = float(case.get("insurer", {}).get("paid") or 0)
    listed = sum(float(l.get("amount", 0)) for l in case.get("lines", [])) + pd["taken"]
    deducted = bill_total - paid if bill_total else None
    gap = (deducted - listed) if deducted is not None else None
    return {
        "unreconciled": gap,
        "ref": case.get("ref"),
        "bill_total": bill_total,
        "paid": paid,
        "deducted": bill_total - paid if bill_total else None,
        "proportionate": pd,
        "strong": sums["strong"],
        "arguable": sums["arguable"],
        "valid": sums["valid"],
        "estimate_low": sums["strong"],
        "estimate_high": sums["strong"] + sums["arguable"],
        "rows": [dict(label=r[0], amount=r[1], verdict=r[2], recoverable=r[3], basis=r[4]) for r in rows],
    }


def markdown(r):
    pd = r["proportionate"]
    out = [f"## Audit summary {r['ref'] or ''}".rstrip(), ""]
    if r["bill_total"]:
        out.append(f"Bill {rupees(r['bill_total'])} · Paid {rupees(r['paid'])} · Deducted {rupees(r['deducted'])}")
        if r["unreconciled"] is not None and abs(r["unreconciled"]) > 1:
            out.append(f"**Unreconciled: {rupees(r['unreconciled'])}.** The deduction lines do not add up to "
                       "bill minus paid. Find the missing line (co-pay, discount, deductible) before sending.")
        out.append("")
    out.append("### Proportionate deduction")
    if pd["applies"]:
        out += [f"- Room rent excess (valid): {rupees(pd['rent_excess'])}",
                f"- Ratio eligible ÷ actual: {pd['ratio']:.4f}",
                f"- AME heads total: {rupees(pd['ame_total'])}",
                f"- Allowed proportionate deduction: {rupees(pd['allowed'])}"]
    out.append(f"- Insurer's proportionate deduction: {rupees(pd['taken'])}")
    out.append(f"- Over-deducted: {rupees(pd['over_deducted'])}")
    out += [f"- {n}" for n in pd["notes"]]
    out += ["", "### Lines", "", "| Line | Deducted | Verdict | Recoverable | Basis |", "|---|---:|---|---:|---|"]
    for row in r["rows"]:
        out.append(f"| {row['label']} | {rupees(row['amount'])} | {row['verdict'].title()} | "
                   f"{rupees(row['recoverable'])} | {row['basis']} |")
    out += ["", f"**Strong** {rupees(r['strong'])} · **Arguable** {rupees(r['arguable'])} · "
                f"**Valid** {rupees(r['valid'])}",
            f"**Estimate range: {rupees(r['estimate_low'])} to {rupees(r['estimate_high'])}**"]
    return "\n".join(out)


def main(argv):
    if "--example" in argv:
        print(json.dumps(EXAMPLE, indent=2, ensure_ascii=False))
        return 0
    paths = [a for a in argv if not a.startswith("--")]
    if not paths:
        print(__doc__)
        return 1
    with open(paths[0], encoding="utf-8") as f:
        case = json.load(f)
    result = run(case)
    if "--json" in argv:
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        print(markdown(result))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
