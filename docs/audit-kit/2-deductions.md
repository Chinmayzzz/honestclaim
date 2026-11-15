# Audit kit 2: Deduction and rejection playbook

For each line on the settlement letter, decide one of three verdicts and say it plainly in the report:

| Verdict | Meaning | Counts in estimate |
|---|---|---|
| **Strong** | A rule or the policy wording clearly says the insurer should have paid. | Yes, in the low and high figure |
| **Arguable** | Depends on evidence the user can get (doctor's note, tariff card, rate charts) or on how a clause is read. | High figure only |
| **Valid** | The deduction follows the policy and the rules. Tell the user so. | No |

The free estimate gives a range: **low = Strong total, high = Strong + Arguable total**. Never present the high figure as likely.

Section numbers below match the deduction-type slugs used in the dashboard.

---

## 1. Room rent cap and proportionate deduction (`room_rent`)

**What the insurer does:** pays room rent only up to the policy limit, then cuts other bill heads in the ratio eligible rent ÷ actual rent.

**Check:**
1. **Room limit:** read it from the schedule. It is often a % of sum insured per day (normal room vs ICU), a room category (for example "single private AC room"), or "no limit". If the policy says "no limit" or has a room-rent waiver add-on, the whole deduction is **Strong**.
2. **Room actually used:** check the room category and per-day rent on the bill. Days are usually counted per midnight; check the count matches.
3. **Room rent excess:** (actual rent − eligible rent) × days. This part is **Valid**.
4. **Which heads were cut:** the cut may apply only to the policy's defined associated medical expenses (AME). It must **not** touch:
   - pharmacy and consumables
   - implants and medical devices
   - diagnostics
   - ICU charges

   Any cut on these is **Strong** (rules section E).
5. **Hospital pricing:** does the hospital charge different rates by room category? Ask the user for the hospital's tariff card, or look for it on the hospital website. If doctor, nursing and OT charges are the same for every room, the whole proportionate cut (not the rent excess) is **Arguable**. It becomes **Strong** once the tariff card proves flat pricing.
6. **ICU days:** no proportionate deduction on ICU charges. If the patient was in ICU and the ICU rent is within the ICU limit, nothing on ICU days should be cut.
7. **Recompute** with `tools/audit_calc.py` and compare with the insurer's figure. The difference is recoverable.

**Formula:** correct PD = (1 − eligible ÷ actual) × sum of AME heads.

**Evidence to ask for:** itemised bill with day-wise room charges; hospital tariff card; the insurer's worksheet showing how it calculated the proportionate deduction.

## 2. Non-payable items and consumables (`non_payable`)

**What the insurer does:** removes "non-medical", "consumables" or "non-payable" lines.

**Check:**
1. **Consumables add-on:** does the policy have a consumables or "non-payable items" add-on (names include Claim Shield, Protect Benefit, Consumables Cover)? If yes, deductions of List I–IV items are **Strong**.
2. Match every deducted line to the 2019 lists (`3-non-payables.md`):
   - In the **conditionally payable List I group**, with the condition met (sterile gloves, ECG electrodes in OT/ICU, nebulisation kit used, Vasofix within limits, lumbo-sacral belt after lumbar spine surgery, and so on): **Strong**.
   - **Not on any list:** medicines, drugs, implants, surgical items used in the procedure such as sutures and staplers, catheters, IV sets, syringes, cannulas, dressings for the wound. These are medical expenses: **Strong**, unless the policy excludes them by name.
   - **On List I, unconditionally not payable:** **Valid**, unless the add-on exists.
   - **On List II, III or IV and billed separately:** the deduction is **Valid**, but these are part of the room, procedure or treatment charge. At a network hospital under cashless, the hospital should not have charged the patient for them (rules F). Tell the user to ask the hospital to waive them. Mark this "recoverable from hospital", not from the insurer.
3. "Misc.", "sundries", "kit" and "pharmacy charges" lines with no item detail: ask for the pharmacy break-up before deciding. An unexplained misc. charge is List II (subsumed into room charges).
4. **GST** on a non-payable item follows the item. GST on payable items is payable.

## 3. Reasonable and customary charges (`reasonable_customary`)

**What the insurer does:** pays less than billed for surgeon, OT, procedure or package charges, saying they exceed what is "reasonable" for the area.

**Check:**
1. Does the policy define R&C? It almost always does; quote the definition.
2. Did the insurer give any basis: rate charts of comparable hospitals in the same city, a TPA tariff, a package rate? If **no basis** was given: **Strong** (commission rulings in rules section G). If a basis was given: **Arguable**. Compare it with the hospital's published rates and CGHS rates for the city (rules L).
3. **Network hospital with an agreed tariff:** the insurer agreed the rate. Cutting below its own agreed package is **Strong**. If the hospital billed above the agreed package, the excess is a hospital dispute (rules J).
4. Treatment complexity: complications, longer stay or ICU care justify higher cost. Point to the discharge summary.

**Grievance ask:** the insurer must disclose the comparison data it used, hospital by hospital, or pay the deducted amount.

## 4. Co-payment (`copay`)

1. Read the co-pay clause exactly: what %, on what (whole admissible claim or specific treatments), and when. Typical triggers are age at entry, zone of treatment, or non-network hospital.
2. Co-pay is applied to the **admissible** claim after other deductions, not to the gross bill. Check the order of calculation; applying it to the gross bill over-deducts.
3. A co-pay that does not appear in the policy schedule or wording: **Strong**. Correctly applied: **Valid**.
4. **Zone-based co-pay:** check the city the policy places the user in and where they were treated.

## 5. Deductible (`deductible`)

A fixed amount the insurer does not pay (common in top-ups and super top-ups). **Valid** if it is on the schedule and applied once per policy year or per claim as the wording says. For a super top-up, the deductible is aggregate across the year: check earlier claims in the same year counted towards it.

## 6. Sub-limits (`sub_limit`)

Caps for named conditions or procedures (cataract, knee replacement, modern treatments and others).
1. The sub-limit must be on the schedule or in the wording, for that procedure by name. A cap not written in the policy: **Strong**.
2. Check the sub-limit amount for the policy year and sum insured (some scale with SI, some are fixed).
3. Check what the cap covers. Some cap the whole hospitalisation, some only the procedure. Pre- and post-hospitalisation may be outside the cap.
4. **Modern treatments:** sub-limits are allowed, but exclusion is not (rules D).

## 7. Pre- and post-hospitalisation (`pre_post`)

1. Days covered (commonly 30 before, 60 after; check the schedule).
2. Expenses must relate to the same condition. Consultation, diagnostics and medicines are normally covered.
3. Post-hospitalisation is often a separate claim. Check it was submitted within the deadline in the wording; a delay can be condoned on merit.

## 8. Waiting periods: PED, specific disease, 30-day (`waiting_ped`, `waiting_specific`, `waiting_initial`)

1. **Policy start date and continuity:** get every past policy schedule. Count continuous months, including portability and migration credits.
2. **Waiting period length:** the PED and specific-disease maximum is 36 months (policies from 1 April 2024 or revised by 30 Sep 2024). An older policy year may say 48 months; check which wording was in force for the claim year.
3. **30-day waiting:** accidents are excepted. An accident-related claim rejected under the 30-day clause: **Strong**.
4. **Was it really pre-existing?** PED means diagnosed, treated or advised on within 36 months before cover started. The insurer must show evidence from that window. Old prescriptions or a doctor's note saying "known case of …" without a date are weak evidence.
5. **Specific-disease list:** is the condition actually named? Open-ended lists ("such as", "etc.") are not allowed (rules D).
6. **Heart, diabetes and BP:** the waiting period cannot exceed 90 days unless the condition was pre-existing and disclosed (rules C).
7. **Credits:** was the PED waiting partly served under a previous insurer (portability)?

## 9. Non-disclosure (`non_disclosure`)

1. **60 months of continuous cover?** Then only established fraud can defeat the claim: **Strong**.
2. Within 60 months, list what the insurer says was not disclosed. Then check:
   - Was it diagnosed before the proposal date? The insurer must prove this.
   - Was it asked about in the proposal form?
   - Is it material to this claim?
   - Was it disclosed after all (get the proposal form)?
   - Did the insurer underwrite with knowledge of it (medical tests at proposal)?

   Cite *Manmohan Nanda* and *Channabasamma* (rules I).
3. The remedy for non-disclosure is usually cancellation of the policy or exclusion with consent, not just rejecting one claim and keeping the premium. Check what the insurer did.
4. Verdict: **Arguable** unless the facts are clear either way.

## 10. Policy exclusion (`exclusion`)

1. Identify the exact exclusion and code (Excl01–18 or the insurer's own).
2. Is it on the list of exclusions not allowed (rules D)? Then **Strong**.
3. Does the diagnosis actually fall within the exclusion's words? Read narrowly. For example, Excl04 covers admission *primarily* for investigation. If treatment was given, it does not apply.
4. Permanent exclusions apply only if written on this person's schedule.

## 11. Admission not justified / could be done on OPD (`not_justified`)

1. Get the discharge summary and the treating doctor's admission note.
2. Did the insurer produce a medical opinion from a qualified specialist in the same system of medicine? If not: **Strong** (rules H).
3. **Day care:** listed day-care procedures need no 24-hour stay. **Strong** if the procedure is on the policy's day-care list or is a recognised day-care procedure.
4. Ask the user's doctor for a short certificate explaining why admission was needed (symptoms, vitals, IV treatment, monitoring).

## 12. Missing documents, late intimation, late submission (`documents`)

1. Under MC-Health-2024 cl. 17(c), the insurer or TPA collects documents from the hospital. A cashless claim rejected for documents: **Strong**.
2. Reimbursement:
   - Did the insurer ask for the specific missing document in writing?
   - Was a reminder sent?
   - Did the user reply?

   A rejection without a specific request is weak.
3. **Late intimation or submission:** standard wordings allow delay to be condoned for genuine reasons. A genuine claim should not fail on a technical delay alone. Usually **Arguable**.
4. **Remedy:** submit the documents now, with a covering letter asking the insurer to reopen the claim.

## 13. Other deductions (`other`)

| Settlement line | Usual verdict | Check |
|---|---|---|
| Hospital discount | Valid | Applied once; insurer passes discounts on (rules J) |
| Registration / admission charges | Valid (List IV) | Hospital should not charge separately at network hospitals |
| Investigations unrelated to the illness | Arguable | Ask the doctor to note why each test was needed |
| Pharmacy returns / unused medicines | Valid | Matches hospital return slip |
| Sum insured exhausted | Check | Cumulative bonus, restoration/recharge benefit, other policies (rules A, multiple policies) |
| Ambulance capped | Check the ambulance limit on the schedule | |
| "MoU / tariff difference" | Hospital dispute | Rules J |
| Interest not paid on a late claim | Strong | Rules B |
| Double deduction (same item cut under two heads) | Strong | Reconcile line by line |
| Arithmetic error | Strong | Re-add bill and settlement totals |

---

## Rejected claims (full repudiation)

1. Find the exact reason and clause in the rejection letter. If no clause is named, that alone is a ground: cl. 17(b).
2. Map it to the matching section above (8–12 cover most rejections).
3. Check committee approval (cl. 17(a)), and whether the insurer used an open-ended exclusion.
4. If the rejection is valid, say so, and say whether anything else is claimable (another policy, pre/post claims).

## Before finalising a case

- [ ] Every deduction line accounted for. The insurer's total deduction equals the sum of the lines; reconcile the bill total − paid amount.
- [ ] Each line has a verdict and a reason that cites the policy clause or rule.
- [ ] Figures recomputed in code (`tools/audit_calc.py`), not added by hand.
- [ ] Valid deductions named as valid.
- [ ] Deadlines noted: GRO reply due date; Ombudsman last date (one year).
- [ ] Nothing promised: wording says "may be recoverable", "worth challenging".
