# Audit kit 4: Intake, estimate, report and letter templates

Fill the `{placeholders}`. Keep the plain, direct voice: short sentences, no promises, valid deductions named as valid. The user sends every letter and complaint in their own name. HonestClaim never contacts the insurer.

---

## A. Intake: what to pull from the three documents

**Settlement or rejection letter**
- Claim number, policy number, insured person, TPA name
- Claim type: cashless or reimbursement; dates of admission and discharge
- Amount claimed, amount approved and paid, payment date
- Every deduction line: description, amount, and any clause cited
- For a rejection: the reason and the clause cited; whether the committee is mentioned
- Grievance contact printed on the letter (GRO email/portal)

**Final hospital bill**
- Hospital name and city; network or non-network (letter or TPA site)
- Room category, rent per day, number of days; ICU days and rent
- Bill heads with totals: room, ICU, nursing, doctor/consultation, surgeon, anaesthetist, OT, procedure/package, pharmacy, consumables, implants, diagnostics (lab, radiology), others
- Discounts, deposits, GST
- Whether it is itemised. If it is only a summary, ask the user for the itemised bill and pharmacy break-up.

**Policy document**
- Insurer, product name, policy period; first policy start date with this insurer (for continuity); portability details
- Sum insured, cumulative bonus, restoration benefit
- Room rent limit (normal and ICU); proportionate deduction clause and the AME definition
- Co-pay (what %, triggers); deductible
- Sub-limits (disease-wise, procedure-wise, modern treatments)
- Waiting periods: initial, PED, specific-disease list
- Permanent exclusions on the schedule (Ch. IV diseases)
- Add-ons: consumables cover, room-rent waiver, etc.
- R&C definition; pre/post hospitalisation days; day-care list

**Missing documents: ask the user on WhatsApp for**
- Itemised hospital bill and pharmacy bill (if only a summary was sent)
- Discharge summary (for medical-necessity or PED questions)
- Earlier years' policy schedules (for waiting periods and moratorium)
- Proposal form (for non-disclosure rejections)
- Hospital tariff card (for proportionate deductions)
- Any letters from the insurer asking for documents (for documents rejections)

---

## B. Case worksheet

Keep one per case (the dashboard notes field, or a file named `{ref}.md` deleted with the documents).

```
Case {ref} · {insurer} · {short_paid|rejected}
Policy: {product}, SI ₹{si}, room limit {limit}, co-pay {copay}, first cover {date}, continuous {months} months
Admission {date} → discharge {date}, {days} days, {hospital}, {city}, network: {yes/no}, cashless: {yes/no}
Bill ₹{billed} · Paid ₹{paid} · Deducted ₹{deducted}

| # | Insurer's line | ₹ | Rule / clause | Verdict | Recoverable ₹ | Evidence needed |
|---|----------------|---|---------------|---------|---------------|-----------------|

Strong total ₹… · Arguable total ₹… · Valid total ₹…
Estimate range ₹{low}–₹{high}
Deadlines: GRO reply due {date+14}; Ombudsman file by {date}
```

---

## C. Free estimate (WhatsApp, within 12 hours of a complete upload)

**C1. When something looks recoverable**

> Hi {first_name}, this is HonestClaim about your case {ref}.
>
> We checked your {insurer} settlement against your policy and IRDAI rules. Of the ₹{deducted} deducted, about **₹{low}–₹{high}** may be recoverable.
>
> Worth challenging:
> • {line 1, one short reason}
> • {line 2}
>
> Valid, so not worth contesting:
> • {line, one short reason}
>
> The full report explains each deduction line by line, with the rule behind it. It comes with a grievance letter in your name, ready to send to {insurer}. It costs ₹299 and arrives within 24 to 48 hours of payment. Reply YES and we'll send the payment link.
>
> Your insurer decides the outcome, so we can't promise any amount. We only point out what the rules support.

**C2. When the deductions look valid**

> Hi {first_name}, this is HonestClaim about your case {ref}.
>
> We checked every deduction in your {insurer} settlement against your policy and the IRDAI rules. They follow your policy: {one-line reason, for example "the ₹{x} cut is the room-rent limit in your policy, applied correctly"}.
>
> We don't think a grievance would succeed, so we don't recommend paying for a full report. If you have documents we haven't seen (for example {doc}), send them and we'll look again.
>
> Your documents will be deleted on {delete_date}. Reply DELETE if you'd like them removed sooner.

**C3. When we need more documents first**

> Hi {first_name}, this is HonestClaim about your case {ref}. To check your deductions properly we need {doc list}. You can send them here as photos or PDFs. We'll reply within 12 hours of receiving them.

---

## C4. Payment link (after the user replies YES)

> Here's the payment link for the full report and grievance letter (₹299): https://rzp.io/rzp/honestclaim-report
> Please enter your case reference **{ref}** on the page. Your report arrives on WhatsApp within 24 to 48 hours of payment.

Payments show in Razorpay → Payment Pages → "HonestClaim full report", with the case reference against each payment. Mark the case "Paid" in the dashboard.

---

## D. Full report (PDF, within 24–48 hours of payment)

**Title:** Claim review for {name}: {insurer} claim {claim_no}

1. **Summary.** Three sentences: what was billed, what was paid, how much may be recoverable (range), and the next step.
2. **Your claim at a glance.** A table: bill, paid, deducted, by bill head.
3. **Deduction by deduction.** For each line: what the insurer did; what your policy and the rules say (quote the clause number and rule, with source); our view (Strong / Arguable / Valid) and the amount; any evidence you should attach.
4. **What we checked and found correct.** List the valid deductions, so the user knows they were checked.
5. **Your next steps, with dates:**
   1. Send the enclosed letter to {insurer}'s grievance officer at {GRO contact} by {date}. Keep the complaint number.
   2. The insurer should reply within 14 days ({date}).
   3. If there is no reply, or you are not satisfied, register on Bima Bharosa (bimabharosa.irdai.gov.in, 155255).
   4. If still unresolved one month after your letter, you can file free with the Insurance Ombudsman (cioins.co.in) before {one year from rejection or reply}. Attach this report, the letter and the insurer's reply.
6. **Documents to attach to your letter.**
7. **Important:** "This report is our assessment based on the documents you shared, your policy wording and IRDAI rules as of {date}. It is not legal advice. Your insurer, or the Insurance Ombudsman if you escalate, decides the outcome. HonestClaim does not represent you or contact your insurer."

---

## E. Grievance letter (short-paid claim)

> **To:** The Grievance Redressal Officer, {Insurer} ({GRO email / address})
> **Date:** {date}
> **Subject:** Grievance on short settlement of claim {claim_no}, policy {policy_no}, patient {patient_name}
>
> Dear Sir/Madam,
>
> My claim {claim_no} under policy {policy_no} for hospitalisation at {hospital}, {city} from {admit} to {discharge} was settled on {settlement_date}. You paid ₹{paid} against admissible expenses of ₹{billed}. I dispute the following deductions, totalling ₹{disputed}:
>
> **1. {Deduction name}: ₹{amount}.**
> {Two to four sentences: what was deducted, why it is not in line with the policy or rule, citing clause and circular.}
> Example: "A proportionate deduction of ₹{x} was applied to pharmacy, consumables and diagnostic charges. Under IRDAI's norms on proportionate deduction, adopted in my policy at clause {n}, these costs are not 'associate medical expenses' and cannot be reduced proportionately. ICU charges also cannot be reduced proportionately."
>
> **2. …**
>
> I request you to:
> (a) pay the balance of ₹{disputed}, with interest at 2% above the bank rate for the delay, as provided in clause {n} of the policy;
> (b) where you maintain any deduction, give the specific policy clause and the basis of calculation, as required by the IRDAI Master Circular on Health Insurance Business dated 29 May 2024 (Chapter I, clause 17(b)).
>
> I ask for a written reply within 14 days. If the matter is not resolved, I will approach IRDAI through Bima Bharosa and the Insurance Ombudsman.
>
> Enclosed: settlement letter; final bill; {other evidence}.
>
> Yours faithfully,
> {name}
> {policy holder / relationship to patient}
> {phone} · {email}

## F. Grievance letter (rejected claim)

Same structure. Replace the first paragraph and the requests:

> My claim {claim_no} … was rejected by your letter dated {date}, citing {reason as stated}, clause {clause}. I dispute the rejection for the following reasons:
>
> 1. {Ground: for example, cover is continuous since {date}, so more than 60 months, so the claim cannot be contested for non-disclosure except for established fraud (Master Circular 29 May 2024, Chapter I, clause 13).}
> 2. {Ground: for example, the treating doctor admitted me for {reason}; the decision on hospitalisation rests with the treating doctor, and no contrary specialist opinion has been shared with me.}
>
> I request you to:
> (a) reconsider and admit the claim of ₹{amount};
> (b) share the decision of your Claims Review Committee on this repudiation and the documents and medical opinion relied on (Master Circular, Chapter I, clause 17(a)–(b)).

## G. Escalation note for Bima Bharosa / Ombudsman (for the user to adapt)

> Complaint against {insurer} on claim {claim_no}, policy {policy_no}. I complained to the insurer's grievance officer on {date} (reference {ref}). {Received no reply within one month / Received a reply on {date} that does not address the points.} The disputed amount is ₹{amount}. Grounds: {numbered list, one line each, with rule}. Relief sought: payment of ₹{amount} with interest for delay.

---

## H. WhatsApp after report delivery (reminders the owner sends)

- **Day 0:** "Your report and letter for {ref} are attached. Send the letter to {GRO email} today and share the complaint number with us if you'd like reminders."
- **Day 15:** "It's been 14 days since your grievance to {insurer}. Did they reply? If not, the next step is Bima Bharosa: bimabharosa.irdai.gov.in."
- **Day 35:** "If {insurer} hasn't resolved it, you can now file free with the Insurance Ombudsman at cioins.co.in. Use the report as your statement."
- **Outcome:** "Did {insurer} pay anything after your grievance? Knowing helps us improve. Reply with the amount, or 'no'."

Record the outcome in the dashboard (Outcome, Actually recovered).
